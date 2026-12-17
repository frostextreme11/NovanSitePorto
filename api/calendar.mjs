import { requestCalendar } from '../github-data.mjs'
let expires = 0,
  task
export function calendar() {
  if (!task || Date.now() > expires) {
    expires = Date.now() + 3600000
    task = requestCalendar().catch((error) => {
      expires = Date.now() + 60000
      throw error
    })
  }
  return task
}
export default async function handler(req, res) {
  try {
    const data = await calendar()
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400')
    res.status(200).json(data)
  } catch {
    res.status(503).json({ error: 'Calendar unavailable' })
  }
}
