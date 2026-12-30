import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getTasks, type PublicTaskResponse } from '../../api/tasks'
import MyPromoCodes from '../../components/promo/MyPromoCodes'
import TaskCoupon from '../../components/promo/TaskCoupon'
import './Discounts.css'

/** Promo codes of the buyer and the tasks that give new ones */
export default function Discounts() {
  const [tasks, setTasks] = useState<PublicTaskResponse[]>([])

  useEffect(() => {
    getTasks().then(setTasks).catch(() => {})
  }, [])

  return (
    <div className="account-discounts">
      <section>
        <h2>Мої промокоди</h2>
        <p>Промокод можна вибрати, коли оформлюєте замовлення.</p>
        <MyPromoCodes />
      </section>
      {tasks.length > 0 && (
        <section>
          <h2>Завдання</h2>
          <p>Виконайте умову, і промокод з&apos;явиться тут.</p>
          <ul className="coupons">
            {tasks.map(task => <TaskCoupon key={task.id} task={task} />)}
          </ul>
        </section>
      )}
      <Link to="/promotions" className="main-link">Акції для всіх</Link>
    </div>
  )
}
