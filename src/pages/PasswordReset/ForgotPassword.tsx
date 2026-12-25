import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Input } from 'antd'
import { api } from '../../api/client'
import '../Auth/Auth.css'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('Введіть коректний email'); return }
    setLoading(true)
    setError('')
    try {
      await api.post('/api/v1/auth/forgot-password', { email: email.trim() })
      setSent(true)
    } catch {
      setError('Не вдалося надіслати лист. Спробуйте пізніше')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-logo">Випускник +</Link>
        {sent ? (
          <div className="auth-form">
            <p>Якщо акаунт з адресою <strong>{email.trim()}</strong> існує, ми надіслали на неї посилання для відновлення пароля. Воно діє 1 годину.</p>
            <Link to="/auth" className="auth-forgot">Повернутися до входу</Link>
          </div>
        ) : (
          <div className="auth-form">
            <div className="auth-field">
              <label className="auth-label" htmlFor="forgot-email">Email вашого акаунту</label>
              <Input
                id="forgot-email"
                type="email"
                value={email}
                onChange={e => { setEmail(e.target.value); setError('') }}
                placeholder="email@example.com"
                size="large"
                status={error ? 'error' : undefined}
                onPressEnter={handleSubmit}
              />
              {error && <span className="auth-error">{error}</span>}
            </div>
            <Button type="primary" className="auth-submit-btn" onClick={handleSubmit} loading={loading}>
              Надіслати посилання
            </Button>
            <Link to="/auth" className="auth-forgot">Повернутися до входу</Link>
          </div>
        )}
      </div>
    </div>
  )
}
