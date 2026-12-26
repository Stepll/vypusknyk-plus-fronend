import { useEffect, useState } from 'react'
import { getDeliveryPrice, type NovaPoshtaPrice } from '../../api/nova-poshta'
import type { NovaPoshtaPoint } from './NovaPoshtaFields'

interface Props {
  point: NovaPoshtaPoint
  amount: number
  cod: boolean
  /** The shop pays for delivery, the buyer only for the money transfer */
  free: boolean
}

/** What the customer will pay Nova Poshta. Shows nothing until a branch is chosen or when the price is unavailable. */
export default function DeliveryPrice({ point, amount, cod, free }: Props) {
  const { cityRef } = point
  const postomat = /поштомат/i.test(point.warehouse)
  const request = cityRef && amount >= 1 && (cod || !free) ? `${cityRef}|${amount}|${cod}|${postomat}` : ''
  const [result, setResult] = useState<{ request: string; price: NovaPoshtaPrice } | null>(null)

  useEffect(() => {
    if (!request || !cityRef) return
    let outdated = false
    getDeliveryPrice(cityRef, amount, cod, postomat)
      .then(price => { if (!outdated) setResult({ request, price }) })
      .catch(() => {})
    return () => { outdated = true }
  }, [request, cityRef, amount, cod, postomat])

  if (!request || result?.request !== request) return null
  const { delivery, moneyTransfer } = result.price
  if (free && !moneyTransfer) return null

  return (
    <div className="co-delivery-price">
      {!free && (
        <div className="co-sidebar__row">
          <span>Доставка Новою Поштою</span>
          <span>≈ {Math.ceil(delivery)} грн</span>
        </div>
      )}
      {moneyTransfer > 0 && (
        <div className="co-sidebar__row">
          <span>Комісія за переказ</span>
          <span>≈ {Math.ceil(moneyTransfer)} грн</span>
        </div>
      )}
      <p className="co-delivery-price__note">
        Сплачується Новій Пошті при отриманні, окремо від суми замовлення. Розраховано для посилки до 2 кг.
      </p>
    </div>
  )
}
