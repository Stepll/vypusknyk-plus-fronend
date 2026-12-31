import { useState, type FormEvent } from 'react'
import { Button, Input } from 'antd'
import { observer } from 'mobx-react-lite'
import Field from '../../components/form/Field'
import { useRootStore } from '../../stores/RootStore'
import { formatPhone, phoneDigits } from '../../utils/phone'
import DeliveryForm from './DeliveryForm'
import PasswordForm from './PasswordForm'
import TelegramForm from './TelegramForm'
import './Profile.css'

const Profile = observer(function Profile() {
  const { auth, toast } = useRootStore()
  const [fullName, setFullName] = useState(auth.user?.fullName ?? '')
  const [phone, setPhone] = useState(auth.user?.phone ? formatPhone(auth.user.phone) : '')
  const [errors, setErrors] = useState<{ fullName?: string; phone?: string }>({})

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

      <PasswordForm />
      <DeliveryForm />
      <TelegramForm />
    </div>
  )
})

export default Profile
