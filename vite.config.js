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

export default defineConfig({
  plugins: [react(), tailwindcss(), siteUrlInHtml],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
