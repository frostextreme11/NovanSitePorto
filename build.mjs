import { mkdir, cp, writeFile, readFile } from 'node:fs/promises'
import { snapshot } from './github-data.mjs'
const github = await snapshot()
await writeFile('github-snapshot.js', 'window.portfolioData=' + JSON.stringify(github) + ';\n')
const files = [
  'studio',
  'github-snapshot.js',
  'city.js',
  'skyline.js',
  'lab.js',
  'lab.css',
  'app.js',
  'atmosphere.js',
  'arcade.js',
  'style.css',
  'media',
  'manrope.woff2',
  'n.svg',
  'share.jpg',
  'motion',
  'moments',
  'TASTE-LICENSE',
  'MANROPE-LICENSE',
]
await mkdir('dist', { recursive: true })
for (const file of files) await cp(file, 'dist/' + file, { recursive: true })
let html = await readFile('index.html', 'utf8')
if (process.env.VERCEL || process.env.CALENDAR_ENDPOINT === '1') {
  html = html.replace('data-type="software"', 'data-type="software" data-calendar="api/calendar"')
}
let robots = 'User-agent: *\nAllow: /\n'
if (process.env.SITE_URL) {
  const base = new URL(process.env.SITE_URL)
  if (!/^https?:$/.test(base.protocol) || base.search || base.hash || base.username || base.password)
    throw Error('Set SITE_URL to the public URL without query parameters')
  if (!base.pathname.endsWith('/')) base.pathname += '/'
  const studio = (await readFile('studio/index.html', 'utf8'))
    .replace('content="train1672.webp"', 'content="' + base + 'studio/train1672.webp"')
    .replace('</head>', `<link rel="canonical" href="${base}studio/"><meta property="og:url" content="${base}studio/"></head>`)
  await writeFile('dist/studio/index.html', studio)
  html = html.replace('content="share.jpg"', 'content="' + base + 'share.jpg"').replace(
    '</head>',
    `<link rel="canonical" href="${base}">
<meta property="og:url" content="${base}">
</head>`,
  )
  robots += 'Sitemap: ' + base + 'sitemap.xml\n'
  await writeFile(
    'dist/sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${base.href.replaceAll('&', '&amp;')}</loc></url><url><loc>${base.href.replaceAll('&', '&amp;')}studio/</loc></url></urlset>`,
  )
} else {
  console.warn('Preview build. Set SITE_URL to include the canonical URL and sitemap.')
  const { rm } = await import('node:fs/promises')
  await rm('dist/sitemap.xml', { force: true })
}
await writeFile('dist/index.html', html)
await writeFile('dist/robots.txt', robots)
