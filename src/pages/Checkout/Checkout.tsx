import { useCallback, useState, useEffect, useRef } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Button, Input } from 'antd'
import PeakSeasonBanner from '../../components/ui/PeakSeasonBanner'
import { observer } from 'mobx-react-lite'
import { useRootStore } from '../../stores/RootStore'
import { cartItemTotal, hasNames, toOrderItem } from '../../stores/CartStore'
import { createOrder } from '../../api/orders'
import { orderChannel } from '../../utils/channel'
import { getGuestToken } from '../../api/guest'
import { getDeliveryMethods } from '../../api/delivery-methods'
import { getPaymentMethods } from '../../api/payment-methods'
import { getMyPromoCards, calculateDiscount } from '../../api/promotions'
import type { PromoCodeCardResponse, CalculateDiscountResponse } from '../../api/promotions'
import type { DeliveryMethodResponse, DeliveryCheckoutField, PaymentMethodResponse } from '../../api/types'
import NovaPoshtaField, { type NovaPoshtaPoint } from './NovaPoshtaFields'
import DeliveryPrice from './DeliveryPrice'
import { afterpayment, isDeliveryFree, paymentNote, productionDays } from '../../utils/shopTerms'
import PriceBreakdown from '../../components/cart/PriceBreakdown'
import { COLOR_LABELS, MATERIAL_LABELS, PRINT_LABELS } from '../../constants/ribbonLabels'
import './Checkout.css'
import { formatPhone, phoneDigits } from '../../utils/phone'

// ─── Types ───────────────────────────────────────────────────────────────────

interface CheckoutForm {
  fullName:       string
  phone:          string
  email:          string
  deliverySlug:   string
  deliveryFields: Record<string, string>
  payment:        string
  comment:        string
}

type FormErrors = Partial<Record<string, string>>

const BASE_FORM: Omit<CheckoutForm, 'fullName' | 'phone' | 'email'> = {
  deliverySlug:   '',
  deliveryFields: {},
  payment:        '',
  comment:        '',
}

const EMPTY_POINT: NovaPoshtaPoint = { city: '', warehouse: '' }

// ─── Validation ──────────────────────────────────────────────────────────────

function validate(
  form: CheckoutForm,
  activeFields: DeliveryCheckoutField[],
): FormErrors {
  const e: FormErrors = {}
  if (!form.fullName.trim()) e.fullName = 'Вкажіть ПІБ'
  if (phoneDigits(form.phone).length < 12) e.phone = 'Вкажіть повний номер телефону'
  if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Перевірте адресу пошти'
  for (const field of activeFields) {
    if (field.required && !form.deliveryFields[field.key]?.trim()) {
      e[field.key] = `Вкажіть: ${field.label}`
    } else if (field.key === 'postalCode' && form.deliveryFields.postalCode && !/^\d{5}$/.test(form.deliveryFields.postalCode.trim())) {
      e.postalCode = 'Індекс має 5 цифр'
    }
  }
  return e
}

// ─── PromoCardSelect ─────────────────────────────────────────────────────────

function PromoCardSelect({
  cards, selectedId, onChange,
}: {
  cards: PromoCodeCardResponse[]
  selectedId: number | null
  onChange: (id: number | null) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const selected = cards.find(c => c.id === selectedId) ?? null

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  function discountLabel(card: PromoCodeCardResponse) {
    return card.discountType === 'Percentage' ? `−${card.discountValue}%` : `−${card.discountValue} ₴`
  }

  return (
    <div className="co-promo-select" ref={ref}>
      <label className="co-promo-select__label">Промокод</label>

      {/* Trigger */}
      <div className="co-promo-trigger" onClick={() => setOpen(v => !v)}>
        {selected ? (
          <div
            className="co-promo-trigger__card"
            style={{ '--ticket-color': selected.cardColor } as React.CSSProperties}
          >
            <span className="co-promo-trigger__name">{selected.displayName}</span>
            <span className="co-promo-trigger__discount">{discountLabel(selected)}</span>
          </div>
        ) : (
          <span className="co-promo-trigger__placeholder">Використати промокод</span>
        )}
        <svg
          className={`co-promo-trigger__arrow ${open ? 'co-promo-trigger__arrow--open' : ''}`}
          width="16" height="16" viewBox="0 0 16 16" fill="none"
        >
          <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>

      {/* Dropdown */}
      {open && (
        <div className="co-promo-dropdown">
          {selected && (
            <button
              className="co-promo-dropdown__clear"
              onClick={() => { onChange(null); setOpen(false) }}
              type="button"
            >
              Не використовувати промокод
            </button>
          )}
          {cards.map(card => (
            <button
              key={card.id}
              className={`co-promo-ticket ${card.id === selectedId ? 'co-promo-ticket--selected' : ''}`}
              style={{ '--ticket-color': card.cardColor } as React.CSSProperties}
              onClick={() => { onChange(card.id); setOpen(false) }}
              type="button"
            >
              <div className="co-promo-ticket__left">
                <div className="co-promo-ticket__name">{card.displayName}</div>
                {card.minOrderAmount && (
                  <div className="co-promo-ticket__meta">від {card.minOrderAmount} ₴</div>
                )}
              </div>
              <div className="co-promo-ticket__discount">{discountLabel(card)}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Checkout ─────────────────────────────────────────────────────────────────

const Checkout = observer(function Checkout() {
  const { cart, auth, toast, settings } = useRootStore()
  const navigate = useNavigate()

  const [deliveryMethods, setDeliveryMethods] = useState<DeliveryMethodResponse[]>([])
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodResponse[]>([])
  const [form, setForm] = useState<CheckoutForm>({
    ...BASE_FORM,
    fullName: auth.user?.fullName ?? '',
    phone:    formatPhone(auth.user?.phone || '+380'),
    email:    auth.user?.email ?? '',
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [myCards, setMyCards] = useState<PromoCodeCardResponse[]>([])
  const [selectedPromoCardId, setSelectedPromoCardId] = useState<number | null>(null)
  const [discountInfo, setDiscountInfo] = useState<CalculateDiscountResponse | null>(null)
  const [npPoint, setNpPoint] = useState<NovaPoshtaPoint>(EMPTY_POINT)
  const [npManual, setNpManual] = useState(false)

  useEffect(() => {
    getDeliveryMethods().then(methods => {
      setDeliveryMethods(methods)
      if (methods.length > 0) {
        setForm(prev => ({ ...prev, deliverySlug: methods[0].slug, deliveryFields: {} }))
      }
    }).catch(() => {})

    getPaymentMethods().then(all => {
      const named = cart.items.some(hasNames)
      const methods = [...all.filter(m => m.slug !== 'cod'), ...all.filter(m => m.slug === 'cod' && !named)]
      setPaymentMethods(methods)
      const first = methods.find(m => m.isEnabled)
      if (first) setForm(prev => ({ ...prev, payment: first.slug }))
    }).catch(() => {})

    if (auth.isLoggedIn) {
      getMyPromoCards().then(setMyCards).catch(() => {})
    }
  }, [auth.isLoggedIn])

  useEffect(() => {
    cart.refreshPrices().then(messages => messages.forEach(m => toast.show(m)))
  }, [cart, toast])

  const updateDiscount = useCallback(() => {
    const cartItems = cart.items.map(i => ({
      productId: i.productId ?? null,
      qty: i.qty,
      unitPrice: cartItemTotal(i) / i.qty,
    }))
    calculateDiscount(cart.totalPrice, selectedPromoCardId ?? undefined, cartItems)
      .then(setDiscountInfo)
      .catch(() => setDiscountInfo(null))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart, cart.totalPrice, selectedPromoCardId])

  useEffect(updateDiscount, [updateDiscount])

  if (cart.items.length === 0 && !submitted) {
    return <Navigate to="/cart" replace />
  }

  const selectedMethod = deliveryMethods.find(m => m.slug === form.deliverySlug)
  const activeFields = selectedMethod?.checkoutFields.filter(f => f.isEnabled) ?? []

  const finalTotal = discountInfo ? discountInfo.finalTotal : cart.totalPrice
  const freeDelivery = isDeliveryFree(finalTotal, settings)

  const isNovaPoshta = form.deliverySlug === 'nova-poshta'

  function set<K extends keyof CheckoutForm>(key: K, value: CheckoutForm[K]) {
    setForm(prev => ({ ...prev, [key]: value }))
    if (errors[key as string]) setErrors(prev => { const n = { ...prev }; delete n[key as string]; return n })
  }

  function setDelivery(slug: string) {
    setForm(prev => ({ ...prev, deliverySlug: slug, deliveryFields: {} }))
    setNpPoint(EMPTY_POINT)
    setErrors({})
  }

  function setFieldValue(key: string, value: string) {
    setForm(prev => ({ ...prev, deliveryFields: { ...prev.deliveryFields, [key]: value } }))
    if (errors[key]) setErrors(prev => { const n = { ...prev }; delete n[key]; return n })
  }

  function changeNpPoint(point: NovaPoshtaPoint) {
    setNpPoint(point)
    setForm(prev => ({ ...prev, deliveryFields: { ...prev.deliveryFields, city: point.city, warehouse: point.warehouse } }))
    setErrors(prev => {
      const n = { ...prev }
      if (point.city) delete n.city
      if (point.warehouse) delete n.warehouse
      return n
    })
  }

  function switchToManual() {
    if (!npManual) toast.show('Пошук Нової Пошти зараз недоступний. Впишіть адресу вручну')
    setNpManual(true)
  }

  async function handleSubmit() {
    const e = validate(form, activeFields)
    setErrors(e)
    if (Object.keys(e).length > 0) return

    setSubmitting(true)
    try {
      const order = await createOrder({
        items: cart.items.map(toOrderItem),
        delivery: {
          method:     form.deliverySlug,
          city:       form.deliveryFields['city'],
          warehouse:  form.deliveryFields['warehouse'],
          cityRef:      isNovaPoshta ? npPoint.cityRef : undefined,
          warehouseRef: isNovaPoshta ? npPoint.warehouseRef : undefined,
          postalCode: form.deliveryFields['postalCode']?.trim(),
        },
        recipient: {
          fullName: form.fullName,
          phone: '+' + phoneDigits(form.phone),
        },
        payment: form.payment,
        email:   form.email.trim() || undefined,
        comment: form.comment || undefined,
        guestToken: auth.isLoggedIn ? undefined : getGuestToken(),
        userPromoCardId: selectedPromoCardId ?? undefined,
        expectedTotal: discountInfo?.finalTotal,
        channel: orderChannel(),
      })
      setSubmitted(true)
      cart.clear()
      navigate('/order-success', { state: { order } })
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'Помилка при оформленні замовлення')
      // The refusal may mean that a promo code or a discount has just ended
      updateDiscount()
      if (auth.isLoggedIn) getMyPromoCards().then(setMyCards).catch(() => {})
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="co-page">
      <div className="co-top-band">
        <div className="co-container">
          <nav className="co-breadcrumbs">
            <Link to="/" className="co-breadcrumbs__link">Головна</Link>
            <span className="co-breadcrumbs__sep">/</span>
            <Link to="/cart" className="co-breadcrumbs__link">Кошик</Link>
            <span className="co-breadcrumbs__sep">/</span>
            <span className="co-breadcrumbs__current">Оформлення</span>
          </nav>
        </div>
      </div>
      <PeakSeasonBanner />

      <div className="co-container">
        <div className="co-layout">

          {/* ── Form ── */}
          <div className="co-form">
            <h1 className="co-title">Оформлення замовлення</h1>

            {/* Section 1: Contact */}
            <div className="co-section">
              <h2 className="co-section__title">Контактні дані</h2>

              <div className="co-field">
                <label className="co-label">ПІБ *</label>
                <Input
                  value={form.fullName}
                  onChange={e => set('fullName', e.target.value)}
                  placeholder="Прізвище Ім'я По батькові"
                  size="large"
                  status={errors.fullName ? 'error' : undefined}
                />
                {errors.fullName && <span className="co-error">{errors.fullName}</span>}
              </div>

              <div className="co-field">
                <label className="co-label">Телефон *</label>
                <Input
                  value={form.phone}
                  onChange={e => set('phone', formatPhone(e.target.value))}
                  placeholder="+380 XX XXX XX XX"
                  size="large"
                  status={errors.phone ? 'error' : undefined}
                />
                {errors.phone && <span className="co-error">{errors.phone}</span>}
              </div>

              <div className="co-field">
                <label className="co-label">Email</label>
                <Input
                  value={form.email}
                  onChange={e => set('email', e.target.value)}
                  placeholder="email@example.com"
                  type="email"
                  size="large"
                  status={errors.email ? 'error' : undefined}
                />
                {errors.email
                  ? <span className="co-error">{errors.email}</span>
                  : <p className="co-delivery-price__note">Надішлемо реквізити, підтвердження оплати й номер посилки</p>}
              </div>
            </div>

            {/* Section 2: Delivery */}
            <div className="co-section">
              <h2 className="co-section__title">Доставка</h2>

              <div className="co-delivery-options">
                {deliveryMethods.map(m => (
                  <button
                    key={m.slug}
                    className={`co-delivery-card ${form.deliverySlug === m.slug ? 'co-delivery-card--active' : ''}`}
                    onClick={() => setDelivery(m.slug)}
                  >
                    <span className="co-delivery-card__radio" />
                    <span className="co-delivery-card__label">{m.name}</span>
                  </button>
                ))}
              </div>

              {activeFields.map(field => {
                return (
                  <div key={field.key} className="co-field">
                    <label className="co-label" htmlFor={`delivery-${field.key}`}>
                      {field.label}{field.required ? ' *' : ''}
                    </label>
                    {isNovaPoshta && (field.key === 'city' || field.key === 'warehouse') ? (
                      <NovaPoshtaField
                        id={`delivery-${field.key}`}
                        field={field.key}
                        point={npPoint}
                        manual={npManual}
                        hasError={!!errors[field.key]}
                        onChange={changeNpPoint}
                        onUnavailable={switchToManual}
                      />
                    ) : (
                      <Input
                        id={`delivery-${field.key}`}
                        value={form.deliveryFields[field.key] ?? ''}
                        onChange={e => setFieldValue(field.key, e.target.value)}
                        size="large"
                        status={errors[field.key] ? 'error' : undefined}
                      />
                    )}
                    {errors[field.key] && <span className="co-error">{errors[field.key]}</span>}
                  </div>
                )
              })}
            </div>

            {/* Section 3: Payment */}
            <div className="co-section">
              <h2 className="co-section__title">Оплата</h2>
              <div className="co-delivery-options">
                {paymentMethods.map(m => (
                  m.isEnabled ? (
                    <button
                      key={m.slug}
                      className={`co-delivery-card ${form.payment === m.slug ? 'co-delivery-card--active' : ''}`}
                      onClick={() => set('payment', m.slug)}
                    >
                      <span className="co-delivery-card__radio" />
                      <span className="co-delivery-card__label">{m.name}</span>
                    </button>
                  ) : (
                    <button key={m.slug} className="co-delivery-card co-delivery-card--disabled" disabled>
                      <span className="co-delivery-card__radio" />
                      <div>
                        <span className="co-delivery-card__label">{m.name}</span>
                        <span className="co-delivery-card__badge">Незабаром</span>
                      </div>
                    </button>
                  )
                ))}
              </div>
              {paymentNote(form.payment, finalTotal, settings) && (
                <p className="co-delivery-price__note">{paymentNote(form.payment, finalTotal, settings)}</p>
              )}
            </div>

            {/* Section 4: Comment */}
            <div className="co-section">
              <h2 className="co-section__title">Коментар</h2>
              <Input.TextArea
                value={form.comment}
                onChange={e => set('comment', e.target.value)}
                placeholder="Побажання до замовлення"
                autoSize={{ minRows: 3, maxRows: 5 }}
              />
            </div>
          </div>

          {/* ── Sidebar ── */}
          <div className="co-sidebar">
            <h2 className="co-sidebar__title">Ваше замовлення</h2>

            <div className="co-sidebar__items">
              {cart.items.map(item => (
                <div key={item.id} className="co-sidebar__item">
                  <div className="co-sidebar__item-header">
                    <span className="co-sidebar__item-name">{item.productName}</span>
                    <span className="co-sidebar__item-price">{cartItemTotal(item)} грн</span>
                  </div>
                  <PriceBreakdown item={item} className="co-sidebar__item-qty" />
                  {item.badgeCustomization && (
                    <div className="co-sidebar__ribbon-params">
                      <span>{item.badgeCustomization.sizeLabel}</span>
                      {item.badgeCustomization.topText && <span>{item.badgeCustomization.topText}</span>}
                      {item.badgeCustomization.bottomText && <span>{item.badgeCustomization.bottomText}</span>}
                    </div>
                  )}
                  {item.ribbonCustomization && (
                    <div className="co-sidebar__ribbon-params">
                      <span>{COLOR_LABELS[item.ribbonCustomization.color] ?? item.ribbonCustomization.color}</span>
                      <span>{MATERIAL_LABELS[item.ribbonCustomization.material] ?? item.ribbonCustomization.material}</span>
                      <span>{PRINT_LABELS[item.ribbonCustomization.printType] ?? item.ribbonCustomization.printType}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Promo card selector */}
            {auth.isLoggedIn && myCards.length > 0 && (
              <PromoCardSelect
                cards={myCards}
                selectedId={selectedPromoCardId}
                onChange={setSelectedPromoCardId}
              />
            )}

            <div className="co-sidebar__divider" />

            {/* Price breakdown */}
            <div className="co-sidebar__breakdown">
              <div className="co-sidebar__row">
                <span>Сума</span>
                <span>{cart.totalPrice} грн</span>
              </div>
              {discountInfo && discountInfo.promotionDiscount > 0 && (
                <div className="co-sidebar__row co-sidebar__row--discount">
                  <span>
                    Акція{discountInfo.appliedPromotion ? ` «${discountInfo.appliedPromotion.name}»` : ''}
                  </span>
                  <span>−{discountInfo.promotionDiscount} грн</span>
                </div>
              )}
              {discountInfo && discountInfo.promoCodeDiscount > 0 && (
                <div className="co-sidebar__row co-sidebar__row--discount">
                  <span>
                    {discountInfo.appliedPromoCode?.displayName ?? 'Промокод'}
                  </span>
                  <span>−{discountInfo.promoCodeDiscount} грн</span>
                </div>
              )}
            </div>

            <div className="co-sidebar__divider" />

            <div className="co-sidebar__total">
              <span>До сплати</span>
              <span className="co-sidebar__total-value">
                {finalTotal} грн
              </span>
            </div>

            {freeDelivery && (
              <div className="co-delivery-price">
                <div className="co-sidebar__row">
                  <span>Доставка</span>
                  <span>безкоштовно</span>
                </div>
              </div>
            )}
            {isNovaPoshta && (
              <DeliveryPrice
                point={npPoint}
                amount={finalTotal}
                afterpayment={afterpayment(form.payment, finalTotal)}
                free={freeDelivery}
              />
            )}

            {(() => {
              const minAmount = settings.getNumber('min_order_amount', 0)
              const belowMin = minAmount > 0 && finalTotal < minAmount
              return (
                <>
                  <Button
                    type="primary"
                    className="co-sidebar__submit-btn"
                    onClick={handleSubmit}
                    loading={submitting}
                    disabled={belowMin}
                  >
                    Підтвердити замовлення
                  </Button>
                  {belowMin && (
                    <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--error)', textAlign: 'center' }}>
                      Мінімальна сума замовлення — {minAmount} грн
                    </p>
                  )}
                </>
              )
            })()}

            <p style={{ margin: '8px 0 0', fontSize: 12, color: 'var(--muted)', textAlign: 'center' }}>
              Орієнтовний термін виготовлення: {productionDays(settings)} робочих днів
            </p>

            <p className="co-sidebar__terms">
              Натискаючи, ви погоджуєтесь з <Link to="/terms">умовами використання</Link>
            </p>
          </div>

        </div>
      </div>
    </div>
  )
})

export default Checkout
