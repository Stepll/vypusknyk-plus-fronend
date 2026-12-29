import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Input } from 'antd'
import { api } from '../../api/client'
import Field from '../../components/form/Field'
import { useRootStore } from '../../stores/RootStore'
import AuthLayout from '../Auth/AuthLayout'

export default function ResetPassword() {
  const { toast } = useRootStore()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (password.length < 8) { setError('Пароль має бути від 8 символів'); return }
    if (password !== repeat) { setError('Паролі не збігаються'); return }
    setLoading(true)
    setError('')
    try {
      await api.post('/api/v1/auth/reset-password', { token, newPassword: password })
      toast.show('Пароль змінено. Увійдіть з новим паролем')
      navigate('/auth', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не вдалося змінити пароль')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Новий пароль">
      {token ? (
        <form onSubmit={handleSubmit} noValidate>
          <Field htmlFor="reset-password" label="Новий пароль" note="Від 8 символів">
            <Input.Password
              id="reset-password"
              autoComplete="new-password"
              value={password}
              onChange={e => { setPassword(e.target.value); setError('') }}
              size="large"
            />
          </Field>
          <Field htmlFor="reset-repeat" label="Повторіть пароль" error={error}>
            <Input.Password
              id="reset-repeat"
              autoComplete="new-password"
              value={repeat}
              onChange={e => { setRepeat(e.target.value); setError('') }}
              size="large"
              status={error ? 'error' : undefined}
            />
          </Field>
          <Button type="primary" htmlType="submit" className="main-btn" loading={loading}>Змінити пароль</Button>
        </form>
      ) : (
        <p>Посилання неповне. Відкрийте його з листа ще раз або запросіть нове.</p>
      )}
      <Link to="/forgot-password" className="main-link">Надіслати нове посилання</Link>
    </AuthLayout>
  )
}
