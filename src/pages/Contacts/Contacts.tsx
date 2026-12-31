import { useState, useEffect } from 'react'
import { Button, Input, Select } from 'antd'
import { observer } from 'mobx-react-lite'
import { getPageContent, pageContentPath } from '../../api/page-content'
import { initialData } from '../../ssr/initialData'
import { useRootStore } from '../../stores/RootStore'
import './Contacts.css'

// ─── CMS Types ────────────────────────────────────────────────────────────────

interface ContactsContent {
  hero: { label: string; title: string; subtitle: string }
  contactInfo: { phone: string; phoneHref: string; email: string; instagramHandle: string; instagramHref: string; businessHours: string }
  wholesale: { eyebrow: string; title: string; desc: string; listItems: string[]; viberHref: string; telegramHref: string }
}

const DEFAULT_CONTENT: ContactsContent = {
  hero: { label: 'Контакти', title: 'Маєте питання?', subtitle: 'Напишіть нам — відповімо в найближчий робочий час.' },
  contactInfo: {
    phone: '+380 (67) 671-45-10', phoneHref: 'tel:+380676714510',
    email: 'vypusk.org@gmail.com',
    instagramHandle: '@vypusknyk.plus', instagramHref: 'https://instagram.com/vypusknyk.plus',
    businessHours: 'Пн–Пт, 9:00–18:00',
  },
  wholesale: {
    eyebrow: 'Для шкіл та організацій', title: 'Оптові замовлення',
    desc: 'Якщо ви організовуєте свято для всієї школи або замовляєте для кількох класів одночасно — зв\'яжіться з нами напряму. Обговоримо умови, терміни та знижку для великого замовлення.',
    listItems: ['Від 50 стрічок — індивідуальна ціна', 'Пріоритетне виробництво в пік сезону', 'Один менеджер веде замовлення від початку до доставки'],
    viberHref: 'viber://chat?number=+380676714510', telegramHref: 'https://t.me/+380676714510',
  },
}

// ─── Letter ───────────────────────────────────────────────────────────────────

const TOPICS = ['Замовлення', 'Власний дизайн', 'Оптове замовлення', 'Питання', 'Інше']

// ─── Page ─────────────────────────────────────────────────────────────────────

export default observer(function Contacts() {
  const { settings } = useRootStore()
  const [cms, setCms] = useState(() => initialData<ContactsContent>(pageContentPath('contacts')) ?? DEFAULT_CONTENT)
  const [topic, setTopic] = useState(TOPICS[0])
  const [text, setText] = useState('')

  useEffect(() => {
    getPageContent<ContactsContent>('contacts').then(setCms).catch(() => {})
  }, [])

  const { hero, contactInfo, wholesale } = cms

  const bot = settings.get('telegram_bot')
  const phoneNumber = contactInfo.phoneHref.replace('tel:', '')

  /** The shop has no address on the server for messages, so the letter goes from the mail of the buyer */
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    window.location.href = `mailto:${contactInfo.email}?subject=${encodeURIComponent(topic)}&body=${encodeURIComponent(text)}`
  }

  return (
    <div className="page contacts-page">

      <div className="container">
        <h1 className="page-title page-title--large">{hero.title}</h1>
        <p className="page-lead">{hero.subtitle}</p>

        <div className="contacts-main">
          <ul className="contacts-list">
            <li>
              <a href={contactInfo.phoneHref}>{contactInfo.phone}</a>
              <p>{contactInfo.businessHours}</p>
              <p className="contacts-list__apps">
                <a href={`viber://chat?number=${phoneNumber}`}>Viber</a>
                <a href={`https://t.me/${phoneNumber}`} target="_blank" rel="noopener noreferrer">Telegram</a>
              </p>
            </li>
            {bot && (
              <li>
                <a href={`https://t.me/${bot}`} target="_blank" rel="noopener noreferrer">@{bot}</a>
                <p>Бот у Telegram: каталог, замовлення й чат з менеджером</p>
              </li>
            )}
            <li>
              <a href={`mailto:${contactInfo.email}`}>{contactInfo.email}</a>
              <p>Відповідаємо протягом дня</p>
            </li>
            <li>
              <a href={contactInfo.instagramHref} target="_blank" rel="noopener noreferrer">{contactInfo.instagramHandle}</a>
              <p>Instagram</p>
            </li>
          </ul>

          <form className="contacts-form" onSubmit={handleSubmit}>
            <h2>Написати листа</h2>
            <label htmlFor="contacts-topic">Тема</label>
            <Select
              id="contacts-topic"
              size="large"
              value={topic}
              onChange={setTopic}
              options={TOPICS.map(t => ({ value: t, label: t }))}
            />
            <label htmlFor="contacts-text">Повідомлення</label>
            <Input.TextArea
              id="contacts-text"
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="Наприклад: потрібно 28 стрічок на випускний 20 червня"
              rows={5}
              maxLength={1500}
              required
            />
            <Button type="primary" htmlType="submit" className="main-btn">Написати листа</Button>
            <p>Відкриється ваша пошта з готовим текстом. Залишиться натиснути «Надіслати».</p>
          </form>
        </div>
      </div>

      <section className="contacts-wholesale mat">
        <div className="container">
          <div>
            <h2 className="page-title">{wholesale.title}</h2>
            <p>{wholesale.desc}</p>
            <ul>
              {wholesale.listItems.map(item => <li key={item}>{item}</li>)}
            </ul>
          </div>
          <div className="contacts-wholesale__buttons">
            <Button className="main-btn" href={wholesale.viberHref}>Написати у Viber</Button>
            <Button className="main-btn" href={wholesale.telegramHref}>Написати у Telegram</Button>
          </div>
        </div>
      </section>

    </div>
  )
})
