import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Input, Button } from 'antd'
import { observer } from 'mobx-react-lite'
import { useGoogleLogin } from '@react-oauth/google'
import Field from '../../components/form/Field'
import { useHumanCheck } from '../../components/form/useHumanCheck'
import Tabs from '../../components/ui/Tabs'
import { useRootStore } from '../../stores/RootStore'
import AuthLayout from './AuthLayout'
import './Auth.css'

type Mode = 'login' | 'register'

interface FormState {
  email: string
  password: string
}

interface FormErrors {
  email?: string
  password?: string
}

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="18" height="18">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  )
}

// Google's script throws on an empty client id and would take the whole page down
const GOOGLE_ENABLED = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID)

function GoogleLogin() {
  const { auth, toast } = useRootStore()
  const navigate = useNavigate()

  const handleGoogle = useGoogleLogin({
    onSuccess: async tokenResponse => {
      try {
        await auth.loginWithGoogle(tokenResponse.access_token)
        toast.show('Ви увійшли через Google')
        navigate('/')
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Щось пішло не так'
        toast.show(msg)
      }
    },
    onError: () => toast.show('Google авторизація не вдалась'),
  })

  return (
    <Button className="main-btn auth-google" icon={<GoogleIcon />} onClick={() => handleGoogle()}>
      Продовжити з Google
    </Button>
  )
}

const Auth = observer(function Auth() {
  const { auth, toast } = useRootStore()
  const navigate = useNavigate()

  const [mode, setMode] = useState<Mode>('login')
  const [form, setForm] = useState<FormState>({ email: '', password: '' })
  const [errors, setErrors] = useState<FormErrors>({})
  const [sending, setSending] = useState(false)
  const { box, getToken } = useHumanCheck()

  function set(key: keyof FormState, value: string) {
    setForm(prev => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors(prev => { const n = { ...prev }; delete n[key]; return n })
  }

  function switchMode(next: Mode) {
    setMode(next)
    setForm({ email: '', password: '' })
    setErrors({})
  }

  function validate(): FormErrors {
    const e: FormErrors = {}
    if (!validateEmail(form.email)) e.email = 'Введіть коректний email'
    if (!form.password) e.password = 'Введіть пароль'
    // Older accounts may have a shorter password, so the length matters only for a new one
    else if (mode === 'register' && form.password.length < 8) e.password = 'Пароль має бути від 8 символів'
    return e
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (sending) return
    const e = validate()
    if (Object.keys(e).length > 0) { setErrors(e); return }
    setSending(true)
    try {
      const human = await getToken()
      if (mode === 'login') {
        await auth.login(form.email, form.password, human)
        toast.show('Ви увійшли до акаунту')
      } else {
        await auth.register(form.email, form.password, human)
        toast.show('Акаунт створено')
      }
      navigate('/')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Щось пішло не так'
      toast.show(msg)
    } finally {
      setSending(false)
    }
  }

  return (
    <AuthLayout title={mode === 'login' ? 'Вхід' : 'Реєстрація'}>
      <Tabs<Mode>
        label="Вхід чи реєстрація"
        tabs={[{ key: 'login', label: 'Увійти' }, { key: 'register', label: 'Створити акаунт' }]}
        current={mode}
        onChange={switchMode}
      />

      <form onSubmit={handleSubmit} noValidate>
        <Field htmlFor="auth-email" label="Email" error={errors.email}>
          <Input
            id="auth-email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={e => set('email', e.target.value)}
            size="large"
            status={errors.email ? 'error' : undefined}
          />
        </Field>

        <Field htmlFor="auth-password" label="Пароль" error={errors.password} note={mode === 'register' && 'Від 8 символів'}>
          <Input.Password
            id="auth-password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={form.password}
            onChange={e => set('password', e.target.value)}
            size="large"
            status={errors.password ? 'error' : undefined}
          />
        </Field>
        {mode === 'login' && <Link to="/forgot-password" className="main-link auth__forgot">Забули пароль?</Link>}

        {box}
        <Button type="primary" htmlType="submit" className="main-btn" loading={sending || auth.loading}>
          {mode === 'login' ? 'Увійти' : 'Створити акаунт'}
        </Button>
      </form>

      {GOOGLE_ENABLED && <GoogleLogin />}
    </AuthLayout>
  )
})

export default Auth
