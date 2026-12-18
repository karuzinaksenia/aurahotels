import React, { useEffect, useId, useRef, useState } from 'react'
import { LuStar } from 'react-icons/lu'
import { imageTypes, preparePhoto } from '../../aura-photo'
import { useBookingsQuery, useHotelReviewsQuery, usePostReviewMutation } from '../../__data__/api'
import { ReviewSummary } from './ReviewSummary'
import type { Review } from '../../__data__/api'

type Language = 'ru' | 'en'
type LocalReview = Omit<Review, 'hotelId' | 'reply'>

const imageLimit = 3

const copy = {
  ru: {
    title: 'Отзывы гостей', empty: 'Пока нет отзывов. Поделитесь впечатлениями первым.',
    write: 'Оставить отзыв', rating: 'Оценка', outOf: 'из', message: 'Ваш отзыв',
    addPhotos: 'Фотографии', photoHelp: 'До трёх фото в JPEG, PNG или WebP. До 5 МБ каждое.',
    remove: 'Удалить фото', image: 'Фото к отзыву', uploadError: 'Не удалось добавить фото. Проверьте формат, размер и количество файлов.',
    saveError: 'Не удалось опубликовать отзыв. Попробуйте ещё раз.',
    readError: 'Не удалось загрузить отзывы.', saved: 'Ваш отзыв добавлен.',
    submit: 'Опубликовать отзыв', processing: 'Подготовка фотографий…', sending: 'Публикуем отзыв…',
    old: 'Отзыв из этого браузера', publishOld: 'Опубликовать для всех', reply: 'Ответ администратора', loading: 'Загружаем отзывы…',
    invalidMessage: 'Напишите несколько слов об отеле.', locale: 'ru-RU',
  },
  en: {
    title: 'Guest reviews', empty: 'There are no reviews yet. Be the first to share your experience.',
    write: 'Write a review', rating: 'Rating', outOf: 'out of', message: 'Your review',
    addPhotos: 'Photos', photoHelp: 'Up to three JPEG, PNG, or WebP images. Maximum 5 MB each.',
    remove: 'Remove photo', image: 'Review photo', uploadError: 'Could not add the photos. Check the file type, size, and number of files.',
    saveError: 'Could not post your review. Please try again.',
    readError: 'Could not load the reviews.', saved: 'Your review has been added.',
    submit: 'Post review', processing: 'Preparing photos…', sending: 'Posting review…',
    old: 'Review saved in this browser', publishOld: 'Publish for everyone', reply: 'Administrator reply', loading: 'Loading reviews…',
    invalidMessage: 'Write a few words about the hotel.', locale: 'en-GB',
  },
}

function readReviews(storageKey: string): LocalReview[] {
  const value = localStorage.getItem(storageKey)
  if (value === null) return []

  const saved = JSON.parse(value)
  if (!Array.isArray(saved)) throw new Error('Invalid review list')

  return saved.filter((item): item is LocalReview => item && typeof item.id === 'string'
    && Number.isInteger(item.rating) && item.rating > 0 && item.rating <= 5
    && typeof item.message === 'string' && Array.isArray(item.images)
    && item.images.every(image => typeof image === 'string' && image.startsWith('data:image/jpeg;base64,'))
    && typeof item.createdAt === 'string' && !Number.isNaN(Date.parse(item.createdAt)))
}

export function HotelReviews({ hotelId, language, accountId }: { hotelId: string, language: Language, accountId?: string }) {
  return <ReviewSection accountId={accountId} key={hotelId} hotelId={hotelId} language={language} />
}

function ReviewSection({ hotelId, language, accountId }: { hotelId: string, language: Language, accountId?: string }) {
  const t = copy[language]
  const photoHelp = useId()
  const messageErrorId = useId()
  const { data: reviews = [], isLoading, isError } = useHotelReviewsQuery(hotelId, { pollingInterval: 5000 })
  const { currentData } = useBookingsQuery(accountId || '', { skip: !accountId, pollingInterval: 30000 })
  const bookingId = currentData?.find(b => b.hotelId === hotelId && b.status === 'completed' && !b.reviewId)?.id
  const [post, postState] = usePostReviewMutation()
  const [oldReviews, setOldReviews] = useState<LocalReview[]>([])
  const draftId = useRef<string>()
  const [rating, setRating] = useState(0)
  const [message, setMessage] = useState('')
  const [images, setImages] = useState<string[]>([])
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<'readError' | 'uploadError' | 'saveError' | 'invalidMessage' | ''>('')
  const [saved, setSaved] = useState(false)
  const storageKey = 'aura-reviews-v1:' + hotelId
  const visible: (Review & { localOnly?: boolean })[] = [
    ...reviews,
    ...oldReviews.filter(old => !reviews.some(review => review.id === old.id)).map(old => ({ ...old, hotelId, localOnly: true })),
  ]

  const examplesOnly = visible.length > 0 && visible.every(review => review.demo)
  const example = language === 'ru' ? 'Учебный пример' : 'Classroom example'
  const heading = <div>
    <h2 id="aura-reviews-heading">{t.title}</h2>
    {examplesOnly && <small className="aura-review-notice">{example}</small>}
  </div>

  useEffect(() => {
    try {
      setOldReviews(readReviews(storageKey))
    } catch {
      setError('readError')
    }
  }, [storageKey])

  async function addPhotos(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''
    if (!files.length) return
    setSaved(false)
    if (files.length + images.length > imageLimit) {
      setError('uploadError')
      return
    }

    setError('')
    setProcessing(true)
    try {
      const photos = await Promise.all(files.map(async file => {
        const photo = await preparePhoto(file, 960, 0.72)
        if (photo.length > 420000) throw new Error('Image too large')
        return photo
      }))
      setImages(current => [...current, ...photos])
    } catch {
      setError('uploadError')
    } finally {
      setProcessing(false)
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (processing || !bookingId) return
    setSaved(false)

    const trimmed = message.trim()
    if (!trimmed) {
      setError('invalidMessage')
      return
    }

    try {
      draftId.current ??= crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
      await post({ hotelId, bookingId, review: { id: draftId.current, rating, message: trimmed, images } }).unwrap()
      draftId.current = undefined
      setRating(0)
      setMessage('')
      setImages([])
      setError('')
      setSaved(true)
    } catch {
      setError('saveError')
    }
  }

  async function publishOld(review: LocalReview) {
    if (!bookingId) return
    setError('')
    try {
      await post({ hotelId, bookingId, review }).unwrap()
      setSaved(true)
    } catch {
      setError('saveError')
    }
  }

  return (
    <section className="aura-reviews" id="reviews" aria-labelledby="aura-reviews-heading">
      {isLoading || isError ? heading :
        <ReviewSummary key={language + ':' + reviews.length} hotelId={hotelId} count={reviews.length} language={language} heading={heading} />}
      {visible.length ? (
        <ul className="aura-review-list">
          {visible.map(review => (
            <li className="aura-review" key={review.id}>
              <div className="aura-review-meta">
                <strong className="aura-review-score">{review.rating}</strong>
                {review.demo && !examplesOnly && <small>{example}</small>}
                <time dateTime={review.createdAt}>{new Intl.DateTimeFormat(t.locale).format(new Date(review.createdAt))}</time>
              </div>
              <p>{review.message}</p>
              {review.images.length > 0 && (
                <ul className="aura-review-images">
                  {review.images.map((image, index) => <li key={index}><img src={image} alt={`${t.image} ${index + 1}`} loading="lazy" /></li>)}
                </ul>
              )}
              {review.reply && <div className="aura-review-reply">
                <strong>{t.reply}</strong><p>{review.reply.text}</p>
              </div>}
              {review.localOnly && <div className="aura-booking-actions">
                <span className="aura-review-notice">{t.old}</span>
                <button className="aura-quiet-button" type="button" disabled={!bookingId || postState.isLoading} onClick={() => publishOld(review)}>{t.publishOld}</button>
              </div>}
            </li>
          ))}
        </ul>
      ) : <p className="aura-review-notice">{isLoading ? t.loading : isError ? t.readError : t.empty}</p>}
      {!bookingId ? <p className="aura-review-notice" role="status">{saved ? t.saved : language === 'ru'
        ? 'Один отзыв за каждую завершённую поездку. Войдите в аккаунт гостя после выселения.'
        : 'Sign in after checkout to post one review per completed stay.'}</p> :
        <form className="aura-review-form"  onSubmit={submit}>
          <h3>{t.write}</h3>
          <div className="aura-review-fields">
            <fieldset className="aura-review-rating">
              <legend>{t.rating}</legend>
              <div className="aura-review-stars">
                {[1, 2, 3, 4, 5].map(score => (
                  <label key={score} data-filled={score <= rating}>
                    <input type="radio" name={photoHelp + '-rating'} value={score} checked={score === rating}
                      aria-label={`${score} ${t.outOf} 5`} required onChange={() => setRating(score)} />
                    <LuStar aria-hidden="true" />
                  </label>
                ))}
              </div>
            </fieldset>
            <label>
              <span>{t.message}</span>
              <textarea required maxLength={1000} rows={4} value={message}
                aria-invalid={error === 'invalidMessage' || undefined}
                aria-describedby={error === 'invalidMessage' ? messageErrorId : undefined}
                onChange={event => {
                  setMessage(event.target.value)
                  if (error === 'invalidMessage') setError('')
                }} />
            </label>
            <label>
              <span>{t.addPhotos}</span>
              <input type="file" accept={imageTypes.join(',')} multiple aria-describedby={photoHelp}
                disabled={processing || images.length >= imageLimit} onChange={addPhotos} />
              <small id={photoHelp}>{t.photoHelp}</small>
            </label>
          </div>
          {images.length > 0 && (
            <ul className="aura-review-images">
              {images.map((image, index) => (
                <li className="aura-review-preview" key={index}>
                  <img src={image} alt={`${t.image} ${index + 1}`} />
                  <button aria-label={`${t.remove} ${index + 1}`} className="aura-review-remove" type="button"
                    onClick={() => setImages(images.filter((_, position) => position !== index))}>×</button>
                </li>
              ))}
            </ul>
          )}
          {error && <p className="aura-review-error" role="alert" id={messageErrorId}>{t[error]}</p>}
          <p className="aura-review-notice" role="status">{processing ? t.processing : postState.isLoading ? t.sending : saved ? t.saved : ''}</p>
          <button className="aura-button" type="submit" disabled={processing || postState.isLoading}>{t.submit}</button>
        </form>}
    </section>
  )
}
