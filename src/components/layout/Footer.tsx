import { Link } from 'react-router-dom'
import { observer } from 'mobx-react-lite'
import { useRootStore } from '../../stores/RootStore'
import './Footer.css'

function toTelHref(phone: string) {
  return 'tel:+' + phone.replace(/\D/g, '')
}
function toViberHref(num: string) {
  return 'viber://chat?number=%2B' + num.replace(/\D/g, '').replace(/^380/, '380')
}
function toTelegramHref(num: string) {
  return 'https://t.me/+' + num.replace(/\D/g, '')
}

export default observer(function Footer() {
  const { settings } = useRootStore()
  const year = new Date().getFullYear()

  const phone = settings.get('contact_phone', '+380 (67) 671-45-10')
  const email = settings.get('contact_email', 'vypusk.org@gmail.com')
  const hours = settings.get('working_hours', 'Пн–Пт, 9:00–18:00')
  const viber = settings.get('social_viber', '+380676714510')
  const telegram = settings.get('social_telegram', '+380676714510')
  const bot = settings.get('telegram_bot')
  const instagram = settings.get('social_instagram', 'https://www.instagram.com/vypusk_org/')

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div className="footer__brand">
            <p className="footer__logo">Випускник+</p>
            <p>Кастомні стрічки, медалі та аксесуари для шкільних свят. Виготовляємо з любов&apos;ю з 2003 року.</p>
          </div>

          <nav aria-label="Навігація">
            <h2>Навігація</h2>
            <Link to="/catalog">Каталог</Link>
            <Link to="/constructor">Конструктори</Link>
            <Link to="/events">Шкільні свята</Link>
            <Link to="/promotions">Акції</Link>
            <Link to="/about">Про нас</Link>
            <Link to="/contacts">Контакти</Link>
          </nav>

          <nav aria-label="Інформація">
            <h2>Інформація</h2>
            <Link to="/faq">Питання та відповіді</Link>
            <Link to="/delivery">Доставка та оплата</Link>
            <Link to="/returns">Повернення та обмін</Link>
            <Link to="/terms">Умови використання</Link>
            <Link to="/privacy">Політика конфіденційності</Link>
            <a href="/llms.txt">Для AI-помічників</a>
          </nav>

          <div className="footer__contacts">
            <h2>Контакти</h2>
            <a href={toTelHref(phone)}>{phone}</a>
            <p>{hours}</p>
            <a href={`mailto:${email}`}>{email}</a>
            <a href={toViberHref(viber)}>Viber</a>
            <a href={toTelegramHref(telegram)} target="_blank" rel="noreferrer">Telegram</a>
            {bot && <a href={`https://t.me/${bot}`} target="_blank" rel="noreferrer">Бот у Telegram</a>}
            <a href={instagram} target="_blank" rel="noreferrer">Instagram</a>
          </div>
        </div>

        <p className="footer__copyright">© {year} ФОП Кобрій Андрій Васильович. Усі права захищені.</p>
      </div>
    </footer>
  )
})
