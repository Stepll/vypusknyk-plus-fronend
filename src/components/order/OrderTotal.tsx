import './OrderTotal.css'

export default function OrderTotal({ sum }: { sum: number }) {
  return <p className="order-total">Разом <strong>{sum} грн</strong></p>
}
