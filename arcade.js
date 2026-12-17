// Night Run. A perspective camera projects the road, car, buildings and pickups.
// Geometry is deliberately low-poly to keep the scene inexpensive on mobile.
;(() => {
  const road = $('#road'),
    g = road.getContext('2d'),
    machine = $('#race')
  let routeStart = city.selected
  const overlay = $('.game-info'),
    start = $('#start'),
    freeze = $('#freeze'),
    controls = $('.steer')
  let w, h, horizon, focus, camera, playerZ, center, sky
  let active = false,
    state = 'idle',
    raf,
    last = 0,
    distance = 0,
    bonus = 0,
    score = 0,
    best = +read('nightRun.best') || 0
  let x = 0,
    lane = 0,
    events = [],
    flash = 0
  $('#best').textContent = String(best).padStart(4, '0')
  const random = (i) => Math.abs(Math.sin(127.1 * i + 53) * 43758.54) % 1
  function backdrop() {
    sky = document.createElement('canvas')
    sky.width = w
    sky.height = Math.ceil(horizon + 1)
    const c = sky.getContext('2d')
    const grad = c.createLinearGradient(0, 0, 0, horizon)
    grad.addColorStop(0, '#140f19')
    grad.addColorStop(0.54, '#641e2b')
    grad.addColorStop(1, '#ff5731')
    c.fillStyle = grad
    c.fillRect(0, 0, w, horizon)
    c.fillStyle = '#ffc6a1'
    for (let i = 0; i < 170; i++) c.fillRect(random(i) * w, random(i + 180) * horizon, 1.2, 1.2)
    const r = horizon * 0.43
    c.save()
    c.beginPath()
    c.arc(w / 2, horizon * 0.67, r, 0, Math.PI * 2)
    c.clip()
    c.fillStyle = '#ffb071'
    for (let i = 0; i < 15; i++)
      c.fillRect(w / 2 - r, horizon * 0.24 + (r * 2 * i) / 15, 2 * r, r * (0.14 - i * 0.006))
    c.restore()
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 85; i++) {
        const k = i + 100 * row
        const b = random(k) * horizon * (row ? 0.3 : 0.46)
        c.fillStyle = row ? '#3b1c29' : '#813037'
        c.fillRect((w * i) / 85, horizon - b, w / 70, b + 2)
        if (k % 3 === 0) c.fillRect((w * i) / 85 + 4, horizon - b - 10, 1, 11)
      }
    }
  }
  function resize() {
    if (machine.hidden || !road.clientWidth || !road.clientHeight) return
    const dpr = Math.min(devicePixelRatio, 1.5, 1550 / road.clientWidth)
    const old = playerZ
    w = road.width = Math.round(road.clientWidth * dpr)
    h = road.height = Math.round(road.clientHeight * dpr)
    center = w / 2
    horizon = h * 0.4
    focus = Math.min(w * 0.86, h * 1.54)
    camera = Math.max(2.48, (h * 3.21) / w)
    playerZ = (focus * camera) / (h * 0.455)
    if (old) events.forEach((e) => (e.z += playerZ - old))
    backdrop()
    draw()
  }
  function pt(a, y, z) {
    const scale = focus / z
    return [center + a * scale, horizon + (camera - y) * scale]
  }
  function face(color, ...vertices) {
    g.fillStyle = color
    g.beginPath()
    for (const v of vertices) g.lineTo(...pt(...v))
    g.closePath()
    g.fill()
  }
  function rect(color, a, y, z, sx, sy) {
    const [u, v] = pt(a, y, z)
    g.fillStyle = color
    g.fillRect(u, v, (sx * focus) / z, (-sy * focus) / z)
  }
  function strip(color, a, b, z, end, y = 0) {
    face(color, [a, y, z], [b, y, z], [b, y, end], [a, y, end])
  }
  function tower(sign, day, z) {
    const n = day.index
    const a = sign * (4.4 + random(n) * 2.9),
      top = 1.6 + day.height * 1.65
    const end = z + 4.2
    // Front and side have different exposures to the sun.
    face('#241923', [a, 0, z], [a, top, z], [a, top, end], [a, 0, end])
    rect('#100f19', a, 0, z, sign * 5.5, top)
    rect('#ff3d27', a, top, z, sign * 0.1, 0.15)
    for (let i = 1; i < top; i += 0.8) {
      if ((n + i * 5) % 3 < 1) continue
      const col =
        day.count === 0
          ? '#534454'
          : Math.floor(n * i) % 7 === 0
            ? '#ffb689'
            : day.intensity > 0.48
              ? '#ff6346'
              : '#9a3a33'
      rect(col, a + 0.14 * sign, i, z, sign * 2.7, 0.12)
      if (z > 4)
        face(col, [a, i, z + 0.4], [a, i + 0.12, z + 0.4], [a, i + 0.12, end - 0.3], [a, i, end - 0.3])
    }
    if (day.count > 0) {
      rect('#ff452f', a, 1.4, z, 0.7 * sign, Math.min(4, top - 1))
      for (let i = 0; i < 5; i++) rect('#1d1118', a + 0.1 * sign, 1.56 + i * 0.45, z, 0.4 * sign, 0.12)
    }
  }
  function streets() {
    g.drawImage(sky, 0, 0)
    const asphalt = g.createLinearGradient(0, horizon, 0, h)
    asphalt.addColorStop(0, '#7b352d')
    asphalt.addColorStop(0.2, '#2f2028')
    asphalt.addColorStop(1, '#10111c')
    g.fillStyle = asphalt
    g.fillRect(0, horizon, w, h)
    const near = (focus * camera) / (h - horizon)
    for (let i = 18; i >= 0; i--) {
      const z = 1 + i * 5 - (distance % 5)
      if (z < 1) continue
      const n = Math.floor(distance / 5) + i
      tower(-1, city.dayAt(routeStart + 2 * (n - 1)), z)
      tower(1, city.dayAt(routeStart + 2 * (n - 1) + 1), z)
    }
    for (const sign of [-1, 1]) {
      const a = sign * 3.25
      strip('#b53729', a, a + sign * 0.14, near, 150)
      face('#130f17', [a, 0, 2], [a, 0.47, 2], [a, 0.47, 160], [a, 0, 160])
      strip('#ff6d43', a, a + 0.09 * sign, 2, 148, 0.47)
      strip('#ff4224', a, a + 0.08 * sign, 2, 148, 0.16)
      for (let i = 16; i >= 0; i--) {
        const z = 1 + 6 * i - (distance % 6)
        if (z < 1) continue
        strip('#ffe4ce', sign - 0.027, sign + 0.027, z, z + 2.5)
        rect('#fff4dd', a, 0.23, z, sign * 0.08, 0.18)
        if ((Math.floor(distance / 6) + i) % 3 === 0) {
          rect('#100e12', a * 1.07, 0, z, sign * 0.075, 4.6)
          rect('#ffcdab', a * 1.07, 4.53, z, -sign * 0.96, 0.08)
        }
      }
    }
  }
  function obstacle({ a, z, block }) {
    if (z < 2) return
    if (block) {
      rect('#0b0b11', a - 0.86, 0, z, 1.72, 1.23)
      rect('#e6e4d8', a - 0.86, 0.17, z, 1.72, 0.8)
      for (let i = 0; i < 4; i++) {
        const left = a - 0.86 + i * 0.43
        face(
          '#121118',
          [left, 0.17, z],
          [left + 0.22, 0.17, z],
          [left + 0.43, 0.97, z],
          [left + 0.21, 0.97, z],
        )
      }
      rect('#ff6637', a - 0.86, 1.05, z, 1.72, 0.11)
      strip('#606372', a - 0.86, a + 0.86, z, z + 0.47, 1.23)
    } else {
      const y = 1 + 0.08 * Math.sin(distance * 0.16 + z * 0.5)
      const color = ['#ff3521', '#ff977e', '#ffdfc9', '#f42408']
      const angle = distance * 0.125 + z * 0.03
      const side = (i) => [
        a + Math.cos(angle + (i * Math.PI) / 2) * 0.43,
        y,
        z + Math.sin(angle + (i * Math.PI) / 2) * 0.43,
      ]
      g.shadowColor = '#ff2414'
      g.shadowBlur = Math.min(22, 180 / z)
      for (let i = 0; i < 4; i++)
        if (side(i)[2] + side(i + 1)[2] <= 2 * z) {
          face(color[i], side(i), side(i + 1), [a, y + 0.62, z])
          face('#db160b', side(i), side(i + 1), [a, y - 0.62, z])
        }
      g.shadowBlur = 0
    }
  }
  function car() {
    const a = x,
      z = playerZ
    strip('#0009', a - 0.84, a + 0.84, z - 0.24, z + 2)
    const panel = (color, r1, y1, d1, r2, y2, d2) =>
      face(color, [a - r1, y1, z + d1], [a + r1, y1, z + d1], [a + r2, y2, z + d2], [a - r2, y2, z + d2])
    for (const s of [-1, 1]) rect('#07060c', a + s * 0.49, 0, z, s * 0.22, 0.31)
    panel('#e9dacf', 0.74, 0.54, 0, 0.47, 0.88, 1.22)
    panel('#151221', 0.58, 0.59, 0.15, 0.42, 0.84, 1.1)
    panel('#fff7ed', 0.74, 0.54, 0, 0.8, 0.44, -0.14)
    panel('#070710', 0.8, 0.44, -0.14, 0.69, 0.08, -0.14)
    rect('#c3362b', a - 0.68, 0.08, z - 0.16, 1.36, 0.07)
    g.shadowColor = '#ff391d'
    g.shadowBlur = 13
    for (const s of [-1, 1]) {
      rect('#ff3019', a + 0.14 * s, 0.26, z - 0.18, s * 0.54, 0.14)
      rect('#ffbea5', a + 0.17 * s, 0.32, z - 0.18, s * 0.44, 0.037)
      strip('#fe201337', a + 0.14 * s, a + 0.64 * s, z - 1.9, z - 0.22)
    }
    g.shadowBlur = 0
  }
  function draw() {
    if (!sky) return
    center = w * 0.5 - x * 7
    streets()
    for (let i = events.length - 1; i >= 0; i--) obstacle(events[i])
    car()
    if (flash > 0) {
      g.fillStyle = 'rgba(255,90,40,' + flash + ')'
      g.fillRect(0, 0, w, h)
    }
  }
  function generate(z) {
    const lane = Math.floor(Math.random() * 3)
    const block = (lane + 1 + Math.floor(Math.random() * 2)) % 3
    events.push({ a: 2 * (lane - 1), block: false, z }, { a: 2 * (block - 1), block: true, z })
  }
  function update(dt) {
    const advance = dt * Math.min(34, 15 + distance / 75)
    distance += advance
    x += (lane * 2 - x) * (1 - Math.exp(-dt * 18))
    flash = Math.max(0, flash - dt * 1.6)
    for (const e of events) {
      e.z -= advance
      if (e.z <= playerZ + 1 && !e.passed) {
        e.passed = true
        if (Math.abs(x - e.a) < 1.02) {
          if (e.block) {
            tone(66, 0.38, 0.13, 'sawtooth')
            state = 'ended'
            flash = 0.28
            break
          }
          bonus += 100
          flash = 0.18
          tone(660, 0.18, 0.08)
          tone(880, 0.19, 0.08, 'sine', 0.09)
        }
      }
    }
    events = events.filter((e) => !e.passed)
    const tail = events.at(-1)?.z || playerZ + 28
    if (tail < 100) generate(tail + 23)
    score = Math.floor(distance) + bonus
    const day = city.dayAt(routeStart + 2 * Math.floor(distance / 5))
    if ($('#route').textContent !== day.label) $('#route').textContent = day.label
    $('#score').textContent = String(score).padStart(4, '0')
    if (state === 'ended') {
      document.dispatchEvent(new CustomEvent('runfinish', { detail: { score, crystals: bonus / 100 } }))
      best = Math.max(score, best)
      save('nightRun.best', best)
      $('#best').textContent = String(best).padStart(4, '0')
      status()
    }
  }
  function loop(now) {
    if (!active || document.hidden || machine.hidden || !sky) return
    const elapsed = Math.min(0.05, (now - last) / 1000)
    if (state === 'running') {
      update(elapsed)
      last = now
      draw()
    } else if (state === 'idle' && moving && elapsed >= 0.04) {
      distance += elapsed * 4.8
      last = now
      draw()
    }
    if (state === 'running' || (state === 'idle' && moving)) raf = requestAnimationFrame(loop)
  }
  function schedule() {
    cancelAnimationFrame(raf)
    last = performance.now()
    if (active && !document.hidden && !machine.hidden) raf = requestAnimationFrame(loop)
  }
  function status() {
    const playing = state === 'running'
    overlay.hidden = playing
    freeze.hidden = controls.hidden = !playing
    if (playing) freeze.focus({ preventScroll: true })
    else {
      $('.game-title').textContent = state === 'ended' ? 'Run over' : 'Paused'
      $('#instructions').textContent =
        state === 'ended'
          ? 'Score ' + score + ' · ' + bonus / 100 + ' crystals'
          : 'Collect red crystals. Dodge the barriers.'
      start.innerHTML = icon('play') + (state === 'ended' ? 'Play again' : 'Resume')
      if (active && !document.hidden) start.focus({ preventScroll: true })
    }
  }
  start.onclick = () => {
    if (state !== 'paused') {
      routeStart = city.selected
      x = lane = distance = score = bonus = flash = 0
      events = []
      generate(playerZ + 32)
    }
    machine.scrollIntoView({ block: 'center', behavior: 'instant' })
    state = 'running'
    tone(220, 0.3)
    status()
    schedule()
  }
  function pause() {
    if (state !== 'running') return
    state = 'paused'
    status()
  }
  freeze.onclick = pause
  addEventListener('park', () => {
    active = false
    pause()
    cancelAnimationFrame(raf)
  })
  addEventListener('newroute', () => {
    state = 'idle'
  })
  addEventListener('drive', () => {
    if (routeStart !== city.selected) {
      state = 'idle'
      distance = score = bonus = x = lane = flash = 0
      events = []
      $('#score').textContent = '0000'
      $('.game-title').textContent = 'Night Run'
      $('#instructions').textContent = 'Collect red crystals. Dodge the barriers.'
      start.innerHTML = icon('play') + ' Start game'
    }
    if (state !== 'paused') routeStart = city.selected
    $('#route').textContent = city.dayAt(routeStart + 2 * Math.floor(distance / 5)).label
    resize()
    schedule()
  })
  const steer = (delta) => (lane = clamp(lane + delta, -1, 1))
  all('button', controls).forEach((b, i) => (b.onclick = () => steer(i ? 1 : -1)))
  document.addEventListener('keydown', (e) => {
    if (state !== 'running' || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === 'Escape' || e.key.toLowerCase() === 'p') pause()
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      if (!e.repeat) steer(e.key === 'ArrowLeft' ? -1 : 1)
    }
  })
  new ResizeObserver(resize).observe(road)
  new IntersectionObserver(
    ([e]) => {
      active = !machine.hidden && e.intersectionRatio > 0.42
      if (!active) pause()
      schedule()
    },
    { threshold: [0, 0.42, 0.5] },
  ).observe(machine)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
    schedule()
  })
  addEventListener('blur', pause)
  addEventListener('motionchange', schedule)
  $('header').addEventListener('click', pause)
})()
