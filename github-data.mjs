// Keep the public calendar and recent events available to entirely static builds.
import { readFile, writeFile } from 'node:fs/promises'
const username = 'frostextreme11'
const source = 'https://github.com/users/' + username + '/contributions'
const options = () => ({
  headers: { 'User-Agent': 'NovanAditya-Portfolio', 'Accept-Language': 'en' },
  signal: AbortSignal.timeout(7000),
})
export function parseCalendar(html) {
  const counts = new Map()
  for (const [, id, n] of html.matchAll(
    /<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions? on /gi,
  )) {
    counts.set(id, n === 'No' ? 0 : Number(n.replaceAll(',', '')))
  }
  const days = []
  for (const [tag] of html.matchAll(/<td\b[^>]*\bdata-date="[^"]+"[^>]*>/gi)) {
    const date = tag.match(/data-date="([\d-]+)"/)?.[1]
    const id = tag.match(/\sid="([^"]+)"/)?.[1]
    if (date && counts.has(id)) days.push([date, counts.get(id)])
  }
  days.sort(([a], [b]) => a.localeCompare(b))
  if (
    days.length < 360 ||
    days.length > 372 ||
    !days.every(
      ([date, n], i) => Number.isSafeInteger(n) && Date.parse(date) === Date.parse(days[0][0]) + i * 86400000,
    )
  )
    throw Error('Invalid GitHub calendar')
  return { first: days[0][0], last: days.at(-1)[0], counts: days.map((day) => day[1]) }
}
export async function requestCalendar() {
  const r = await fetch(source, options())
  if (!r.ok) throw Error('Calendar HTTP ' + r.status)
  return parseCalendar(await r.text())
}
export async function snapshot(force = false) {
  let data = {}
  try {
    data = JSON.parse(await readFile('github-snapshot.json', 'utf8'))
  } catch {}
  if (!force && data.last >= new Date().toISOString().slice(0, 10)) return data
  const [calendar, feed] = await Promise.allSettled([
    requestCalendar(),
    Promise.all(
      ['digitalsquad', 'novanextagency', 'qafa'].map(async (repo) => {
        const r = await fetch(
          'https://api.github.com/repos/' + username + '/' + repo + '/commits?per_page=2',
          options(),
        )
        if (!r.ok) throw Error('Commits HTTP ' + r.status)
        return (await r.json()).map((e) => ({
          repo,
          sha: e.sha,
          at: e.commit.committer.date,
          title: e.commit.message.split('\n')[0].slice(0, 115),
        }))
      }),
    ),
  ])
  if (calendar.status === 'fulfilled') Object.assign(data, calendar.value)
  else console.warn('Keeping cached calendar.', calendar.reason.message)
  if (feed.status === 'fulfilled' && feed.value.length)
    data.pushes = feed.value.flat().sort((a, b) => b.at.localeCompare(a.at))
  if (!data.counts) throw Error('No cached calendar')
  await writeFile('github-snapshot.json', JSON.stringify(data) + '\n')
  return data
}
