import type { PublicTaskResponse } from '../../api/tasks'
import Coupon from './Coupon'
import { formatDay, formatDiscount } from './formatPromo'

/** What to do to get a promo code, and how much is done */
export default function TaskCoupon({ task }: { task: PublicTaskResponse }) {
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
        task.endsAt && `до ${formatDay(task.endsAt)}`,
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
