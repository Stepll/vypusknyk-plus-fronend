import { useState, type FormEvent } from 'react'
import { Button, Input } from 'antd'
import { observer } from 'mobx-react-lite'
import { api } from '../../api/client'
import Field from '../../components/form/Field'
import { useRootStore } from '../../stores/RootStore'

interface Passwords { current: string; next: string; repeat: string }

const EMPTY: Passwords = { current: '', next: '', repeat: '' }

/** Changes the password. An account made with Google has none, so its owner sets it from a letter */
const PasswordForm = observer(function PasswordForm() {
  const { auth, toast } = useRootStore()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Partial<Passwords>>({})
  const [sending, setSending] = useState(false)
  const email = auth.user?.email

  async function sendLetter() {
    setSending(true)
    try {
      await api.post('/api/v1/auth/forgot-password', { email })
      toast.show(`Надіслали лист на ${email}. Посилання діє 1 годину`)
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'Не вдалося надіслати лист')
    } finally {
      setSending(false)
    }
  }

  async function change(event: FormEvent) {
    event.preventDefault()
    const e: Partial<Passwords> = {}
    if (!form.current) e.current = 'Введіть поточний пароль'
    if (form.next.length < 8) e.next = 'Пароль має бути від 8 символів'
    if (form.repeat !== form.next) e.repeat = 'Паролі не збігаються'
    setErrors(e)
    if (Object.keys(e).length > 0) return
    try {
      await auth.updatePassword(form.current, form.next)
      setForm(EMPTY)
      toast.show('Пароль змінено. На інших пристроях потрібно увійти знову')
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'Не вдалося змінити пароль')
    }
  }

  if (auth.user?.hasPassword === false) {
    return (
      <section>
        <h2>Пароль</h2>
        <p>Ви входите через Google, тому пароля немає. Щоб входити ще й за поштою, створіть його за посиланням з листа.</p>
        <Button className="main-btn" loading={sending} onClick={sendLetter}>Надіслати лист</Button>
      </section>
    )
  }

  const field = (key: keyof Passwords, label: string, autoComplete: string, note?: string) => (
    <Field htmlFor={`password-${key}`} label={label} error={errors[key]} note={note}>
      <Input.Password
        id={`password-${key}`}
        autoComplete={autoComplete}
        value={form[key]}
        onChange={e => { setForm({ ...form, [key]: e.target.value }); setErrors({}) }}
        size="large"
        status={errors[key] ? 'error' : undefined}
      />
    </Field>
  )

  return (
    <form onSubmit={change} noValidate>
      <h2>Зміна пароля</h2>
      {field('current', 'Поточний пароль', 'current-password')}
      {field('next', 'Новий пароль', 'new-password', 'Від 8 символів')}
      {field('repeat', 'Повторіть новий пароль', 'new-password')}
      <Button htmlType="submit" className="main-btn" loading={auth.loading}>Змінити пароль</Button>
      <button type="button" className="main-link" disabled={sending} onClick={sendLetter}>Не пам&apos;ятаю поточний пароль</button>
    </form>
  )
})

export default PasswordForm
