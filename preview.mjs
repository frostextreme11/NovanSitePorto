process.env.CALENDAR_ENDPOINT = '1'
await import('./build.mjs')
import { calendar } from './api/calendar.mjs'
import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { readFile, realpath } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'

const base = (await realpath('dist')) + sep
const types = {
  '.vtt': 'text/vtt; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
}

createServer(async (request, response) => {
  try {
    const route = new URL(request.url, 'http://localhost').pathname
    if (route === '/api/calendar') {
      const data = await calendar()
      response.writeHead(200, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify(data))
      return
    }
    if (route === '/studio') {
      response.writeHead(308, {Location:'/studio/'})
      return response.end()
    }
    const file = await realpath(resolve(base, '.' + route + (route.endsWith('/') ? 'index.html' : '')))
    if (!file.startsWith(base)) throw Error()
    if (extname(file) === '.mp4') {
      const { size } = await stat(file)
      const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range || '')
      const start = range ? Number(range[1]) : 0
      const end = Math.min(size - 1, Number(range?.[2] || size - 1))
      if (start > end) {
        response.writeHead(416, {'Content-Range':'bytes */' + size})
        return response.end()
      }
      if (range) response.setHeader('Content-Range', `bytes ${start}-${end}/${size}`)
      response.writeHead(range ? 206 : 200, {'Content-Type':'video/mp4', 'Accept-Ranges':'bytes','Content-Length':end-start+1})
      if (request.method === 'HEAD') return response.end()
      return createReadStream(file, {start,end}).on('error', () => response.destroy()).pipe(response)
    }
    const data = await readFile(file)
    response.writeHead(200, {
      'Content-Type': types[extname(file)] || 'text/plain',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    response.end(data)
  } catch {
    response.writeHead(404)
    response.end('Not found')
  }
}).listen(Number(process.env.PORT || 4173), '127.0.0.1', function () {
  console.log('Preview at http://127.0.0.1:' + this.address().port)
})
