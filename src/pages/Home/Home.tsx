import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from 'antd'
import { observer } from 'mobx-react-lite'
import ChangingRibbon, { LookPicker, useChangingLook } from '../../components/ui/ChangingRibbon'
import CountUp from '../../components/ui/CountUp'
import CuttingMat from '../../components/ui/CuttingMat'
import MeasuringTape from '../../components/ui/MeasuringTape'
import ProductPicture from '../../components/ui/ProductPicture'
import QtyStepper from '../../components/ui/QtyStepper'
import RibbonEditorPreview, { type RibbonEditorPreviewProps } from '../../components/ui/RibbonEditorPreview'
import { getPageContent, pageContentPath } from '../../api/page-content'
import { getProducts, productsPath } from '../../api/products'
import type { PagedResponse, ProductResponse } from '../../api/types'
import { CLASS_LOOKS } from '../../constants/classLooks'
import { fabricHex } from '../../constants/fabric'
import { designedRibbonTiers, tierFor } from '../../constants/ribbonPrice'
import { initialData } from '../../ssr/initialData'
import { useRootStore } from '../../stores/RootStore'
import type { Product } from '../../types/product'
import { plural } from '../../utils/plural'
import { toProducts } from '../../utils/productColor'
import { freeDeliveryFrom, isDeliveryFree } from '../../utils/shopTerms'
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

// ─── Order for a class ────────────────────────────────────────────────────────

const USUAL_CLASS = 28

/** One ribbon to scale and a tape: how many pupils there are and what their ribbons cost */
const ClassOrder = observer(function ClassOrder() {
  const [qty, setQty] = useState(USUAL_CLASS)
  const { look, previous, pick } = useChangingLook()
  const navigate = useNavigate()
  const { settings } = useRootStore()

  const tiers = designedRibbonTiers(settings, { material: 'atlas', printType: 'foil', extraText: false })
  const price = tierFor(tiers, qty).named
  const sum = qty * price
  const freeFrom = freeDeliveryFrom(settings)

  return (
    <>
      <CuttingMat showHeight>
        <ChangingRibbon look={look} previous={previous} />
      </CuttingMat>
      <div className="class-order__pick">
        <div className="container">
          <p>Скільки учнів у класі? Потягніть позначку на сантиметрі.</p>
          <LookPicker look={look} pick={pick} />
        </div>
      </div>
      <MeasuringTape value={qty} onChange={setQty} tiers={tiers} kind="named" />
      <div className="container class-order__total">
        <QtyStepper value={qty} onChange={setQty} label="Кількість учнів" />
        <p aria-live="polite">
          <strong>{sum} грн</strong>
          {qty} {plural(qty, ['іменна стрічка', 'іменні стрічки', 'іменних стрічок'])} по {price} грн.
          {isDeliveryFree(sum, settings) && ' Доставка безкоштовна.'}
          {!isDeliveryFree(sum, settings) && freeFrom > 0 && ` Безкоштовна доставка від ${freeFrom} грн.`}
        </p>
        <Button
          type="primary"
          className="main-btn"
          onClick={() => navigate('/constructor/ribbon', { state: { qty, design: CLASS_LOOKS[look].design } })}
        >
          Почати замовлення
        </Button>
      </div>
    </>
  )
})

// ─── Prices ───────────────────────────────────────────────────────────────────

/** The most popular product of every category */
function onePerCategory(products: Product[]): Product[] {
  const best = new Map<number, Product>()
  for (const p of products) {
    const found = best.get(p.categoryId)
    if (!found || (p.popular && !found.popular)) best.set(p.categoryId, p)
  }
  return [...best.values()].sort((a, b) => a.categoryId - b.categoryId)
}

// ─── Gallery ──────────────────────────────────────────────────────────────────

type RibbonLook = Pick<RibbonEditorPreviewProps, 'color' | 'fill' | 'textColor' | 'extraTextColor'>

const GALLERY_LOOKS: RibbonLook[] = [
  { color: 'white', textColor: 'gold' },
  { color: 'blue-yellow' },
  { fill: fabricHex('coral') },
  { color: 'blue', textColor: 'gold' },
  { color: 'gold', textColor: 'black' },
  { color: 'white', textColor: 'black' },
]

// ─── Home ─────────────────────────────────────────────────────────────────────

export default function Home() {
  const [content, setContent] = useState(() => initialData<HomeContent>(pageContentPath('home')) ?? DEFAULT)

  const [products, setProducts] = useState(() => toProducts(initialData<PagedResponse<ProductResponse>>(productsPath)))

  useEffect(() => {
    getPageContent<HomeContent>('home').then(setContent).catch(() => {})
    getProducts().then(res => setProducts(toProducts(res))).catch(() => {})
  }, [])

  const { hero, stats, howItWorks, gallery, banner, testimonials } = content

  return (
    <div className="home">

      <section className="home-hero">
        <div className="home-hero__text">
          <div className="container">
            <h1>{hero.title} {hero.titleAccent}</h1>
            <p>{hero.subtitle}</p>
          </div>
        </div>
        <ClassOrder />
      </section>

      <section className="home-prices container">
        <h2 className="page-title">Ціни</h2>
        <ul>
          {onePerCategory(products).map(p => (
            <li key={p.id}>
              <Link to={`/catalog/${p.id}`} className="home-price">
                <span className="home-price__picture"><ProductPicture product={p} /></span>
                <span className="home-price__text">
                  <strong>{p.name}</strong>
                  <span>{p.description}</span>
                </span>
                <span className="product-price">від {p.price} грн</span>
                <span className="product-choose">Обрати</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="home-prices__links">
          <Link to="/catalog">{hero.button1Text}</Link>
          <Link to="/constructor">{hero.button2Text}</Link>
        </p>
      </section>

      <section className="home-steps">
        <div className="container">
          <h2 className="page-title">{howItWorks.sectionTitle}</h2>
          <ol>
            {howItWorks.steps.map((item, i) => (
              <li key={i}>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="home-gallery container">
        <h2 className="page-title">{gallery.sectionTitle}</h2>
        <div className="home-gallery__grid">
          {gallery.items.map((item, i) => (
            <figure key={i}>
              <div className="home-gallery__picture mat">
                {item.imageUrl
                  ? <img src={item.imageUrl} alt={item.label} loading="lazy" />
                  : <RibbonEditorPreview {...(GALLERY_LOOKS[i] ?? {})} tight />}
              </div>
              <figcaption>{item.label}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="home-notes container">
        <h2 className="page-title">{testimonials.sectionTitle}</h2>
        <div className="home-notes__grid">
          {testimonials.items.map(t => (
            <blockquote key={t.name}>
              <p>{t.text}</p>
              <footer>
                <strong>{t.name}</strong>
                <span>{t.role}</span>
              </footer>
            </blockquote>
          ))}
        </div>
        <dl className="home-stats">
          {stats.map(stat => (
            <div key={stat.label}>
              <dd><CountUp to={stat.value} suffix={stat.suffix} /></dd>
              <dt>{stat.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      <section className="home-banner mat">
        <div className="container">
          <div>
            <h2 className="page-title">{banner.title}</h2>
            <p>{banner.subtitle}</p>
          </div>
          <Link to="/constructor/ribbon">
            <Button className="main-btn">{banner.buttonText}</Button>
          </Link>
        </div>
      </section>

    </div>
  )
}
