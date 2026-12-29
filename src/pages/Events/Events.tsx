import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Button } from 'antd'
import { getPageContent, pageContentPath } from '../../api/page-content'
import { initialData } from '../../ssr/initialData'
import { plural } from '../../utils/plural'
import YearTape from './YearTape'
import './Events.css'

// ─── Types ────────────────────────────────────────────────────────────────────

interface DiscountInfo { label: string; description: string }

interface SchoolEvent {
  id: string; month: number; day: number; dateLabel: string
  title: string; desc: string; discount?: DiscountInfo
}

interface EventsContent {
  hero: { eyebrow: string; title: string; subtitle: string }
  events: { id: string; month: number; day: number; dateLabel: string; title: string; desc: string; discountLabel: string; discountDescription: string }[]
}

// ─── Default data ─────────────────────────────────────────────────────────────

const DEFAULT_EVENTS: SchoolEvent[] = [
  { id: 'knowledge-day', month: 9, day: 1, dateLabel: '1 вересня', title: 'День знань', desc: 'Перший дзвоник, урочиста лінійка, першокласники зі стрічками. Один з найтепліших днів шкільного року.', discount: { label: '−10% на стрічки до першого вересня', description: 'Замовлення до 15 серпня.' } },
  { id: 'teachers-day', month: 10, day: 4, dateLabel: '4 жовтня', title: 'День вчителя', desc: 'Свято для тих, хто щодня вкладає серце в навчання. Учні готують виступи, вручають квіти й подарунки.', discount: { label: '−15% на подарункові набори від 3 шт', description: 'Від 3 подарункових наборів в одному замовленні.' } },
  { id: 'olympiads', month: 4, day: 15, dateLabel: 'Квітень', title: 'Олімпіади', desc: 'Фінальний всеукраїнський етап олімпіад з усіх предметів. Переможці заслуговують на гідну нагороду.', discount: { label: '−10% на комплект «медаль + грамота»', description: 'Медаль і грамота в одному замовленні.' } },
  { id: 'last-bell', month: 5, day: 25, dateLabel: '25 травня', title: 'Останній дзвоник', desc: "Урочиста лінійка для дев'ятикласників. Сльози, квіти, стрічки — момент, який запам'ятовується на все життя.", discount: { label: '−10% на стрічки «Випускник»', description: 'Замовлення до 15 вересня.' } },
  { id: 'graduation', month: 6, day: 20, dateLabel: 'Кінець червня', title: 'Випускний вечір', desc: 'Головне свято шкільного року. 11-й клас прощається зі школою — урочисто, зі стрічками, медалями й незабутніми емоціями.', discount: { label: '−10% на стрічки «Випускник»', description: 'Замовлення до 15 вересня.' } },
]

const DEFAULT_HERO = { eyebrow: 'Шкільний рік', title: 'Шкільні свята', subtitle: 'Плануйте свято заздалегідь. Ми підготуємо стрічки, медалі та грамоти вчасно — для будь-якого шкільного заходу.' }

// ─── School-year helpers ──────────────────────────────────────────────────────

const DAY = 86400000

/** July and August belong to the year that is about to start */
const startYear = (now: Date) => now.getFullYear() - (now.getMonth() < 6 ? 1 : 0)

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

const eventDate = (ev: SchoolEvent, now: Date) =>
  new Date(startYear(now) + (ev.month >= 9 ? 0 : 1), ev.month - 1, ev.day)

const daysLeft = (ev: SchoolEvent, now: Date) =>
  Math.round((eventDate(ev, now).getTime() - startOfDay(now).getTime()) / DAY)

function daysLabel(days: number): string {
  if (days < 0) return 'Минуло'
  if (days === 0) return 'Сьогодні'
  if (days === 1) return 'Завтра'
  return `Через ${days} ${plural(days, ['день', 'дні', 'днів'])}`
}

const SOON = 14

function EventRow({ event, days }: { event: SchoolEvent; days: number }) {
  const isPast = days < 0
  return (
    <li className={isPast ? 'event event--past' : 'event'}>
      <p className="event__when">
        <strong>{event.dateLabel}</strong>
        <span className={!isPast && days <= SOON ? 'event__days event__days--soon' : 'event__days'}>{daysLabel(days)}</span>
      </p>
      <div>
        <h2>{event.title}</h2>
        <p>{event.desc}</p>
        {event.discount && !isPast && (
          <p className="event__discount">
            <strong>{event.discount.label}</strong>
            {event.discount.description}
          </p>
        )}
      </div>
      {!isPast && (
        <Link to="/catalog">
          <Button size="large" type={days <= SOON ? 'primary' : 'default'}>Обрати товари</Button>
        </Link>
      )}
    </li>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const toEvents = (data: EventsContent): SchoolEvent[] => data.events.map(ev => ({
  id: ev.id, month: ev.month, day: ev.day, dateLabel: ev.dateLabel,
  title: ev.title, desc: ev.desc,
  discount: ev.discountLabel ? { label: ev.discountLabel, description: ev.discountDescription } : undefined,
}))

export default function Events() {
  const [initial] = useState(() => initialData<EventsContent>(pageContentPath('events')))
  const [events, setEvents] = useState(() => initial ? toEvents(initial) : DEFAULT_EVENTS)
  const [hero, setHero] = useState(initial?.hero ?? DEFAULT_HERO)

  useEffect(() => {
    getPageContent<EventsContent>('events').then(data => {
      setHero(data.hero)
      setEvents(toEvents(data))
    }).catch(() => {})
  }, [])

  const now = useMemo(() => new Date(), [])
  // The nearest one first, those that are over at the end
  const rows = events
    .map(event => ({ event, days: daysLeft(event, now) }))
    .sort((a, b) => Number(a.days < 0) - Number(b.days < 0) || a.days - b.days)

  return (
    <div className="page">
      <div className="container">
        <h1 className="page-title page-title--large">{hero.title}</h1>
        <p className="page-lead">{hero.subtitle}</p>
      </div>

      <YearTape startYear={startYear(now)} today={now} dates={events.map(ev => eventDate(ev, now))} />

      <ul className="container event-list">
        {rows.map(row => <EventRow key={row.event.id} {...row} />)}
      </ul>

      <p className="container"><Link to="/constructor" className="main-link">Створити власний дизайн у конструкторі</Link></p>
    </div>
  )
}
