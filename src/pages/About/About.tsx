import { useState, useEffect } from 'react'
import { observer } from 'mobx-react-lite'
import { Link } from 'react-router-dom'
import { Button } from 'antd'
import RibbonEditorPreview from '../../components/ui/RibbonEditorPreview'
import Stats from '../../components/ui/Stats'
import Steps from '../../components/ui/Steps'
import { getPageContent, pageContentPath } from '../../api/page-content'
import { initialData } from '../../ssr/initialData'
import { useRootStore } from '../../stores/RootStore'
import { fillTerms } from '../../utils/shopTerms'
import './About.css'

// ─── CMS Types ────────────────────────────────────────────────────────────────

export interface AboutContent {
  hero: { label: string; title: string }
  stats: { value: number; suffix: string; label: string }[]
  whoWeAre: { sectionLabel: string; title: string; paragraph1: string; paragraph2: string; photoUrl: string | null }
  howWeWork: { sectionLabel: string; title: string; steps: { num: string; title: string; desc: string; note: string | null }[] }
  whyUs: { sectionLabel: string; title: string; items: { title: string; desc: string }[] }
  faq: { sectionLabel: string; title: string; items: { q: string; a: string }[] }
  contacts: { phone: string; phoneHref: string; email: string; instagramHandle: string; instagramHref: string; businessHours: string }
}

const DEFAULT: AboutContent = {
  hero: { label: 'Про нас', title: 'Ми робимо так, щоб кожен учень отримав свою стрічку — з власним іменем, кольором і характером' },
  stats: [
    { value: 2003, suffix: '', label: 'рік заснування' },
    { value: 500, suffix: '+', label: 'шкіл замовляли у нас' },
    { value: 10000, suffix: '+', label: 'стрічок виготовлено' },
  ],
  whoWeAre: {
    sectionLabel: 'Хто ми', title: 'Випускник+',
    paragraph1: 'Виготовляємо іменні стрічки, медалі та аксесуари для шкільних свят з 2003 року. Працюємо зі школами, ліцеями та гімназіями по всій Україні — від невеликих сільських класів до великих міських шкіл на 200+ випускників.',
    paragraph2: 'Приймаємо замовлення онлайн і відправляємо в будь-яку точку країни. Кожне замовлення — іменне, кожна стрічка — перевірена перед відправкою.',
    photoUrl: null,
  },
  howWeWork: {
    sectionLabel: 'Як ми працюємо', title: 'Від замовлення до дверей',
    steps: [
      { num: '01', title: 'Оформіть замовлення', desc: 'Оберіть товари з каталогу або скористайтеся конструктором. Вкажіть імена, кількість та побажання щодо дизайну.', note: null },
      { num: '02', title: 'Виробництво', desc: 'Виготовляємо кожну стрічку вручну з перевіркою якості. Стандартне замовлення — {{production_days}} робочих днів.', note: null },
      { num: '03', title: 'Доставка', desc: 'Відправляємо Новою Поштою або Укрпоштою по всій Україні. Надсилаємо трек-номер одразу після відправки.', note: null },
    ],
  },
  whyUs: {
    sectionLabel: 'Наші переваги', title: 'Чому обирають нас',
    items: [
      { title: 'Якісні матеріали', desc: 'Використовуємо атласні та сатинові стрічки з чіткою якісною вишивкою або друком — не вицвітають і не мнуться.' },
      { title: 'Іменне виготовлення', desc: "Кожна стрічка з власним іменем учня. Дівчата отримують «Випускниця», хлопці — «Випускник». Без помилок — перевіряємо кожне ім'я." },
      { title: 'Швидкі терміни', desc: 'Стандарт — {{production_days}} робочих днів.' },
      { title: 'Доставка по всій Україні', desc: 'Нова Пошта або Укрпошта в будь-яке місто та село. Відстежуйте посилку за трек-номером.' },
    ],
  },
  faq: {
    sectionLabel: 'Питання та відповіді', title: 'Часті запитання',
    items: [
      { q: 'Чи пишете ви "Випускниця" для дівчат?', a: 'Так. При оформленні замовлення ви вказуєте список імен — ми автоматично визначаємо рід або ви можете вказати вручну для кожного учня. Дівчата отримують «Випускниця», хлопці — «Випускник». Жодних додаткових доплат.' },
      { q: 'Чи можна запропонувати власний дизайн?', a: "Так. Зв'яжіться з нами через Viber, Telegram або email — надішліть ескіз або опис ідеї. Обговоримо деталі та зробимо макет для погодження перед виробництвом." },
      { q: 'Чи є у вас сатинові стрічки?', a: 'Так. Пропонуємо сатинові стрічки з повною кастомізацією: колір тканини, колір та шрифт тексту, розташування напису, додаткові елементи. Сатин виглядає особливо елегантно на випускних вечорах.' },
    ],
  },
  contacts: {
    phone: '+380 (67) 671-45-10', phoneHref: 'tel:+380676714510',
    email: 'vypusk.org@gmail.com',
    instagramHandle: '@vypusknyk.plus', instagramHref: 'https://instagram.com/vypusknyk.plus',
    businessHours: 'Пн–Пт, 9:00–18:00',
  },
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const About = observer(function About() {
  const { settings } = useRootStore()
  const [cms, setCms] = useState(() => initialData<AboutContent>(pageContentPath('about')) ?? DEFAULT)

  useEffect(() => {
    getPageContent<AboutContent>('about').then(setCms).catch(() => {})
  }, [])

  const { hero, stats, whoWeAre, howWeWork, whyUs, faq, contacts } = cms

  return (
    <div className="page">

      <div className="container">
        <h1 className="page-title about-title">{hero.title}</h1>
        <Stats items={stats} />
      </div>

      <section className="container about-who">
        <div>
          <h2 className="page-title">{whoWeAre.title}</h2>
          <p>{whoWeAre.paragraph1}</p>
          <p>{whoWeAre.paragraph2}</p>
        </div>
        <div className="about-who__picture mat">
          {whoWeAre.photoUrl
            ? <img src={whoWeAre.photoUrl} alt="Фото виробництва" loading="lazy" />
            : <RibbonEditorPreview color="white" textColor="black" tight />}
        </div>
      </section>

      <Steps
        title={howWeWork.title}
        steps={howWeWork.steps.map(step => ({
          title: step.title,
          desc: [fillTerms(step.desc, settings), step.note].filter(Boolean).join(' '),
        }))}
      />

      <section className="container about-section">
        <h2 className="page-title">{whyUs.title}</h2>
        <ul className="about-why">
          {whyUs.items.map(item => (
            <li key={item.title}>
              <h3>{item.title}</h3>
              <p>{fillTerms(item.desc, settings)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="container about-section about-faq">
        <div>
          <h2 className="page-title">{faq.title}</h2>
          <Link to="/faq" className="main-link">Усі питання та відповіді</Link>
        </div>
        <ul>
          {faq.items.map(item => (
            <li key={item.q}>
              <h3>{item.q}</h3>
              <p>{fillTerms(item.a, settings)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="container about-section">
        <h2 className="page-title">Контакти</h2>
        <ul className="about-contacts">
          <li>
            <a href={contacts.phoneHref}>{contacts.phone}</a>
            <p>{contacts.businessHours}</p>
          </li>
          <li>
            <a href={`mailto:${contacts.email}`}>{contacts.email}</a>
            <p>Працюємо лише онлайн</p>
          </li>
          <li>
            <a href={contacts.instagramHref} target="_blank" rel="noopener noreferrer">{contacts.instagramHandle}</a>
            <p>Instagram</p>
          </li>
        </ul>
        <p className="about-buttons">
          <Link to="/catalog"><Button type="primary" className="main-btn">Переглянути каталог</Button></Link>
          <Link to="/constructor"><Button className="main-btn">Відкрити конструктор</Button></Link>
        </p>
      </section>

    </div>
  )
})

export default About
