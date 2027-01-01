import { useCallback, useState, useEffect, useRef } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Button, Input, Select } from 'antd'
import Choice, { Choices } from '../../components/form/Choice'
import Field from '../../components/form/Field'
import DeliveryFields from '../../components/delivery/DeliveryFields'
import { deliveryErrors, deliveryPayload, emptyDelivery, fromSaved, type DeliveryValue } from '../../components/delivery/deliveryValue'
import Breadcrumbs from '../../components/ui/Breadcrumbs'
import Section from '../../components/ui/Section'
import PeakSeasonBanner from '../../components/ui/PeakSeasonBanner'
import { observer } from 'mobx-react-lite'
import { useRootStore } from '../../stores/RootStore'
import { cartItemTotal, hasNames, toOrderItem } from '../../stores/CartStore'
import { getSavedDelivery } from '../../api/account'
import { createOrder } from '../../api/orders'
import { countStep, orderAdClick, orderChannel } from '../../utils/channel'
import { getGuestToken } from '../../api/guest'
import { getDeliveryMethods } from '../../api/delivery-methods'
import { getPaymentMethods } from '../../api/payment-methods'
import { getMyPromoCards, calculateDiscount } from '../../api/promotions'
import type { PromoCodeCardResponse, CalculateDiscountResponse } from '../../api/promotions'
import type { DeliveryMethodResponse, PaymentMethodResponse } from '../../api/types'
import DeliveryPrice from './DeliveryPrice'
import { paymentLabel, PICKUP } from '../../utils/delivery'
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
  payment:        string
  comment:        string
}

type FormErrors = Partial<Record<string, string>>

const BASE_FORM: Omit<CheckoutForm, 'fullName' | 'phone' | 'email'> = {
  payment:        '',
  comment:        '',
}

function validate(form: CheckoutForm): FormErrors {
  const e: FormErrors = {}
  if (!form.fullName.trim()) e.fullName = 'Вкажіть ПІБ'
  if (phoneDigits(form.phone).length < 12) e.phone = 'Вкажіть повний номер телефону'
  if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Перевірте адресу пошти'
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
  const [delivery, setDelivery] = useState<DeliveryValue>(() => emptyDelivery(''))
  const [prefilled, setPrefilled] = useState<'saved' | 'last' | null>(null)
  // What the buyer has already typed is never replaced with the saved delivery
  const touched = useRef({ recipient: false, delivery: false })

  useEffect(() => {
    async function loadDelivery() {
      const methods = await getDeliveryMethods()
      setDeliveryMethods(methods)
      if (methods.length > 0) setDelivery(prev => prev.method ? prev : emptyDelivery(methods[0].slug))
      if (!auth.isLoggedIn) return

      const found = await getSavedDelivery()
      if (!found) return
      const { fullName, phone, method } = found.delivery
      const value = await fromSaved(found.delivery)
      if (!touched.current.recipient) {
        setForm(prev => ({ ...prev, fullName: fullName || prev.fullName, phone: phone ? formatPhone(phone) : prev.phone }))
      }
      if (!touched.current.delivery && methods.some(m => m.slug === method)) {
        setDelivery(value)
        setPrefilled(found.saved ? 'saved' : 'last')
      }
    }
    loadDelivery().catch(() => {})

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
    if (cart.items.length > 0) countStep('checkout')
    cart.refreshPrices().then(messages => messages.forEach(m => toast.show(m)))
  }, [cart, toast])

  const updateDiscount = useCallback(() => {
    const cartItems = cart.items.map(i => ({
      productId: i.productId ?? null,
      qty: i.qty,
      unitPrice: cartItemTotal(i, cart.items) / i.qty,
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

  const finalTotal = discountInfo ? discountInfo.finalTotal : cart.totalPrice
  const isPickup = delivery.method === PICKUP
  const freeDelivery = !isPickup && isDeliveryFree(finalTotal, settings)
  const isNovaPoshta = delivery.method === 'nova-poshta'

  function set<K extends keyof CheckoutForm>(key: K, value: CheckoutForm[K]) {
    if (key === 'fullName' || key === 'phone') touched.current.recipient = true
    setForm(prev => ({ ...prev, [key]: value }))
    if (errors[key as string]) setErrors(prev => { const n = { ...prev }; delete n[key as string]; return n })
  }

  function changeDelivery(value: DeliveryValue) {
    touched.current.delivery = true
    setPrefilled(null)
    setDelivery(value)
    // Errors of the changed fields go away, of the untouched ones stay
    setErrors(prev => Object.fromEntries(Object.entries(prev).filter(([key]) =>
      value.method === delivery.method ? value.fields[key] === delivery.fields[key] : key in form)))
  }

  async function handleSubmit() {
    const e = { ...validate(form), ...deliveryErrors(delivery, deliveryMethods) }
    setErrors(e)
    if (Object.keys(e).length > 0) {
      setTimeout(showFirstError)
      return
    }

    setSubmitting(true)
    try {
      const order = await createOrder({
        items: cart.items.map(i => toOrderItem(i, cart.items)),
        delivery: deliveryPayload(delivery),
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
        adClick: orderAdClick(),
      })
      countStep('order')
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

  const note = paymentNote(form.payment, finalTotal, settings, delivery.method)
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
                note={`Надішлемо реквізити, підтвердження оплати й ${isPickup ? 'лист, коли замовлення буде готове' : 'номер посилки'}`}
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
              <DeliveryFields id="delivery" methods={deliveryMethods} value={delivery} errors={errors} onChange={changeDelivery} />
              {prefilled && (
                <p className="form-note">
                  {prefilled === 'saved' ? 'Підставили доставку з вашого профілю.' : 'Підставили доставку з минулого замовлення.'} Її можна змінити.
                </p>
              )}
            </Section>

            <Section title="Оплата">
              <Field label="Спосіб оплати" note={note}>
                <Choices>
                  {paymentMethods.filter(m => m.isEnabled).map(m => (
                    <Choice key={m.slug} kind="chip" active={form.payment === m.slug} onClick={() => set('payment', m.slug)}>{paymentLabel(m, delivery.method)}</Choice>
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
                  <p>{cartItemTotal(item, cart.items)} грн</p>
                  <div>
                    <PriceBreakdown item={item} all={cart.items} />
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
              {isPickup && <p>Самовивіз у Вінниці, безкоштовно.</p>}
              {isNovaPoshta && (
                <DeliveryPrice
                  point={delivery.point}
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
              Орієнтовний термін виготовлення: {productionDays(settings)} робочих днів.
              {cart.items.some(i => i.namesData && hasNames(i)) && ' Іменні стрічки з передоплатою робимо першими.'} Підтверджуючи, ви погоджуєтесь
              з <Link to="/terms">умовами використання</Link>.
            </p>
          </aside>
        </div>
      </div>
    </div>
  )
})

export default Checkout
