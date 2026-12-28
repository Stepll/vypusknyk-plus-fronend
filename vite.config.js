import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

// Link previews need full addresses. Vercel gives the main domain itself, so a new
// domain is picked up on the next build
const siteUrl = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'vypusknyk-plus-fronend.vercel.app'}`

const siteUrlInHtml = {
  name: 'site-url',
  transformIndexHtml: html => html.replaceAll('__SITE_URL__', siteUrl),
}

// Search and AI bots may read everything except personal pages
const robotsTxt = `User-agent: *
Disallow: /account
Disallow: /auth
Disallow: /cart
Disallow: /checkout
Disallow: /draft/
Disallow: /order-success
Disallow: /orders/
Disallow: /verify-email
Disallow: /forgot-password
Disallow: /reset-password

Sitemap: ${siteUrl}/sitemap.xml
`

const textFiles = {
  name: 'text-files',
  apply: (_, { isSsrBuild }) => !isSsrBuild,
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt })
    this.emitFile({ type: 'asset', fileName: 'llms.txt', source: llmsTxt })
  },
}

// For AI assistants: what the shop is and how to order through its tools (the backend serves them at /mcp)
const apiUrl = process.env.VITE_API_URL || 'https://75.119.152.4.sslip.io'
const llmsTxt = `# Випускник+

> Український інтернет-магазин: іменні стрічки на випускний, медалі, значки та грамоти для шкіл і садочків. Дизайн складається онлайн, доставка Новою Поштою або Укрпоштою по всій Україні, ціни в гривнях.

## Замовлення через AI-помічника

- MCP-сервер: ${apiUrl}/mcp (Streamable HTTP, без входу й ключів)
- Інструменти: catalog, ribbon_options, validate_names, quote, find_delivery_point, create_order_draft, order_status
- Помічник складає лише чернетку. Покупець відкриває посилання, перевіряє імена й адресу та сам підтверджує й оплачує замовлення.

## Сторінки

- [Каталог](${siteUrl}/catalog): готові товари й ціни
- [Конструктор стрічок](${siteUrl}/constructor/ribbon): власний напис, імена за класами
- [Конструктор значків](${siteUrl}/constructor/badge)
- [Конструктор грамот](${siteUrl}/constructor/certificate)
- [Доставка та оплата](${siteUrl}/delivery)
- [Питання та відповіді](${siteUrl}/faq): ціни, терміни виготовлення
- [Контакти](${siteUrl}/contacts)
`

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss(), siteUrlInHtml, textFiles],
  // The server bundle (api/render.js) includes all packages, so antd and its styles share one copy
  ...(isSsrBuild && { build: { outDir: 'dist-ssr', copyPublicDir: false }, ssr: { noExternal: true } }),
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
}))
