import { useEffect, useRef, useState } from 'react'
import { Button, Input, message } from 'antd'
import { activatePromoCode, getMyPromoCards, type PromoCodeCardResponse } from '../../api/promotions'
import Coupon from './Coupon'
import { formatDay, formatDiscount } from './formatPromo'

/** Promo codes of the signed-in buyer and a field for a new one */
export default function MyPromoCodes() {
  const [cards, setCards] = useState<PromoCodeCardResponse[]>()
  const [failed, setFailed] = useState(false)
  const [code, setCode] = useState('')
  const [activating, setActivating] = useState(false)
  const cardsRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    getMyPromoCards().then(setCards).catch(() => setFailed(true))
  }, [])

  async function activate() {
    if (!code.trim()) return
    setActivating(true)
    try {
      const card = await activatePromoCode(code.trim())
      setCards((prev = []) => prev.some(c => c.id === card.id) ? prev : [card, ...prev])
      setCode('')
      message.success(`Промокод «${card.displayName}» активовано`)
      cardsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } catch (e) {
      message.error(e instanceof Error ? e.message : 'Промокод не знайдено або недійсний')
    } finally {
      setActivating(false)
    }
  }

  return (
    <>
      <form className="promo-code" onSubmit={e => { e.preventDefault(); void activate() }}>
        <label htmlFor="promo-code">Промокод</label>
        <Input
          id="promo-code"
          value={code}
          onChange={e => setCode(e.target.value.toUpperCase())}
          size="large"
          autoComplete="off"
        />
        <Button type="primary" htmlType="submit" size="large" loading={activating}>Активувати</Button>
      </form>
      {failed && !cards && <p role="alert">Не вдалося завантажити промокоди. Оновіть сторінку.</p>}
      {!failed && !cards && <p>Завантаження...</p>}
      {cards?.length === 0 && <p>Промокодів ще немає.</p>}
      <ul className="coupons" ref={cardsRef}>
        {cards?.map(card => (
          <Coupon
            key={card.id}
            discount={formatDiscount(card.discountType, card.discountValue)}
            color={card.cardColor}
            title={card.displayName}
            desc={card.description}
            terms={[
              !!card.minOrderAmount && `замовлення від ${card.minOrderAmount} грн`,
              card.endsAt ? `до ${formatDay(card.endsAt)}` : 'без терміну дії',
            ]}
          />
        ))}
      </ul>
    </>
  )
}
