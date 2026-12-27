import { useState, useEffect } from 'react'
import { Link, useNavigate, Navigate, useSearchParams } from 'react-router-dom'
import { Input, Button, Tag } from 'antd'
import { api } from '../../api/client'
import RibbonEditorPreview from '../../components/ui/RibbonEditorPreview'
import BadgeEditorPreview from '../../components/ui/BadgeEditorPreview'
import CertificateEditorPreview from '../../components/ui/CertificateEditorPreview'
import { observer } from 'mobx-react-lite'
import { useRootStore } from '../../stores/RootStore'
import { designedRibbonTiers } from '../../constants/ribbonPrice'
import { getUserOrders } from '../../api/orders'
import { getOrderStatuses } from '../../api/order-statuses'
import type { OrderResponse, OrderStatusResponse } from '../../api/types'
import { statusColor, statusSteps } from '../../utils/orderStatus'
import { formatPhone, phoneDigits } from '../../utils/phone'
import { COLOR_LABELS, MATERIAL_LABELS, PRINT_LABELS } from '../../constants/ribbonLabels'
import './Account.css'

type Tab = 'profile' | 'orders' | 'designs'

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('uk-UA', { day: '2-digit', month: 'long', year: 'numeric' })
}

function OrderProgress({ status, statuses }: { status: string; statuses: OrderStatusResponse[] }) {
  const steps = statusSteps(statuses, status)
  const activeIdx = steps.findIndex(s => s.name === status)
  const activeColor = statusColor(statuses, status)
  return (
    <div className="ac-order-progress">
      {steps.map((step, i) => {
        const isActive = i <= activeIdx
        const color = isActive ? activeColor : '#cfdcee'
        return (
          <div key={step.id} className="ac-order-progress__step">
            {i > 0 && (
              <div
                className="ac-order-progress__line"
                style={{ background: color }}
              />
            )}
            <div className="ac-order-progress__dot-wrap">
              <div
                className={`ac-order-progress__dot ${isActive ? 'ac-order-progress__dot--active' : ''}`}
                style={isActive ? { background: color, boxShadow: `0 0 0 3px ${color}33` } : {}}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="ac-empty">
      <div className="ac-empty__icon">
        <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="12" y="16" width="40" height="34" rx="6" stroke="#cfdcee" strokeWidth="2.5" />
          <path d="M22 28h20M22 36h12" stroke="#cfdcee" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>
      <p className="ac-empty__text">{text}</p>
    </div>
  )
}

const Account = observer(function Account() {
  const { auth, cart, settings, toast } = useRootStore()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const tabParam = searchParams.get('tab') as Tab | null
  const tab: Tab = tabParam && ['profile', 'orders', 'designs'].includes(tabParam) ? tabParam : 'profile'

  function setTab(t: Tab) {
    setSearchParams(t === 'profile' ? {} : { tab: t }, { replace: true })
  }

  const [fullName, setFullName] = useState(auth.user?.fullName ?? '')
  const [phone, setPhone]       = useState(auth.user?.phone ? formatPhone(auth.user.phone) : '')
  const [profileErrors, setProfileErrors] = useState<{ fullName?: string; phone?: string }>({})

  const [sendingActivation, setSendingActivation] = useState(false)

  const [newPassword, setNewPassword]         = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordErrors, setPasswordErrors]   = useState<{ newPassword?: string; confirmPassword?: string }>({})

  const [orders, setOrders]           = useState<OrderResponse[]>([])
  const [statuses, setStatuses]       = useState<OrderStatusResponse[]>([])
  const [ordersLoading, setOrdersLoading] = useState(false)

  useEffect(() => {
    setOrdersLoading(true)
    getOrderStatuses().then(setStatuses).catch(() => {})
    getUserOrders()
      .then(res => setOrders(res.items))
      .catch(() => {})
      .finally(() => setOrdersLoading(false))
  }, [])

  if (!auth.isLoggedIn) {
    return <Navigate to="/auth" replace />
  }

  async function handleSaveProfile() {
    const digits = phoneDigits(phone)
    // Only the prefix left in the field means the phone was erased
    const hasPhone = digits.length > 3
    const e: typeof profileErrors = {}
    if (!fullName.trim()) e.fullName = 'Вкажіть ПІБ'
    if (hasPhone && !/^380\d{9}$/.test(digits)) e.phone = 'Вкажіть повний номер: +380 XX XXX XX XX'
    setProfileErrors(e)
    if (Object.keys(e).length > 0) return
    try {
      await auth.updateProfile(fullName.trim(), hasPhone ? '+' + digits : '')
      toast.show('Профіль оновлено')
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'Не вдалося зберегти профіль')
    }
  }

  async function handleChangePassword() {
    const e: typeof passwordErrors = {}
    if (!newPassword) e.newPassword = 'Введіть новий пароль'
    else if (newPassword.length < 8) e.newPassword = 'Мінімум 8 символів'
    if (!confirmPassword) e.confirmPassword = 'Підтвердіть пароль'
    else if (newPassword && confirmPassword !== newPassword) e.confirmPassword = 'Паролі не збігаються'
    if (Object.keys(e).length > 0) { setPasswordErrors(e); return }
    await auth.updatePassword(newPassword)
    setNewPassword('')
    setConfirmPassword('')
    setPasswordErrors({})
    toast.show('Пароль змінено')
  }

  async function handleSendActivation() {
    setSendingActivation(true)
    try {
      await api.post('/api/v1/auth/resend-activation', {})
      toast.show('Лист активації надіслано на ' + auth.user!.email)
    } catch {
      toast.show('Не вдалося надіслати лист')
    } finally {
      setSendingActivation(false)
    }
  }

  async function handleLogout() {
    await cart.save()
    auth.logout()
    navigate('/')
  }

  return (
    <div className="ac-page">
      <div className="ac-top-band">
        <div className="ac-container">
          <nav className="ac-breadcrumbs">
            <Link to="/" className="ac-breadcrumbs__link">Головна</Link>
            <span className="ac-breadcrumbs__sep">/</span>
            <span className="ac-breadcrumbs__current">Особистий кабінет</span>
          </nav>
        </div>
      </div>

      <div className="ac-container">
        <div className="ac-inner">

          <div className="ac-header">
            <div className="ac-avatar">
              {(auth.user!.fullName || auth.user!.name).slice(0, 1).toUpperCase()}
            </div>
            <div className="ac-header__info">
              <p className="ac-header__name">{auth.user!.fullName || auth.user!.name}</p>
              <p className="ac-header__email">{auth.user!.email}</p>
            </div>
            <div className="ac-header__verify">
              {auth.user!.isEmailVerified ? (
                <Tag color="success" style={{ fontSize: 13, padding: '3px 10px' }}>Активовано</Tag>
              ) : (
                <Button
                  size="small"
                  loading={sendingActivation}
                  onClick={handleSendActivation}
                  style={{ fontSize: 13 }}
                >
                  Надіслати лист активації
                </Button>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="ac-tabs">
            <button
              className={`ac-tabs__btn ${tab === 'profile' ? 'ac-tabs__btn--active' : ''}`}
              onClick={() => setTab('profile')}
            >
              Профіль
            </button>
            <button
              className={`ac-tabs__btn ${tab === 'orders' ? 'ac-tabs__btn--active' : ''}`}
              onClick={() => setTab('orders')}
            >
              Замовлення
            </button>
            <button
              className={`ac-tabs__btn ${tab === 'designs' ? 'ac-tabs__btn--active' : ''}`}
              onClick={() => setTab('designs')}
            >
              Збережені дизайни
            </button>
          </div>

          {/* Profile tab */}
          {tab === 'profile' && (
            <div className="ac-profile">

              <div className="ac-section">
                <h2 className="ac-section__title">Основні дані</h2>

                <div className="ac-field">
                  <label className="ac-label">ПІБ</label>
                  <Input
                    value={fullName}
                    onChange={e => { setFullName(e.target.value); setProfileErrors({}) }}
                    placeholder="Прізвище Ім'я По батькові"
                    size="large"
                    status={profileErrors.fullName ? 'error' : undefined}
                  />
                  {profileErrors.fullName && <span className="ac-error">{profileErrors.fullName}</span>}
                </div>

                <div className="ac-field">
                  <label className="ac-label">Телефон</label>
                  <Input
                    value={phone}
                    onChange={e => { setPhone(formatPhone(e.target.value)); setProfileErrors({}) }}
                    placeholder="+380 XX XXX XX XX"
                    size="large"
                    status={profileErrors.phone ? 'error' : undefined}
                  />
                  {profileErrors.phone && <span className="ac-error">{profileErrors.phone}</span>}
                </div>

                <div className="ac-field">
                  <label className="ac-label">Email</label>
                  <Input value={auth.user!.email} disabled size="large" />
                </div>

                <Button
                  type="primary"
                  className="ac-save-btn"
                  onClick={handleSaveProfile}
                  loading={auth.loading}
                >
                  Зберегти зміни
                </Button>
              </div>

              <div className="ac-section ac-section--password">
                <h2 className="ac-section__title">Зміна паролю</h2>

                <div className="ac-field">
                  <label className="ac-label">Новий пароль</label>
                  <Input.Password
                    value={newPassword}
                    onChange={e => { setNewPassword(e.target.value); setPasswordErrors(prev => { const n = { ...prev }; delete n.newPassword; return n }) }}
                    placeholder="Мінімум 8 символів"
                    size="large"
                    status={passwordErrors.newPassword ? 'error' : undefined}
                  />
                  {passwordErrors.newPassword && <span className="ac-error">{passwordErrors.newPassword}</span>}
                </div>

                <div className="ac-field">
                  <label className="ac-label">Підтвердження паролю</label>
                  <Input.Password
                    value={confirmPassword}
                    onChange={e => { setConfirmPassword(e.target.value); setPasswordErrors(prev => { const n = { ...prev }; delete n.confirmPassword; return n }) }}
                    placeholder="Повторіть новий пароль"
                    size="large"
                    status={passwordErrors.confirmPassword ? 'error' : undefined}
                  />
                  {passwordErrors.confirmPassword && <span className="ac-error">{passwordErrors.confirmPassword}</span>}
                </div>

                <Button
                  className="ac-password-btn"
                  onClick={handleChangePassword}
                  loading={auth.loading}
                >
                  Змінити пароль
                </Button>
              </div>

              <Button className="ac-logout-btn" onClick={handleLogout} danger>
                Вийти з акаунту
              </Button>
            </div>
          )}

          {tab === 'orders' && (
            <div className="ac-orders">
              {ordersLoading ? (
                <p style={{ textAlign: 'center', padding: '2rem', color: 'var(--muted)' }}>Завантаження...</p>
              ) : orders.length === 0 ? (
                <EmptyState text="Поки що тут немає замовлень" />
              ) : (
                orders.map(order => (
                  <div key={order.id} className="ac-order-card">
                    <div
                      className="ac-order-card__bar"
                      style={{ background: statusColor(statuses, order.status) }}
                    />
                    <div className="ac-order-card__body">
                      <div className="ac-order-card__header">
                        <div className="ac-order-card__meta">
                          <span className="ac-order-card__number">{order.orderNumber}</span>
                          <span className="ac-order-card__date">{formatDate(order.date)}</span>
                        </div>
                        <OrderProgress status={order.status} statuses={statuses} />
                        <span
                          className="ac-order-card__status-text"
                          style={{ color: statusColor(statuses, order.status) }}
                        >
                          {order.status}
                        </span>
                      </div>

                      <div className="ac-order-card__items">
                        {order.items.map((item, i) => (
                          <div key={i} className="ac-order-card__item">
                            <span className="ac-order-card__item-name">{item.name}</span>
                            <span className="ac-order-card__item-qty">{item.qty} шт × {item.price} грн</span>
                          </div>
                        ))}
                      </div>

                      <div className="ac-order-card__footer">
                        <span className="ac-order-card__total">{order.total} грн</span>
                        <button
                          className="ac-order-card__details-btn"
                          onClick={() => navigate(`/orders/${order.id}`)}
                        >
                          Деталі
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'designs' && (
            auth.savedDesigns.length === 0 && auth.savedBadgeDesigns.length === 0 && auth.savedCertificateDesigns.length === 0
              ? <EmptyState text="Поки що тут немає збережених дизайнів" />
              : (
                <div className="ac-designs">
                  {auth.savedDesigns.map(design => (
                    <div key={design.id} className="ac-design-card">
                      <div className="ac-design-card__preview">
                        <RibbonEditorPreview
                          mainText={design.state.mainText}
                          school={design.state.school || undefined}
                          color={design.state.color}
                          textColor={design.state.textColor}
                          extraTextColor={design.state.extraTextColor}
                          font={design.state.font}
                          emblemKey={design.state.emblemKey}
                        />
                      </div>
                      <div className="ac-design-card__body">
                        <div className="ac-design-card__header">
                          <span className="ac-design-card__name">{design.designName}</span>
                          <span className="ac-design-card__date">{design.savedAt}</span>
                        </div>
                        <div className="ac-design-card__tags">
                          <span className="ac-design-card__tag">{COLOR_LABELS[design.state.color] ?? design.state.color}</span>
                          <span className="ac-design-card__tag">{MATERIAL_LABELS[design.state.material] ?? design.state.material}</span>
                          <span className="ac-design-card__tag">{PRINT_LABELS[design.state.printType] ?? design.state.printType}</span>
                        </div>
                        <div className="ac-design-card__actions">
                          <Button
                            type="primary"
                            className="ac-design-card__open-btn"
                            onClick={() => {
                              auth.loadDesign(design)
                              navigate('/constructor/ribbon')
                            }}
                          >
                            Відкрити
                          </Button>
                          <Button
                            className="ac-design-card__cart-btn"
                            onClick={() => {
                              cart.addItem({
                                productId: null,
                                productName: `Стрічка: ${design.designName}`,
                                productCategory: 'ribbon',
                                basePrice: 0, // the price is in the tiers
                                tiers: designedRibbonTiers(settings, {
                                  material: design.state.material,
                                  printType: design.state.printType,
                                  extraText: Boolean(design.state.school.trim()),
                                }),
                                qty: 1,
                                namesData: null,
                                ribbonCustomization: {
                                  mainText: design.state.mainText,
                                  school: design.state.school,
                                  comment: design.state.comment,
                                  printType: design.state.printType,
                                  color: design.state.color,
                                  material: design.state.material,
                                  textColor: design.state.textColor,
                                  extraTextColor: design.state.extraTextColor,
                                  font: design.state.font,
                                  emblemKey: design.state.emblemKey,
                                  designName: design.designName,
                                },
                              })
                              toast.show(`"${design.designName}" додано до кошика`)
                            }}
                          >
                            В кошик
                          </Button>
                          <button
                            className="ac-design-card__remove-btn"
                            onClick={() => auth.removeDesign(design.id)}
                            aria-label="Видалити дизайн"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {auth.savedCertificateDesigns.map(design => (
                    <div key={`cert-${design.id}`} className="ac-design-card">
                      <div className="ac-design-card__preview" style={{ padding: 8, background: 'var(--soft)' }}>
                        <CertificateEditorPreview
                          templateUrl={null}
                          nativeOrientation="portrait"
                          orientation={design.state.orientation}
                          layout={null}
                          title={design.state.title}
                          bodyText={design.state.bodyText}
                          organization={design.state.organization}
                          year={design.state.year}
                          signerName={design.state.signerName}
                          signerTitle={design.state.signerTitle}
                          signer2Name={design.state.signer2Name || undefined}
                          signer2Title={design.state.signer2Title || undefined}
                          additionalText={design.state.additionalText || undefined}
                          fontFamily="Georgia, serif"
                          previewName="Ім'я отримувача"
                        />
                      </div>
                      <div className="ac-design-card__body">
                        <div className="ac-design-card__header">
                          <span className="ac-design-card__name">{design.designName}</span>
                          <span className="ac-design-card__date">{design.savedAt}</span>
                        </div>
                        <div className="ac-design-card__tags">
                          <span className="ac-design-card__tag">Грамота</span>
                          <span className="ac-design-card__tag">{design.state.title}</span>
                          {design.state.orientation === 'landscape'
                            ? <span className="ac-design-card__tag">Альбомна</span>
                            : <span className="ac-design-card__tag">Книжкова</span>
                          }
                        </div>
                        <div className="ac-design-card__actions">
                          <Button
                            type="primary"
                            className="ac-design-card__open-btn"
                            onClick={() => {
                              auth.loadCertificateDesign(design)
                              navigate('/constructor/certificate')
                            }}
                          >
                            Відкрити
                          </Button>
                          <button
                            className="ac-design-card__remove-btn"
                            onClick={() => auth.removeCertificateDesign(design.id)}
                            aria-label="Видалити дизайн"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {auth.savedBadgeDesigns.map(design => (
                    <div key={`badge-${design.id}`} className="ac-design-card">
                      <div className="ac-design-card__preview ac-design-card__preview--badge">
                        <BadgeEditorPreview
                          photoUrl={design.state.photoUrl}
                          photoTransform={design.state.photoTransform}
                          topText={design.state.topText}
                          bottomText={design.state.bottomText}
                          textColor="#1a1a2e"
                          fontSize={design.state.fontSize}
                          fontFamily="Arial, sans-serif"
                          onTransformChange={() => {}}
                          previewName=""
                          namePosition="top"
                        />
                      </div>
                      <div className="ac-design-card__body">
                        <div className="ac-design-card__header">
                          <span className="ac-design-card__name">{design.designName}</span>
                          <span className="ac-design-card__date">{design.savedAt}</span>
                        </div>
                        <div className="ac-design-card__tags">
                          <span className="ac-design-card__tag">Значок</span>
                          {design.state.topText && <span className="ac-design-card__tag">{design.state.topText}</span>}
                          {design.state.bottomText && <span className="ac-design-card__tag">{design.state.bottomText}</span>}
                        </div>
                        <div className="ac-design-card__actions">
                          <Button
                            type="primary"
                            className="ac-design-card__open-btn"
                            onClick={() => {
                              auth.loadBadgeDesign(design)
                              navigate('/constructor/badge')
                            }}
                          >
                            Відкрити
                          </Button>
                          <button
                            className="ac-design-card__remove-btn"
                            onClick={() => auth.removeBadgeDesign(design.id)}
                            aria-label="Видалити дизайн"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
          )}

        </div>
      </div>
    </div>
  )
})

export default Account
