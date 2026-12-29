import { useCallback, useState, useEffect } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Button, Input, Select } from 'antd'
import Choice, { Choices } from '../../components/form/Choice'
import Field from '../../components/form/Field'
import Breadcrumbs from '../../components/ui/Breadcrumbs'
import Section from '../../components/ui/Section'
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
import { itemFacts } from '../../utils/itemFacts'
import { formatPhone, phoneDigits } from '../../utils/phone'
import '../Cart/Cart.css'
import './Checkout.css'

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

/** The page goes to the first field that is not filled in properly */
function showFirstError() {
  document.querySelector('.checkout .form-error')?.closest('.form-field')?.querySelector('input')?.focus()
}

const promoLabel = (card: PromoCodeCardResponse) =>
  `${card.displayName}, −${card.discountValue}${card.discountType === 'Percentage' ? '%' : ' грн'}${card.minOrderAmount ? ` від ${card.minOrderAmount} грн` : ''}`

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
    if (Object.keys(e).length > 0) {
      setTimeout(showFirstError)
      return
    }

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

  const note = paymentNote(form.payment, finalTotal, settings)
  const soon = paymentMethods.filter(m => !m.isEnabled).map(m => m.name).join(', ')
  const minAmount = settings.getNumber('min_order_amount', 0)
  const belowMin = minAmount > 0 && finalTotal < minAmount

  return (
    <div className="checkout page">
      <PeakSeasonBanner />
      <div className="container">
        <Breadcrumbs path={[{ label: 'Головна', to: '/' }, { label: 'Кошик', to: '/cart' }]} current="Оформлення" />
        <h1 className="page-title page-title--large">Оформлення замовлення</h1>

        <div className="cart-layout">
          <div className="checkout__form">
            <Section title="Отримувач">
              <Field htmlFor="checkout-name" label="ПІБ" error={errors.fullName}>
                <Input
                  id="checkout-name"
                  autoComplete="name"
                  value={form.fullName}
                  onChange={e => set('fullName', e.target.value)}
                  placeholder="Прізвище Ім'я По батькові"
                  size="large"
                  status={errors.fullName ? 'error' : undefined}
                />
              </Field>
              <Field htmlFor="checkout-phone" label="Телефон" half error={errors.phone}>
                <Input
                  id="checkout-phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={e => set('phone', formatPhone(e.target.value))}
                  placeholder="+380 XX XXX XX XX"
                  size="large"
                  status={errors.phone ? 'error' : undefined}
                />
              </Field>
              <Field
                htmlFor="checkout-email" label="Email, якщо є" half error={errors.email}
                note="Надішлемо реквізити, підтвердження оплати й номер посилки"
              >
                <Input
                  id="checkout-email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={e => set('email', e.target.value)}
                  size="large"
                  status={errors.email ? 'error' : undefined}
                />
              </Field>
            </Section>

            <Section title="Доставка">
              <Field label="Служба доставки">
                <Choices>
                  {deliveryMethods.map(m => (
                    <Choice key={m.slug} kind="chip" active={form.deliverySlug === m.slug} onClick={() => setDelivery(m.slug)}>{m.name}</Choice>
                  ))}
                </Choices>
              </Field>
              {activeFields.map(field => {
                const id = `delivery-${field.key}`
                return (
                  <Field key={field.key} htmlFor={id} label={field.required ? field.label : `${field.label}, якщо є`} error={errors[field.key]}>
                    {isNovaPoshta && (field.key === 'city' || field.key === 'warehouse') ? (
                      <NovaPoshtaField
                        id={id}
                        field={field.key}
                        point={npPoint}
                        manual={npManual}
                        hasError={!!errors[field.key]}
                        onChange={changeNpPoint}
                        onUnavailable={switchToManual}
                      />
                    ) : (
                      <Input
                        id={id}
                        value={form.deliveryFields[field.key] ?? ''}
                        onChange={e => setFieldValue(field.key, e.target.value)}
                        size="large"
                        status={errors[field.key] ? 'error' : undefined}
                      />
                    )}
                  </Field>
                )
              })}
            </Section>

            <Section title="Оплата">
              <Field label="Спосіб оплати" note={note}>
                <Choices>
                  {paymentMethods.filter(m => m.isEnabled).map(m => (
                    <Choice key={m.slug} kind="chip" active={form.payment === m.slug} onClick={() => set('payment', m.slug)}>{m.name}</Choice>
                  ))}
                </Choices>
              </Field>
              {soon && <p className="form-note">Незабаром: {soon}.</p>}
            </Section>

            <Section title="Побажання">
              <Field htmlFor="checkout-comment" label="Коментар до замовлення, якщо є">
                <Input.TextArea
                  id="checkout-comment"
                  value={form.comment}
                  onChange={e => set('comment', e.target.value)}
                  autoSize={{ minRows: 3, maxRows: 8 }}
                />
              </Field>
            </Section>
          </div>

          <aside className="cart-summary paper">
            <h2>Ваше замовлення</h2>
            <ul className="checkout__items">
              {cart.items.map(item => (
                <li key={item.id}>
                  <p>{item.productName}</p>
                  <p>{cartItemTotal(item)} грн</p>
                  <div>
                    <PriceBreakdown item={item} />
                    {itemFacts(item).slice(0, 4).map(([, value]) => value).join(', ')}
                  </div>
                </li>
              ))}
            </ul>

            {auth.isLoggedIn && myCards.length > 0 && (
              <Field htmlFor="checkout-promo" label="Промокод">
                <Select
                  id="checkout-promo"
                  size="large"
                  allowClear
                  placeholder="Не використовувати"
                  value={selectedPromoCardId}
                  options={myCards.map(card => ({ value: card.id, label: promoLabel(card) }))}
                  onChange={id => setSelectedPromoCardId(id ?? null)}
                />
              </Field>
            )}

            <div className="checkout__sums">
              {finalTotal !== cart.totalPrice && (
                <p className="cart-summary__row"><span>Сума</span><span>{cart.totalPrice} грн</span></p>
              )}
              {discountInfo && discountInfo.promotionDiscount > 0 && (
                <p className="cart-summary__row">
                  <span>Акція{discountInfo.appliedPromotion ? ` «${discountInfo.appliedPromotion.name}»` : ''}</span>
                  <span>−{discountInfo.promotionDiscount} грн</span>
                </p>
              )}
              {discountInfo && discountInfo.promoCodeDiscount > 0 && (
                <p className="cart-summary__row">
                  <span>{discountInfo.appliedPromoCode?.displayName ?? 'Промокод'}</span>
                  <span>−{discountInfo.promoCodeDiscount} грн</span>
                </p>
              )}
              <p>До сплати</p>
              <p className="cart-summary__sum">{finalTotal} грн</p>
              {freeDelivery && <p>Доставка безкоштовна.</p>}
              {isNovaPoshta && (
                <DeliveryPrice
                  point={npPoint}
                  amount={finalTotal}
                  afterpayment={afterpayment(form.payment, finalTotal)}
                  free={freeDelivery}
                />
              )}
            </div>

            <Button type="primary" block className="main-btn" onClick={handleSubmit} loading={submitting} disabled={belowMin}>
              Підтвердити замовлення
            </Button>
            {belowMin && <p className="cart-summary__min">Мінімальна сума замовлення {minAmount} грн</p>}
            <p className="form-note">
              Орієнтовний термін виготовлення: {productionDays(settings)} робочих днів. Підтверджуючи, ви погоджуєтесь
              з <Link to="/terms">умовами використання</Link>.
            </p>
          </aside>
        </div>
      </div>
    </div>
  )
})

export default Checkout
