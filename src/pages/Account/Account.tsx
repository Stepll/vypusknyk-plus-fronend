import { useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from 'antd'
import { observer } from 'mobx-react-lite'
import { api } from '../../api/client'
import Breadcrumbs from '../../components/ui/Breadcrumbs'
import Tabs from '../../components/ui/Tabs'
import { useRootStore } from '../../stores/RootStore'
import MyOrders from './MyOrders'
import Profile from './Profile'
import SavedDesigns from './SavedDesigns'
import './Account.css'

const TABS = [
  { key: 'profile', label: 'Профіль' },
  { key: 'orders', label: 'Замовлення' },
  { key: 'designs', label: 'Дизайни' },
] as const

type Tab = typeof TABS[number]['key']

const Account = observer(function Account() {
  const { auth, cart, toast } = useRootStore()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [sending, setSending] = useState(false)

  const tab: Tab = TABS.find(t => t.key === searchParams.get('tab'))?.key ?? 'profile'

  if (!auth.user) return <Navigate to="/auth" replace />
  const { fullName, name, email, isEmailVerified } = auth.user

  async function sendActivation() {
    setSending(true)
    try {
      await api.post('/api/v1/auth/resend-activation', {})
      toast.show('Лист активації надіслано на ' + email)
    } catch {
      toast.show('Не вдалося надіслати лист')
    } finally {
      setSending(false)
    }
  }

  async function logout() {
    await cart.save()
    auth.logout()
    navigate('/')
  }

  return (
    <div className="page container">
      <Breadcrumbs path={[{ label: 'Головна', to: '/' }]} current="Особистий кабінет" />
      <div className="account-head">
        <div>
          <h1 className="page-title">{fullName || name}</h1>
          <p className="page-lead">{email}</p>
        </div>
        <Button size="large" onClick={logout}>Вийти з акаунту</Button>
      </div>
      {!isEmailVerified && (
        <div className="account-activation">
          <p>Адресу ще не підтверджено. Відкрийте посилання з листа.</p>
          <Button loading={sending} onClick={sendActivation}>Надіслати лист ще раз</Button>
        </div>
      )}

      <div className="account-tabs">
        <Tabs<Tab>
          label="Розділ кабінету"
          tabs={[...TABS]}
          current={tab}
          onChange={key => setSearchParams(key === 'profile' ? {} : { tab: key }, { replace: true })}
        />
      </div>

      {tab === 'profile' && <Profile />}
      {tab === 'orders' && <MyOrders />}
      {tab === 'designs' && <SavedDesigns />}
    </div>
  )
})

export default Account
