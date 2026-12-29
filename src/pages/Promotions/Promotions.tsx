import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button, Input, message } from 'antd'
import { observer } from 'mobx-react-lite'
import { useRootStore } from '../../stores/RootStore'
import {
  getPromotions, promotionsPath, getMyPromoCards, activatePromoCode,
  type PublicPromotionResponse, type PromoCodeCardResponse,
} from '../../api/promotions'
import { initialData } from '../../ssr/initialData'
import { getTasks, type PublicTaskResponse } from '../../api/tasks'
import './Promotions.css'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDiscount(type: 'Percentage' | 'FixedAmount', value: number) {
  return type === 'Percentage' ? `−${value}%` : `−${value} грн`
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' })
}

// ─── Cards ────────────────────────────────────────────────────────────────────

interface CouponProps {
  discount: string
  title: string
  desc?: string
  /** When the discount works, one after another */
  terms: (string | false | undefined)[]
  /** Colour that the admin chose for a promo code */
  color?: string
  children?: ReactNode
}

/** A piece of the measuring tape with the discount on it */
function Coupon({ discount, title, desc, terms, color, children }: CouponProps) {
  return (
    <li className="coupon">
      <p className="coupon__discount" style={color ? { borderColor: color } : undefined}>{discount}</p>
      <h3>{title}</h3>
      {desc && <p>{desc}</p>}
      <p className="coupon__terms">{terms.filter(Boolean).join(', ')}</p>
      {children}
    </li>
  )
}

function promotionDates({ status, startsAt, endsAt }: PublicPromotionResponse): string {
  const dates = [startsAt && `з ${formatDate(startsAt)}`, endsAt && `до ${formatDate(endsAt)}`].filter(Boolean).join(' ')
  return dates || (status === 'upcoming' ? 'незабаром' : 'постійна акція')
}

function TaskCoupon({ task }: { task: PublicTaskResponse }) {
  const progress = task.userProgress ?? undefined
  return (
    <Coupon
      discount={formatDiscount(task.rewardDiscountType, task.rewardDiscountValue)}
      color={task.rewardCardColor}
      title={task.name}
      desc={task.description}
      terms={[
        `нагорода: ${task.rewardDisplayName}`,
        task.targetCategoryName && `категорія: ${task.targetCategoryName}`,
        task.endsAt && `до ${formatDate(task.endsAt)}`,
      ]}
    >
      {task.isCompleted && <p className="coupon__done">Завдання виконано</p>}
      {!task.isCompleted && progress !== undefined && (
        <p className="coupon__progress">
          <progress max={task.targetValue} value={progress} aria-label={task.name} />
          {progress} з {task.targetValue}
        </p>
      )}
    </Coupon>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const Promotions = observer(function Promotions() {
  const { auth } = useRootStore()
  const [promotions, setPromotions] = useState(() => initialData<PublicPromotionResponse[]>(promotionsPath) ?? [])
  const [cards, setCards] = useState<PromoCodeCardResponse[]>([])
  const [tasks, setTasks] = useState<PublicTaskResponse[]>([])
  const [code, setCode] = useState('')
  const [activating, setActivating] = useState(false)
  const [loadingCards, setLoadingCards] = useState(false)
  const cardsRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    getPromotions().then(setPromotions).catch(() => {})
    getTasks().then(setTasks).catch(() => {})
  }, [])

  useEffect(() => {
    if (!auth.isLoggedIn) return
    setLoadingCards(true)
    getMyPromoCards().then(setCards).catch(() => {}).finally(() => setLoadingCards(false))
    getTasks().then(setTasks).catch(() => {})
  }, [auth.isLoggedIn])

  const handleActivate = async () => {
    if (!code.trim()) return
    setActivating(true)
    try {
      const card = await activatePromoCode(code.trim())
      setCards(prev => {
        if (prev.find(c => c.id === card.id)) return prev
        return [card, ...prev]
      })
      setCode('')
      message.success(`Промокод «${card.displayName}» активовано`)
      cardsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Промокод не знайдено або недійсний'
      message.error(msg)
    } finally {
      setActivating(false)
    }
  }

  return (
    <div className="page">
      <div className="container">
        <h1 className="page-title page-title--large">Акції та знижки</h1>
        <p className="page-lead">Акції діють самі, коли ви оформлюєте замовлення. Промокод можна зберегти в акаунті.</p>

        <section className="promo-section">
          <h2 className="page-title">Поточні акції</h2>
          {promotions.length === 0 ? (
            <p>Зараз акцій немає.</p>
          ) : (
            <ul className="coupons">
              {promotions.map(p => (
                <Coupon
                  key={p.id}
                  discount={formatDiscount(p.discountType, p.discountValue)}
                  title={p.name}
                  desc={p.description}
                  terms={[!!p.minOrderAmount && `замовлення від ${p.minOrderAmount} грн`, promotionDates(p)]}
                />
              ))}
            </ul>
          )}
          <Link to="/catalog" className="main-link">Перейти до каталогу</Link>
        </section>

        {tasks.length > 0 && (
          <section className="promo-section">
            <h2 className="page-title">Завдання</h2>
            <p>Виконайте умову, і промокод з&apos;явиться у вашому акаунті.</p>
            <ul className="coupons">
              {tasks.map(task => <TaskCoupon key={task.id} task={task} />)}
            </ul>
          </section>
        )}

        <section className="promo-section">
          <h2 className="page-title">Мої промокоди</h2>
          {!auth.isLoggedIn ? (
            <>
              <p>Увійдіть в акаунт, щоб активувати промокод і бачити свої знижки.</p>
              <Link to="/auth"><Button type="primary" className="main-btn">Увійти</Button></Link>
            </>
          ) : (
            <>
              <form className="promo-code" onSubmit={e => { e.preventDefault(); handleActivate() }}>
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
              {loadingCards && <p>Завантаження...</p>}
              {!loadingCards && cards.length === 0 && <p>Промокодів ще немає.</p>}
              <ul className="coupons" ref={cardsRef}>
                {cards.map(card => (
                  <Coupon
                    key={card.id}
                    discount={formatDiscount(card.discountType, card.discountValue)}
                    color={card.cardColor}
                    title={card.displayName}
                    desc={card.description}
                    terms={[
                      !!card.minOrderAmount && `замовлення від ${card.minOrderAmount} грн`,
                      card.endsAt ? `до ${formatDate(card.endsAt)}` : 'без терміну дії',
                    ]}
                  />
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  )
})

export default Promotions
