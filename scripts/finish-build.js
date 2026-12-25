import { copyFile, rm } from 'node:fs/promises'
import process from 'node:process'

// app.html is the empty page: the template for api/render.js and the page for
// addresses that are not rendered on the server
await copyFile('dist/index.html', 'dist-ssr/app.html')
await copyFile('dist/index.html', 'dist/app.html')

// Vercel serves files before rewrites, so index.html would replace the rendered home page
if (process.env.VERCEL) await rm('dist/index.html')
