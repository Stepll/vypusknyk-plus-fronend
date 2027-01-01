import type { OrderStatusResponse } from '../../api/types'
import { statusName } from '../../utils/delivery'
import { statusSteps } from '../../utils/orderStatus'
import './OrderTape.css'

interface OrderTapeProps {
  status: string
  statuses: OrderStatusResponse[]
  /** Slug of the delivery method: those who come themselves see other words */
  delivery: string
}

/** How far the order has come: the measuring tape is pulled out to the present status */
export default function OrderTape({ status, statuses, delivery }: OrderTapeProps) {
  const steps = statusSteps(statuses, status)
  const now = steps.findIndex(s => s.name === status)
  if (now < 0) return null

  return (
    <ol className="order-tape">
      {steps.map((step, i) => (
        <li
          key={step.id}
          className={i <= now ? 'order-tape__step order-tape__step--done' : 'order-tape__step'}
          aria-current={i === now ? 'step' : undefined}
        >
          {statusName(step.name, delivery)}
        </li>
      ))}
    </ol>
  )
}
