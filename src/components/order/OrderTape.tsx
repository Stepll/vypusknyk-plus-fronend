import type { OrderStatusResponse } from '../../api/types'
import { statusSteps } from '../../utils/orderStatus'
import './OrderTape.css'

interface OrderTapeProps {
  status: string
  statuses: OrderStatusResponse[]
}

/** How far the order has come: the measuring tape is pulled out to the present status */
export default function OrderTape({ status, statuses }: OrderTapeProps) {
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
          {step.name}
        </li>
      ))}
    </ol>
  )
}
