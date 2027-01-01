import { LANDINGS, landingPath } from './landings'

export const SITE_NAME = 'Випускник+'

export interface PageMeta {
  title: string
  description?: string
}

/** What goes to the title and meta tags */
export function fullMeta({ title, description }: PageMeta) {
  return {
    title: `${title} | ${SITE_NAME}`,
    description: description || PAGE_META['/'].description!,
  }
}

/** Titles by path. The product and information pages add their own names after loading. */
export const PAGE_META: Record<string, PageMeta> = {
  '/': {
    title: 'Іменні стрічки на випускний, медалі та грамоти',
    description: 'Іменні стрічки для випускників, медалі, значки та грамоти для шкільних свят. Створіть дизайн онлайн і замовте на весь клас з доставкою по Україні.',
  },
  '/catalog': {
    title: 'Каталог стрічок, медалей і грамот',
    description: 'Стрічки для випускників, медалі, грамоти та аксесуари для школи. Оберіть готовий товар або додайте імена учнів.',
  },
  '/constructor': {
    title: 'Конструктор стрічок, значків і грамот',
    description: 'Створіть власний дизайн стрічки, значка або грамоти онлайн і одразу побачте, який матиме вигляд готовий виріб.',
  },
  '/constructor/ribbon': {
    title: 'Конструктор іменних стрічок',
    description: 'Оберіть колір, матеріал, шрифт і емблему, додайте школу, клас та імена випускників. Стрічку видно на екрані одразу.',
  },
  '/constructor/badge': {
    title: 'Конструктор значків',
    description: 'Створіть значок зі своїм фото й написом: оберіть розмір, шрифт і колір тексту та замовте онлайн.',
  },
  '/constructor/certificate': {
    title: 'Конструктор грамот',
    description: 'Оберіть шаблон грамоти, додайте текст, імена учнів і підписи та замовте друк онлайн.',
  },
  '/events': {
    title: 'Стрічки та нагороди для шкільних свят',
    description: 'Ідеї стрічок, медалей і грамот для випускного, останнього дзвоника, олімпіад та інших шкільних подій.',
  },
  '/promotions': {
    title: 'Акції та знижки',
    description: 'Чинні знижки на стрічки, медалі, грамоти та аксесуари для шкільних свят.',
  },
  '/about': {
    title: 'Про нас',
    description: 'Випускник+ виготовляє іменні стрічки, медалі та аксесуари для шкільних свят.',
  },
  '/contacts': {
    title: 'Контакти',
    description: 'Телефон, пошта й адреса Випускник+. Напишіть нам, якщо потрібна допомога із замовленням.',
  },
  '/delivery': { title: 'Доставка та оплата' },
  '/faq': {
    title: 'Питання та відповіді',
    description: 'Скільки коштують іменні стрічки на клас, за скільки днів їх виготовимо, як передати список учнів, оплатити й отримати замовлення.',
  },
  '/privacy': { title: 'Політика конфіденційності' },
  '/terms': { title: 'Умови використання' },
  '/returns': {
    title: 'Повернення та обмін',
    description: 'Як повернути чи обміняти товар протягом 14 днів, що з іменними виробами, хто оплачує пересилку й коли повернемо гроші.',
  },
  '/cart': { title: 'Кошик' },
  '/order': {
    title: 'Ваш список товарів',
    description: 'Готовий список: перевірте товари, кількість і ціну, додайте імена та покладіть усе в кошик.',
  },
  '/checkout': { title: 'Оформлення замовлення' },
  '/order-success': { title: 'Замовлення прийнято' },
  '/orders/guest': { title: 'Мої замовлення' },
  '/auth': { title: 'Вхід і реєстрація' },
  '/account': { title: 'Особистий кабінет' },
  '/verify-email': { title: 'Підтвердження пошти' },
  '/forgot-password': { title: 'Відновлення пароля' },
  '/reset-password': { title: 'Новий пароль' },
  ...Object.fromEntries(LANDINGS.map(l => [landingPath(l), { title: l.title, description: l.description }])),
}
