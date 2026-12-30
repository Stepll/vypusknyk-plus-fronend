import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from 'antd'
import { observer } from 'mobx-react-lite'
import { useRootStore } from '../../stores/RootStore'
import { getPromotions, promotionsPath, type PublicPromotionResponse } from '../../api/promotions'
import { getTasks, type PublicTaskResponse } from '../../api/tasks'
import Coupon from '../../components/promo/Coupon'
import MyPromoCodes from '../../components/promo/MyPromoCodes'
import TaskCoupon from '../../components/promo/TaskCoupon'
import { formatDay, formatDiscount } from '../../components/promo/formatPromo'
import { initialData } from '../../ssr/initialData'
import './Promotions.css'

function promotionDates({ status, startsAt, endsAt }: PublicPromotionResponse): string {
  const dates = [startsAt && `з ${formatDay(startsAt)}`, endsAt && `до ${formatDay(endsAt)}`].filter(Boolean).join(' ')
  return dates || (status === 'upcoming' ? 'незабаром' : 'постійна акція')
}

const Promotions = observer(function Promotions() {
  const { auth } = useRootStore()
  const [promotions, setPromotions] = useState(() => initialData<PublicPromotionResponse[]>(promotionsPath) ?? [])
  const [tasks, setTasks] = useState<PublicTaskResponse[]>([])

  useEffect(() => {
    getPromotions().then(setPromotions).catch(() => {})
    getTasks().then(setTasks).catch(() => {})
  }, [])

  useEffect(() => {
    if (!auth.isLoggedIn) return
    getTasks().then(setTasks).catch(() => {})
  }, [auth.isLoggedIn])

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
            <MyPromoCodes />
          )}
        </section>
      </div>
    </div>
  )
})

export default Promotions
