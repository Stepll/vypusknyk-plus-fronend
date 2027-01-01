import { Typography } from 'antd'
import { observer } from 'mobx-react-lite'
import type { OrderResponse } from '../../api/types'
import { useRootStore } from '../../stores/RootStore'
import { isTestAccount, restNote } from '../../utils/shopTerms'
import './PaymentRequisites.css'

type Props = {
  order: Pick<OrderResponse, 'orderNumber' | 'total' | 'requiredPrepayment' | 'paidAmount' | 'delivery'>
}

/** Where to send the prepayment. Shows nothing once it is paid. */
const PaymentRequisites = observer(function PaymentRequisites({ order }: Props) {
  const { settings } = useRootStore()
  const now = order.requiredPrepayment - order.paidAmount
  if (!(now > 0) || !settings.loaded) return null

  const later = order.total - order.requiredPrepayment
  const iban = settings.get('payment_iban').trim()
  const rows = [
    ['Отримувач', settings.get('payment_recipient')],
    ['IBAN', iban],
    ['ЄДРПОУ / ІПН', settings.get('payment_tax_id')],
    ['Банк', settings.get('payment_bank')],
    ['Призначення', `Оплата за товар, замовлення ${order.orderNumber}`],
  ].filter(([, value]) => value.trim())

  return (
    <div className="pay-req">
      <p className="pay-req__sum">До сплати на рахунок: <strong>{now} грн</strong></p>
      {later > 0 && <p className="pay-req__note">Решта {later} грн {restNote(order.delivery.method)}.</p>}
      {iban ? (
        <>
          {isTestAccount(iban) && (
            <p className="pay-req__warning">Реквізити тестові, не сплачуйте за ними. Справжні надішле менеджер.</p>
          )}
          <dl className="pay-req__rows">
            {rows.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd><Typography.Text copyable={{ tooltips: ['Копіювати', 'Скопійовано'] }}>{value}</Typography.Text></dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="pay-req__note">Реквізити надішле менеджер, коли підтвердить замовлення.</p>
      )}
    </div>
  )
})

export default PaymentRequisites
