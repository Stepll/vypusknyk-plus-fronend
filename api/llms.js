import { apiUrl, LANDINGS, loadJson, loadProducts, siteUrl } from './_shop.js'

// Vercel Function behind /llms.txt: what the shop is and how an AI assistant can help a buyer.
// Chats often open only the page the person named and cannot walk through the catalogue,
// so everything needed for a link (codes, prices, ready links) is in this one file.
// The link format is read by src/utils/cartLink.ts, change them together

const oneLine = text => String(text).replace(/[\s[\]]+/g, ' ').trim()

function productList(products) {
  // A longer file would not be read to the end, then the characteristics stay on the product pages
  const detailed = products.length <= 100
  const groups = new Map()
  for (const product of products) {
    const name = product.categoryName || 'Інше'
    groups.set(name, [...(groups.get(name) ?? []), product])
  }
  return [...groups].map(([category, items]) => [
    `### ${oneLine(category)}`,
    '',
    ...items.map(({ id, name, price, minOrder, attributes = [] }) => {
      const min = Math.max(1, minOrder ?? 1)
      return `- код ${id}: [${oneLine(name)}](${siteUrl}/order?items=${id}:${min}), ${price} грн/шт`
        + (min > 1 ? `, від ${min} шт` : '')
        + (detailed && attributes.length ? `. ${attributes.map(a => `${oneLine(a.name)}: ${oneLine(a.value)}`).join('; ')}` : '')
    }),
  ].join('\n')).join('\n\n')
}

function ribbonPrices(settings) {
  const kinds = [['атласна', 'price_ribbon_named'], ['сатинова', 'price_satin_named']].filter(([, key]) => settings[key])
  if (!kinds.length) return ''
  const named = kinds.map(([kind, key]) => {
    const { [key]: price, [`${key}_bulk`]: bulk, [`${key}_bulk_from`]: from } = settings
    return `${kind} ${price} грн/шт` + (bulk && from ? `, від ${from} шт ${bulk} грн/шт` : '')
  })
  return `\n\nЦіна стрічки вказана без імені. З іменем учня: ${named.join('; ')}.`
    + ' Кількість рахуємо разом по всіх стрічках замовлення з однієї тканини, навіть із різними написами.'
    + ' Якщо стрічка без імені дорожча, то з іменем вона коштує стільки ж, скільки без нього. На стрічках «без напису» імена не друкуємо.'
}

function llmsTxt(products, settings) {
  const codes = products.length
    ? `усі коди є нижче в розділі «Товари, коди й ціни»`
    : `число в адресі товару (${siteUrl}/catalog/2 має код 2), коди беріть з каталогу: ${siteUrl}/catalog`
  const catalogue = products.length
    ? `## Товари, коди й ціни

Список оновлюється щогодини. Посилання біля назви відкриває товар одразу у списку покупця, кількість після двокрапки можна змінити. Далі йдуть ціна й характеристики. Чого тут немає, того не вигадуйте: порадьте запитати магазин.

${productList(products)}${ribbonPrices(settings)}

`
    : ''

  return `# Випускник+

> Український інтернет-магазин: іменні стрічки на випускний, медалі, значки та грамоти для шкіл і садочків. Дизайн складається онлайн, доставка Новою Поштою або Укрпоштою по всій Україні, ціни в гривнях.

## Посилання на готовий список товарів

Без підключень і ключів: дайте покупцю посилання, яке відкриє вже зібраний список. Він перевірить його, додасть імена й покладе в кошик одним натисканням.

    ${siteUrl}/order?items=КОД:КІЛЬКІСТЬ,КОД:КІЛЬКІСТЬ&utm_source=НАЗВА_ПОМІЧНИКА

- КОД: ${codes}
- КІЛЬКІСТЬ: ціле число, без неї буде найменша можлива. До 20 різних товарів.
- utm_source: chatgpt, claude, perplexity, gemini або copilot
- Приклад, 28 товарів з кодом 2 і 3 з кодом 7: ${siteUrl}/order?items=2:28,7:3&utm_source=chatgpt
- Приклад, один товар: ${siteUrl}/order?items=1:25&utm_source=claude

Цього файлу достатньо, щоб скласти посилання: відкривати каталог або сторінки товарів не обов'язково. Якщо можете, відкрийте готове посилання самі, на сторінці видно назви, ціни, суму й помилки. Якщо не можете, все одно дайте його покупцю: воно нічого не замовляє, а помилку в коді сторінка покаже.

Деякі чати прибирають адресу з посилання, і покупець бачить лише його назву. Тому давайте адресу двічі: посиланням і повним текстом у блоці коду, разом з усім після знака питання:

\`\`\`
${siteUrl}/order?items=2:28,7:3&utm_source=gemini
\`\`\`

Імена учнів, телефони й адреси в посилання не додавайте: імена для стрічок покупець впише на цій сторінці. Стрічку з власним написом він складе в конструкторі: ${siteUrl}/constructor/ribbon

${catalogue}## Замовлення через MCP-сервер

- MCP-сервер: ${apiUrl}/mcp (Streamable HTTP, без входу й ключів)
- Інструменти: catalog, ribbon_options, validate_names, quote, find_delivery_point, create_order_draft, order_status
- Помічник складає лише чернетку. Покупець відкриває посилання, перевіряє імена й адресу та сам підтверджує й оплачує замовлення.

## Сторінки

- [Каталог](${siteUrl}/catalog): готові товари й ціни
${LANDINGS.map(([path, name]) => `- [${name}](${siteUrl}${path})`).join('\n')}
- [Конструктор стрічок](${siteUrl}/constructor/ribbon): власний напис, імена за класами
- [Конструктор значків](${siteUrl}/constructor/badge)
- [Конструктор грамот](${siteUrl}/constructor/certificate)
- [Доставка та оплата](${siteUrl}/delivery)
- [Повернення та обмін](${siteUrl}/returns)
- [Питання та відповіді](${siteUrl}/faq): ціни, терміни виготовлення
- [Контакти](${siteUrl}/contacts)${settings.telegram_bot ? `\n- [Бот у Telegram](https://t.me/${settings.telegram_bot}): каталог, замовлення й чат з менеджером` : ''}
`
}

export async function GET() {
  const headers = { 'Content-Type': 'text/plain; charset=utf-8' }
  try {
    const [products, settings] = await Promise.all([loadProducts(), loadJson('/settings')])
    return new Response(llmsTxt(products.filter(p => p.availability !== 'out_of_stock'), settings), {
      headers: { ...headers, 'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' },
    })
  } catch (error) {
    // Without prices the rest of the description is still useful
    console.error(error)
    return new Response(llmsTxt([], {}), { headers: { ...headers, 'Cache-Control': 'no-store' } })
  }
}

export const HEAD = GET
