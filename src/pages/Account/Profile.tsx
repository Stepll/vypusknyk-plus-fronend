import { useState, type FormEvent } from 'react'
import { Button, Input } from 'antd'
import { observer } from 'mobx-react-lite'
import Field from '../../components/form/Field'
import { useRootStore } from '../../stores/RootStore'
import { formatPhone, phoneDigits } from '../../utils/phone'
import './Profile.css'

const Profile = observer(function Profile() {
  const { auth, toast } = useRootStore()
  const [fullName, setFullName] = useState(auth.user?.fullName ?? '')
  const [phone, setPhone] = useState(auth.user?.phone ? formatPhone(auth.user.phone) : '')
  const [errors, setErrors] = useState<{ fullName?: string; phone?: string }>({})
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [passwordErrors, setPasswordErrors] = useState<{ password?: string; repeat?: string }>({})

  async function saveProfile(event: FormEvent) {
    event.preventDefault()
    const digits = phoneDigits(phone)
    // Only the prefix left in the field means the phone was erased
    const hasPhone = digits.length > 3
    const e: typeof errors = {}
    if (!fullName.trim()) e.fullName = 'Вкажіть ПІБ'
    if (hasPhone && !/^380\d{9}$/.test(digits)) e.phone = 'Вкажіть повний номер: +380 XX XXX XX XX'
    setErrors(e)
    if (Object.keys(e).length > 0) return
    try {
      await auth.updateProfile(fullName.trim(), hasPhone ? '+' + digits : '')
      toast.show('Профіль оновлено')
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'Не вдалося зберегти профіль')
    }
  }

  async function changePassword(event: FormEvent) {
    event.preventDefault()
    const e: typeof passwordErrors = {}
    if (password.length < 8) e.password = 'Пароль має бути від 8 символів'
    if (repeat !== password) e.repeat = 'Паролі не збігаються'
    setPasswordErrors(e)
    if (Object.keys(e).length > 0) return
    try {
      await auth.updatePassword(password)
      setPassword('')
      setRepeat('')
      toast.show('Пароль змінено')
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'Не вдалося змінити пароль')
    }
  }

  return (
    <div className="profile">
      <form onSubmit={saveProfile} noValidate>
        <h2>Основні дані</h2>
        <Field htmlFor="profile-name" label="ПІБ" error={errors.fullName}>
          <Input
            id="profile-name"
            autoComplete="name"
            value={fullName}
            onChange={e => { setFullName(e.target.value); setErrors({}) }}
            placeholder="Прізвище Ім'я По батькові"
            size="large"
            status={errors.fullName ? 'error' : undefined}
          />
        </Field>
        <Field htmlFor="profile-phone" label="Телефон" error={errors.phone}>
          <Input
            id="profile-phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={e => { setPhone(formatPhone(e.target.value)); setErrors({}) }}
            placeholder="+380 XX XXX XX XX"
            size="large"
            status={errors.phone ? 'error' : undefined}
          />
        </Field>
        <Button type="primary" htmlType="submit" className="main-btn" loading={auth.loading}>Зберегти зміни</Button>
      </form>

      <form onSubmit={changePassword} noValidate>
        <h2>Зміна пароля</h2>
        <Field htmlFor="profile-password" label="Новий пароль" error={passwordErrors.password} note="Від 8 символів">
          <Input.Password
            id="profile-password"
            autoComplete="new-password"
            value={password}
            onChange={e => { setPassword(e.target.value); setPasswordErrors({}) }}
            size="large"
            status={passwordErrors.password ? 'error' : undefined}
          />
        </Field>
        <Field htmlFor="profile-repeat" label="Повторіть пароль" error={passwordErrors.repeat}>
          <Input.Password
            id="profile-repeat"
            autoComplete="new-password"
            value={repeat}
            onChange={e => { setRepeat(e.target.value); setPasswordErrors({}) }}
            size="large"
            status={passwordErrors.repeat ? 'error' : undefined}
          />
        </Field>
        <Button htmlType="submit" className="main-btn" loading={auth.loading}>Змінити пароль</Button>
      </form>
    </div>
  )
})

export default Profile
