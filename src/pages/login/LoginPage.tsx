import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useLoginMutation, useRegisterMutation } from '../../__data__/api'
import type { Language } from '../../aura-catalog'
import { accountCopy } from '../../shared/accountCopy'
import type { SessionChange } from '../../shared/accountCopy'

export function LoginPage({ language, mode, base, onSessionChange }: {
  language: Language
  mode: 'login' | 'register'
  base: string
  onSessionChange: SessionChange
}) {
  const text = accountCopy[language]
  const registration = mode === 'register'
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [login, loginState] = useLoginMutation()
  const [register, registerState] = useRegisterMutation()
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const fallback = base + '/profile'
  const loginParams = new URLSearchParams(params)
  loginParams.delete('mode')
  const registerParams = new URLSearchParams(loginParams)
  registerParams.set('mode', 'register')

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const values = new FormData(event.currentTarget)
    const email = String(values.get('email') || '')
    const password = String(values.get('password') || '')
    const name = String(values.get('name') || '')

    if (registration && password !== values.get('repeat')) {
      setError(text.mismatch)
      return
    }

    setError('')
    setSubmitting(true)
    try {
      if (registration) await register({ email, password, name }).unwrap()
      else await login({ email, password }).unwrap()
      if (!await onSessionChange()) {
        setError(language === 'ru' ? 'Не удалось сохранить вход. Проверьте настройки cookie сайта.' : 'Session unavailable. Check site cookies.')
        return
      }
      const next = params.get('next')
      navigate(next?.startsWith(base + '/') && !next.includes('\\') ? next : fallback, { replace: true })
    } catch (failure) {
      const status = (failure as { status?: number }).status
      setError(status === 409 ? text.duplicate : status === 401 ? text.wrongCredentials : status === 400 ? text.invalid : text.error)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="aura-section aura-account-section">
      <div className="aura-account-panel">
        <div className="aura-account-modes">
          <Link to={{ pathname: base + '/login', search: loginParams.toString() }} aria-current={registration ? undefined : 'page'}>{language === 'ru' ? 'Вход' : text.login}</Link>
          <span aria-hidden="true">/</span>
          <Link to={{ pathname: base + '/login', search: registerParams.toString() }} aria-current={registration ? 'page' : undefined}>{text.register}</Link>
        </div>
        <h1>{registration ? text.register : text.loginTitle}</h1>
        <p>{registration ? text.registerText : text.loginText}</p>
        <form className="aura-account-form" onSubmit={submit}>
          {registration && <label>{text.name}<input name="name" autoComplete="name" minLength={2} maxLength={80} required /></label>}
          <label>{text.email}<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
          <label>{text.password}<input name="password" type="password" autoComplete={registration ? 'new-password' : 'current-password'} minLength={8} maxLength={128} required /></label>
          {registration && <><p className="aura-muted">{text.passwordHelp}</p><label>{text.repeat}<input name="repeat" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label></>}
          {error && <p className="aura-booking-error" role="alert">{error}</p>}
          <button type="submit" className="aura-button" disabled={submitting || loginState.isLoading || registerState.isLoading}>
            {submitting ? text.working : registration ? text.signUp : text.login}
          </button>
        </form>
      </div>
    </section>
  )
}
