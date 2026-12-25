import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Input } from 'antd'
import { api } from '../../api/client'
import { useRootStore } from '../../stores/RootStore'
import '../Auth/Auth.css'

export default function ResetPassword() {
  const { toast } = useRootStore()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit() {
    if (password.length < 6) { setError('Пароль — мінімум 6 символів'); return }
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
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-logo">Випускник +</Link>
        <div className="auth-form">
          {token ? (
            <>
              <div className="auth-field">
                <label className="auth-label" htmlFor="reset-password">Новий пароль</label>
                <Input.Password
                  id="reset-password"
                  autoComplete="new-password"
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError('') }}
                  placeholder="Мінімум 6 символів"
                  size="large"
                />
              </div>
              <div className="auth-field">
                <label className="auth-label" htmlFor="reset-repeat">Повторіть пароль</label>
                <Input.Password
                  id="reset-repeat"
                  autoComplete="new-password"
                  value={repeat}
                  onChange={e => { setRepeat(e.target.value); setError('') }}
                  size="large"
                  status={error ? 'error' : undefined}
                  onPressEnter={handleSubmit}
                />
                {error && <span className="auth-error">{error}</span>}
              </div>
              <Button type="primary" className="auth-submit-btn" onClick={handleSubmit} loading={loading}>
                Змінити пароль
              </Button>
            </>
          ) : (
            <p>Посилання неповне. Відкрийте його з листа ще раз або запросіть нове.</p>
          )}
          <Link to="/forgot-password" className="auth-forgot">Надіслати нове посилання</Link>
        </div>
      </div>
    </div>
  )
}
