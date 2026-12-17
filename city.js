// A single chronological dataset drives both projections.
const city = (() => {
  const data = window.portfolioData
  const range = $('#date-index'),
    explore = $('#explorer'),
    race = $('#race')
  const modes = [$('#explore-mode'), $('#run-mode')]
  const format = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
  let days = [],
    selected,
    map,
    visible = false,
    racing = false,
    loading = false,
    queued = null
  const dayAt = (i) => days[((i % days.length) + days.length) % days.length]
  function select(i, manual = false) {
    selected = dayAt(i).index
    const day = days[selected]
    range.value = selected
    const text = day.label + ' · ' + day.count + ' contribution' + (day.count === 1 ? '' : 's')
    $('#day').textContent = text
    range.setAttribute('aria-valuetext', text)
    map?.invalidate()
    if (manual) document.dispatchEvent(new Event('inspectday'))
  }
  function apply(snapshot) {
    if (racing) {
      queued = snapshot
      return
    }
    const old = days[selected]?.iso
    const max = Math.max(...snapshot.counts, 1)
    days = snapshot.counts.map((count, index) => {
      const date = new Date(Date.parse(snapshot.first) + index * 86400000)
      const intensity = Math.sqrt(count / max)
      return {
        index,
        count,
        intensity,
        height: count ? 0.65 + intensity * 6.8 : 0.14,
        iso: date.toISOString().slice(0, 10),
        label: format.format(date),
      }
    })
    range.max = days.length - 1
    $('#total').textContent = snapshot.counts.reduce((a, b) => a + b, 0) + ' contributions'
    $('#span').textContent =
      days[0].label +
      ' – ' +
      days.at(-1).label +
      ' · ' +
      days.filter((d) => d.count > 0).length +
      ' active days'
    const previous = days.findIndex((d) => d.iso === old)
    select(previous < 0 ? Math.max(0, snapshot.counts.indexOf(max)) : previous)
  }
  function switchMode(run) {
    if (run === racing) return
    racing = run
    modes.forEach((button, i) => button.setAttribute('aria-pressed', run === Boolean(i)))
    if (!run) window.dispatchEvent(new Event('park'))
    race.hidden = !run
    explore.hidden = run
    $('#legend').hidden = run
    $('#city-hint').textContent = run
      ? 'Each pair of towers represents two consecutive days. Use ← → or tap to steer.'
      : 'Drag to rotate · Tap a building to inspect a day'
    if (!run && queued) {
      apply(queued)
      queued = null
    }
    if (run) window.dispatchEvent(new Event('drive'))
    else map?.invalidate()
  }
  modes[0].onclick = () => switchMode(false)
  modes[1].onclick = () => switchMode(true)
  $('#drive').onclick = () => {
    switchMode(true)
    window.dispatchEvent(new Event('newroute'))
    $('#start').click()
  }
  range.oninput = () => {
    select(+range.value, true)
    map?.center()
  }
  apply(data)
  function load() {
    if (loading) return
    loading = true
    const script = document.createElement('script')
    script.src = 'skyline.js'
    script.onload = () => {
      map = createSkyline(city)
      map.invalidate()
    }
    script.onerror = () => {
      loading = false
      $('#city-hint').textContent = 'Map unavailable. You can still select a date and drive.'
    }
    document.head.append(script)
  }
  const preload = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        load()
        preload.disconnect()
      }
    },
    { rootMargin: '180px' },
  )
  preload.observe(explore)
  let nextUpdate = 0
  async function refresh() {
    if (!root.dataset.calendar || !visible || document.hidden || Date.now() < nextUpdate) return
    nextUpdate = Date.now() + 3600000
    try {
      const res = await fetch(root.dataset.calendar, { signal: AbortSignal.timeout(6000) })
      if (!res.ok) return
      const d = await res.json()
      if (
        d.last >= days.at(-1).iso &&
        d.counts?.length >= 360 &&
        d.counts.length <= 372 &&
        d.counts.every((n) => Number.isSafeInteger(n) && n >= 0) &&
        Date.parse(d.first) + (d.counts.length - 1) * 86400000 === Date.parse(d.last)
      )
        apply(d)
    } catch {
      /* Keep the dated snapshot offline. */
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) {
      load()
      refresh()
    }
    map?.invalidate()
  }).observe(explore)
  setInterval(refresh, 3600000)
  return {
    dayAt,
    select,
    switchMode,
    get selected() {
      return selected
    },
    get days() {
      return days
    },
    get active() {
      return visible && !racing && !document.hidden && !document.querySelector('dialog[open]')
    },
  }
})()
