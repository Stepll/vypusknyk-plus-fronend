import { useEffect, useState } from 'react'
import { getOrderStatuses } from '../../api/order-statuses'
import { getUserOrders } from '../../api/orders'
import type { OrderResponse, OrderStatusResponse } from '../../api/types'

/** Orders of the signed-in buyer, the newest first. Undefined while loading */
export function useMyOrders() {
  const [orders, setOrders] = useState<OrderResponse[]>()
  const [statuses, setStatuses] = useState<OrderStatusResponse[]>([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    // Together: without the statuses every order would look unfinished for a moment
    Promise.all([getUserOrders(), getOrderStatuses().catch(() => [])])
      .then(([list, known]) => { setStatuses(known); setOrders(list.items) })
      .catch(() => setFailed(true))
  }, [])

  return { orders, statuses, failed }
}
