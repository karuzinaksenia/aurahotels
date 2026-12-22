import React, { useEffect, useId, useRef, useState } from 'react'
import { LuImagePlus, LuX } from 'react-icons/lu'
import { imageTypes, preparePhoto } from '../../../shared/media/preparePhoto'
import type { Language } from '../../../shared/hotel/catalog'

const limit = 4

type Props = {
  language: Language
  photos: string[]
  change: (photos: string[]) => void
  disabled: boolean
  setBusy: (busy: boolean) => void
  error: (message: string) => void
}

export function HotelPhotos({ language, photos, change, disabled, setBusy, error }: Props) {
  const ru = language === 'ru'
  const help = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState('')
  const [hasLink, setHasLink] = useState(false)
  const count = photos.length + Number(hasLink)
  const remaining = limit - count

  useEffect(() => {
    const form = fileInput.current?.form
    const reset = () => { setHasLink(false); setProblem('') }
    form?.addEventListener('reset', reset)
    return () => form?.removeEventListener('reset', reset)
  }, [])

  function update(next: string[]) {
    setProblem('')
    error('')
    change(next)
  }

  async function pick(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (!files.length) return
    if (files.length > remaining) {
      setProblem(ru ? 'Можно добавить ещё фото: ' + remaining + '.' : 'Remaining photo slots: ' + remaining + '.')
      return
    }
    setBusy(true)
    const next = [...photos]
    const failed: string[] = []
    try {
      // Decode one file at a time to keep mobile memory usage bounded.
      for (const file of files) {
        try {
          let photo = await preparePhoto(file, 1600, .84)
          if (photo.length > 2796200) photo = await preparePhoto(file, 1280, .76)
          if (photo.length > 2796200 || next.includes(photo)) failed.push(file.name)
          else next.push(photo)
        } catch {
          failed.push(file.name)
        }
      }
      update(next)
      if (failed.length) setProblem((ru ? 'Проверьте размер, формат и повторы — ' : 'Check file size, format and duplicates — ') + failed.join(', '))
    } finally {
      setBusy(false)
    }
  }

  return <section className="aura-admin-photo-field aura-admin-wide" aria-labelledby={help}>
    <strong id={help}>{ru ? 'Фотографии отеля' : 'Hotel photos'} * · {count} / {limit}</strong>
    <small>{ru ? 'Нужно от 1 до 4 фото. Первое станет обложкой. JPG, PNG или WebP до 5 МБ каждое.'
      : 'Add 1 to 4 photos. The first is the cover. JPG, PNG or WebP up to 5 MB each.'}</small>
    <div className="aura-photo-grid">
      {photos.map((src, index) => <div key={src} className="aura-photo-tile">
        <img src={src} alt={(ru ? 'Фото отеля ' : 'Hotel photo ') + (index + 1)} referrerPolicy="no-referrer" />
        <button type="button" className="aura-photo-remove" disabled={disabled}
          aria-label={(ru ? 'Убрать фото ' : 'Remove photo ') + (index + 1)}
          onClick={() => update(photos.filter(item => item !== src))}><LuX aria-hidden="true" /></button>
        {index === 0 ? <span>{ru ? 'Обложка' : 'Cover'}</span> :
          <button type="button" disabled={disabled} onClick={() => update([src, ...photos.filter(item => item !== src)])}>
            {ru ? 'На обложку' : 'Set as cover'}
          </button>}
      </div>)}
      {remaining > 0 && <button className="aura-photo-pick" type="button" disabled={disabled} onClick={() => fileInput.current?.click()}>
        <LuImagePlus aria-hidden="true" />{ru ? 'Выбрать фото' : 'Choose photos'}
      </button>}
    </div>
    <input type="file" hidden ref={fileInput} multiple accept={imageTypes.join(',')} disabled={disabled || !remaining}
      aria-label={ru ? 'Загрузить фото с устройства' : 'Upload photos from your device'} onChange={pick} />
    {problem && <small role="alert">{problem}</small>}
    {photos.length < limit && <label>{photos.length
      ? (ru ? 'HTTPS-ссылка на дополнительное фото · необязательно' : 'Extra HTTPS photo link · optional')
      : (ru ? 'Или вставьте HTTPS-ссылку вместо загрузки' : 'Or enter an HTTPS link instead of uploading')}
    <input name="photo" type="url" onChange={event => { setHasLink(!!event.target.value.trim()); setProblem('') }} pattern="https://.+" placeholder="https://…" required={!photos.length} disabled={disabled} maxLength={2048} />
    </label>}
  </section>
}
