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

const robots = {
  name: 'robots-txt',
  apply: (_, { isSsrBuild }) => !isSsrBuild,
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt })
  },
}

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss(), siteUrlInHtml, robots],
  // The server bundle (api/render.js) includes all packages, so antd and its styles share one copy
  ...(isSsrBuild && { build: { outDir: 'dist-ssr', copyPublicDir: false }, ssr: { noExternal: true } }),
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
}))
