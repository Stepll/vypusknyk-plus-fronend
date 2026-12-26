import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from 'antd'
import RibbonEditorPreview, { type RibbonEditorPreviewProps } from '../../components/ui/RibbonEditorPreview'
import ClassRibbons from '../../components/ui/ClassRibbons'
import LinedTextarea from '../../components/ui/LinedTextarea'
import CountUp from '../../components/ui/CountUp'
import { getPageContent, pageContentPath } from '../../api/page-content'
import { initialData } from '../../ssr/initialData'
import { CLASS_LOOKS } from '../../constants/classLooks'
import { observer } from 'mobx-react-lite'
import { useRootStore } from '../../stores/RootStore'
import { designedRibbonTiers, tierFor } from '../../constants/ribbonPrice'
import { splitNames } from '../../utils/names'
import { plural } from '../../utils/plural'
import './Home.css'

// ─── CMS Types ───────────────────────────────────────────────────────────────

interface HomeContent {
  hero: { title: string; titleAccent: string; subtitle: string; button1Text: string; button2Text: string }
  stats: { value: number; suffix: string; label: string }[]
  howItWorks: { sectionLabel: string; sectionTitle: string; steps: { step: string; title: string; desc: string }[] }
  gallery: { sectionLabel: string; sectionTitle: string; items: { label: string; imageUrl: string | null }[] }
  banner: { title: string; subtitle: string; buttonText: string }
  testimonials: { sectionLabel: string; sectionTitle: string; items: { name: string; role: string; text: string }[] }
}

const DEFAULT: HomeContent = {
  hero: {
    title: 'Стрічки та аксесуари',
    titleAccent: 'для шкільних свят',
    subtitle: 'Кастомні іменні стрічки, медалі та святковий декор для випускних, олімпіад та будь-яких шкільних заходів',
    button1Text: 'Переглянути каталог',
    button2Text: 'Конструктор стрічок',
  },
  stats: [
    { value: 500, suffix: '+', label: 'шкіл замовляли у нас' },
    { value: 10000, suffix: '+', label: 'стрічок виготовлено' },
    { value: 2003, suffix: '', label: 'рік заснування' },
  ],
  howItWorks: {
    sectionLabel: 'Просто та зручно',
    sectionTitle: 'Як це працює',
    steps: [
      { step: '01', title: 'Оберіть товар', desc: 'Перегляньте каталог і знайдіть потрібну стрічку або аксесуар' },
      { step: '02', title: 'Налаштуйте дизайн', desc: 'Вкажіть текст, колір та стиль під ваш захід' },
      { step: '03', title: 'Оформіть замовлення', desc: 'Заповніть форму та оберіть зручний спосіб доставки' },
      { step: '04', title: 'Отримайте результат', desc: 'Доставимо готові вироби прямо до вашої школи' },
    ],
  },
  gallery: {
    sectionLabel: 'Наші роботи',
    sectionTitle: 'Приклади стрічок',
    items: [
      { label: 'Білий атлас, золото', imageUrl: null },
      { label: 'Синьо-жовтий, срібло', imageUrl: null },
      { label: 'Корал, білий текст', imageUrl: null },
      { label: 'Синій, золото', imageUrl: null },
      { label: 'Золотий атлас', imageUrl: null },
      { label: 'Білий, чорний текст', imageUrl: null },
    ],
  },
  banner: {
    title: 'Готуєтесь до випускного?',
    subtitle: 'Замовте іменні стрічки для всіх випускників — зробимо швидко та якісно',
    buttonText: 'Замовити стрічки',
  },
  testimonials: {
    sectionLabel: 'Відгуки',
    sectionTitle: 'Що кажуть вчителі',
    items: [
      { name: 'Олена Мельник', role: 'Класний керівник, ЗОШ №5', text: 'Замовляли стрічки на випускний — діти були в захваті! Якість чудова, доставили вчасно.' },
      { name: 'Наталія Коваль', role: 'Заступник директора', text: 'Дуже зручно замовляти онлайн. Менеджери швидко відповіли і допомогли з дизайном.' },
      { name: 'Ірина Шевченко', role: 'Організатор свят', text: 'Вже третій рік поспіль замовляємо тут. Якість стабільна, ціни доступні.' },
    ],
  },
}

// ─── Class list ───────────────────────────────────────────────────────────────

type RibbonLook = Pick<RibbonEditorPreviewProps, 'color' | 'fill' | 'textColor' | 'extraTextColor'>

const SAMPLE_NAMES = ['Марія Іваненко', 'Максим Коваленко', 'Вікторія Шевченко', 'Андрій Мельник', 'Олена Петренко']
const RIBBONS_SHOWN = 3

/** Names typed here become ribbons at once and go on to the constructor */
const ClassListOrder = observer(function ClassListOrder({ buttons }: { buttons: HomeContent['hero'] }) {
  const [list, setList] = useState('')
  const [look, setLook] = useState(0)
  const navigate = useNavigate()
  const { settings } = useRootStore()

  const names = splitNames(list)
  const count = Math.max(names.length, 1)
  const sum = count * tierFor(designedRibbonTiers(settings, { material: 'atlas', printType: 'foil', extraText: false }), count).named
  // The last names, so the one being typed is always on a ribbon
  const shown = names.length > 0 ? names.slice(-RIBBONS_SHOWN) : SAMPLE_NAMES.slice(0, RIBBONS_SHOWN)
  const hidden = names.length - shown.length

  return (
    <div className="class-order">
      <div className="class-order__sheet paper taped">
        <label className="class-order__label" htmlFor="home-class-list">
          Напишіть список класу, кожне ім&apos;я з нового рядка
        </label>
        <LinedTextarea
          id="home-class-list"
          value={list}
          onChange={setList}
          placeholder={SAMPLE_NAMES.join('\n')}
          minRows={5}
          maxRows={12}
        />
        <div className="class-order__total">
          <p aria-live="polite">
            <span className="class-order__sum">від {sum} грн</span>
            {names.length > 0
              ? `за ${names.length} ${plural(names.length, ['іменну стрічку', 'іменні стрічки', 'іменних стрічок'])}`
              : 'за іменну стрічку'}
          </p>
          <Button
            type="primary"
            className="notebook-btn"
            onClick={() => navigate('/constructor/ribbon', { state: { names: names.join('\n'), design: CLASS_LOOKS[look].design } })}
          >
            Обрати дизайн
          </Button>
        </div>
      </div>

      <div className="class-order__ribbons">
        <ClassRibbons names={shown} look={look} onLook={setLook} />
        {hidden > 0 && (
          <p className="class-order__more">і ще {hidden} {plural(hidden, ['стрічка', 'стрічки', 'стрічок'])}</p>
        )}
      </div>

      <div className="class-order__links">
        <Link to="/catalog">{buttons.button1Text}</Link>
        <Link to="/constructor">{buttons.button2Text}</Link>
      </div>
    </div>
  )
})

// ─── Gallery ──────────────────────────────────────────────────────────────────

const GALLERY_LOOKS: RibbonLook[] = [
  { color: 'white', textColor: 'gold' },
  { color: 'blue-yellow' },
  { fill: '#ff6b5b' },
  { color: 'blue', textColor: 'gold' },
  { color: 'gold', textColor: 'black' },
  { color: 'white', textColor: 'black' },
]

// ─── Home ─────────────────────────────────────────────────────────────────────

export default function Home() {
  const [content, setContent] = useState(() => initialData<HomeContent>(pageContentPath('home')) ?? DEFAULT)

  useEffect(() => {
    getPageContent<HomeContent>('home').then(setContent).catch(() => {})
  }, [])

  const { hero, stats, howItWorks, gallery, banner, testimonials } = content

  return (
    <div className="home">

      <section className="home-hero">
        <div className="container">
          <h1 className="home-hero__title">{hero.title} {hero.titleAccent}</h1>
          <p className="home-hero__subtitle">{hero.subtitle}</p>
          <ClassListOrder buttons={hero} />
        </div>
      </section>

      <section className="home-gallery">
        <div className="container">
          <h2 className="hand-title">{gallery.sectionTitle}</h2>
          <p className="home-lead">{gallery.sectionLabel}</p>
          <div className="home-gallery__grid">
            {gallery.items.map((item, i) => (
              <figure key={i} className="home-gallery__card paper taped">
                <div className="home-gallery__picture">
                  {item.imageUrl
                    ? <img src={item.imageUrl} alt={item.label} loading="lazy" />
                    : <RibbonEditorPreview {...(GALLERY_LOOKS[i] ?? {})} tight />}
                </div>
                <figcaption>{item.label}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="home-steps">
        <div className="container">
          <h2 className="hand-title">{howItWorks.sectionTitle}</h2>
          <p className="home-lead">{howItWorks.sectionLabel}</p>
          <ol className="home-steps__grid">
            {howItWorks.steps.map((item, i) => (
              <li key={i} className="home-step">
                <span className="home-step__number" aria-hidden="true">{i + 1}</span>
                <h3 className="home-step__title">{item.title}</h3>
                <p>{item.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="home-stats">
        <dl className="container home-stats__grid">
          {stats.map(stat => (
            <div key={stat.label} className="home-stat">
              <dd><CountUp to={stat.value} suffix={stat.suffix} /></dd>
              <dt>{stat.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      <section className="home-notes">
        <div className="container">
          <h2 className="hand-title">{testimonials.sectionTitle}</h2>
          <p className="home-lead">{testimonials.sectionLabel}</p>
          <div className="home-notes__grid">
            {testimonials.items.map(t => (
              <blockquote key={t.name} className="home-note paper taped">
                <p className="home-note__text">{t.text}</p>
                <footer>
                  <strong>{t.name}</strong>
                  <span>{t.role}</span>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      <section className="home-banner">
        <div className="container home-banner__inner">
          <div>
            <h2 className="hand-title">{banner.title}</h2>
            <p>{banner.subtitle}</p>
          </div>
          <Link to="/constructor/ribbon">
            <Button type="primary" className="notebook-btn">{banner.buttonText}</Button>
          </Link>
        </div>
      </section>

    </div>
  )
}
