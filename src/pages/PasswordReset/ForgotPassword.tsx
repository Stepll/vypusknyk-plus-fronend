import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button, Input } from 'antd'
import { api, humanHeader } from '../../api/client'
import Field from '../../components/form/Field'
import { useHumanCheck } from '../../components/form/useHumanCheck'
import AuthLayout from '../Auth/AuthLayout'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const { box, getToken } = useHumanCheck()

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('Введіть коректний email'); return }
    setLoading(true)
    setError('')
    try {
      await api.post('/api/v1/auth/forgot-password', { email: email.trim() }, humanHeader(await getToken()))
      setSent(true)
    } catch {
      setError('Не вдалося надіслати лист. Спробуйте пізніше')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Забули пароль?">
      {sent ? (
        <p>Якщо акаунт з адресою <strong>{email.trim()}</strong> існує, ми надіслали на неї посилання для відновлення пароля. Воно діє 1 годину.</p>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <Field htmlFor="forgot-email" label="Email вашого акаунту" error={error} note="Надішлемо посилання, за яким можна задати новий пароль">
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={e => { setEmail(e.target.value); setError('') }}
              size="large"
              status={error ? 'error' : undefined}
            />
          </Field>
          {box}
          <Button type="primary" htmlType="submit" className="main-btn" loading={loading}>Надіслати посилання</Button>
        </form>
      )}
      <Link to="/auth" className="main-link">Повернутися до входу</Link>
    </AuthLayout>
  )
}
