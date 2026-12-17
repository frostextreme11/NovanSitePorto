// Orthographic city, drawn back to front. The hit test uses the same projected faces.
function createSkyline(model) {
  const canvas = $('#skyline'),
    ctx = canvas.getContext('2d')
  const wrap = $('#explorer'),
    spin = $('#spin')
  const { sin, cos, PI } = Math
  let width,
    height,
    angle = -0.54,
    pitch = 0.58,
    zoom = 1,
    rotating = true,
    frame,
    last = 0,
    dirty = true
  let hits = [],
    target = null,
    pinch = 0,
    dragged = false,
    down,
    hover = -1
  const pointers = new Map()
  const columns = 20
  const coord = (n) => n + Math.floor(n / 5) * 0.45
  function site(day) {
    const row = Math.floor(day.index / columns)
    return [coord(day.index % columns) - 10.175, coord(row) - 9.65]
  }
  function polygon(color, points, stroke) {
    ctx.beginPath()
    points.forEach((p) => ctx.lineTo(...p))
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
    if (root.classList.contains('wire')) stroke = '#ff6846'
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = 0.8
      ctx.stroke()
    }
  }
  function resize() {
    if (!canvas.clientWidth || !canvas.clientHeight) return
    width = canvas.clientWidth
    height = canvas.clientHeight
    const dpr = Math.min(1.65, devicePixelRatio, 1700 / width)
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    invalidate()
  }
  function paint(t) {
    if (!width || !height) return
    const light = root.dataset.theme === 'light'
    const accent = light ? '#ce2414' : '#ff4734'
    const palette = light
      ? ['#f9f3ea', '#cec1b0', '#9c8b7e', '#ffe8d4']
      : ['#3b3a40', '#26272e', '#15161c', '#656069']
    const s = sin(angle),
      c = cos(angle),
      tilt = sin(pitch),
      rise = cos(pitch)
    const u = Math.min(width / 32, (height - 122) / (31 * tilt + 8 * rise)) * zoom
    const [tx, tz] = target ? site(model.dayAt(target.index)) : [0, 0]
    const follow = target ? clamp((zoom - 1) / 0.9, 0, 1) : 0
    const cx = width / 2 - (tx * c - tz * s) * u * follow
    const cy =
      height * 0.51 +
      u * rise * (2.3 + follow * (target?.height || 0) * 0.45) -
      (tx * s + tz * c) * u * tilt * follow
    const project = (x, z, y = 0) => [cx + u * (x * c - z * s), cy + u * ((x * s + z * c) * tilt - y * rise)]
    const bg = ctx.createRadialGradient(
      width * 0.55,
      height * 0.48,
      0,
      width * 0.55,
      height * 0.5,
      Math.max(width, height) * 0.67,
    )
    bg.addColorStop(0, light ? '#e7c4af' : '#4a1c1c')
    bg.addColorStop(1, light ? '#f2ede6' : '#090a0d')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, width, height)
    ctx.beginPath()
    for (let i = -62; i <= 62; i += 2) {
      ctx.moveTo(...project(i, -62))
      ctx.lineTo(...project(i, 62))
      ctx.moveTo(...project(-62, i))
      ctx.lineTo(...project(62, i))
    }
    ctx.strokeStyle = light ? '#41372e22' : '#ffac8a16'
    ctx.lineWidth = 0.65
    ctx.stroke()
    const base = [
      [-11, -10.55],
      [11, -10.55],
      [11, 10.55],
      [-11, 10.55],
    ]
    for (const y of [-0.65, -0.4, -0.32, 0]) {
      polygon(
        y === -0.4 ? accent : y === 0 ? (light ? '#ad9988' : '#16141a') : palette[2],
        base.map(([x, z]) => project(x, z, y)),
        y === 0 ? accent : null,
      )
    }
    // Avenues after every five lots.
    for (let j = 1; j < 4; j++) {
      const x = coord(j * 5) - 10.9,
        z = coord(j * 5) - 10.375
      const a = project(x, -10.52),
        b = project(x, 10.52),
        d = project(-11, z),
        e = project(11, z)
      ctx.beginPath()
      ctx.moveTo(...a)
      ctx.lineTo(...b)
      ctx.moveTo(...d)
      ctx.lineTo(...e)
      ctx.strokeStyle = light ? '#e8c2ab' : '#91372a'
      ctx.lineWidth = u * 0.054
      ctx.stroke()
      for (let k = 0; k < 6; k++) {
        const step = ((t * 0.002 + j * 6 + k * 3.7) % 21) - 10.5
        const p = k % 2 ? project(x, step) : project(-step, z)
        ctx.fillStyle = light ? '#b60b00' : '#ffe1ba'
        ctx.fillRect(p[0], p[1], Math.max(1, u * 0.1), Math.max(1, u * 0.08))
      }
    }
    const selected = hover >= 0 ? hover : model.selected
    const buildings = model.days
      .map((day) => {
        const [x, z] = site(day)
        return { day, x, z, depth: x * s + z * c }
      })
      .sort((a, b) => a.depth - b.depth)
    let marker
    hits = []
    for (const { day, x, z } of buildings) {
      const { index, count, height: h, intensity: f } = day
      const [px, py] = project(x, z)
      if (px < -u || px > width + u || py < -u || py - h * rise * u > height + u) continue
      const hpx = h * rise * u
      const active = index === selected
      const r = count ? 0.402 : 0.435
      const a = s >= 0 ? r : -r,
        b = c >= 0 ? r : -r
      const foot = [
        project(x - a, z + b),
        project(x + a, z + b),
        project(x + a, z - b),
        project(x - a, z - b),
      ]
      const roof = foot.map(([p, q]) => [p, q - hpx])
      if (active) {
        marker = project(x, z, h)
      }
      for (let k = 0; k < 2; k++) {
        const side = [foot[k], foot[k + 1], roof[k + 1], roof[k]]
        const col = count
          ? k === 0
            ? light
              ? '#a55344'
              : '#65231e'
            : light
              ? '#6a3935'
              : '#32191b'
          : palette[k + 1]
        polygon(active ? (k ? '#ce261c' : '#ff5230') : col, side)
        if (count) {
          const [x1, y1] = roof[k],
            [x2, y2] = roof[k + 1]
          ctx.strokeStyle = active ? '#ffebbf' : k ? (light ? '#ffb37a' : '#ed4223') : '#ff8750'
          ctx.lineWidth = Math.max(0.7, u * 0.044)
          ctx.beginPath()
          const steps = Math.min(20, Math.ceil(hpx / Math.max(3, u * 0.19)))
          for (let l = 1; l < steps; l++) {
            if ((index + l * 7 + k) % 9 === 0) continue
            const dy = (hpx * l) / steps
            ctx.moveTo(x1 + (x2 - x1) * 0.12, y1 + (y2 - y1) * 0.12 + dy)
            ctx.lineTo(x1 + (x2 - x1) * 0.88, y1 + (y2 - y1) * 0.88 + dy)
          }
          ctx.stroke()
        }
      }
      const top = count ? 'hsl(' + (9 + f * 12) + ' 96% ' + (48 + f * 23) + '%)' : palette[0]
      polygon(active ? '#fff3cd' : top, roof, active ? '#fff' : count ? '#ff9e68' : palette[3])
      if (f > 0.55) {
        const [mx, my] = project(x, z, h)
        ctx.fillStyle = palette[2]
        ctx.fillRect(mx - 1, my - u * 0.7, 2, u * 0.7)
        ctx.fillStyle = accent
        ctx.fillRect(mx - 1.5, my - u * 0.7 - 2, 3, 3)
      }
      hits.push({ index, poly: [foot[0], foot[1], foot[2], roof[2], roof[3], roof[0]] })
    }
    if (marker) {
      const [x, y] = marker
      ctx.beginPath()
      ctx.moveTo(x, y - 6)
      ctx.lineTo(x, y - 32)
      ctx.strokeStyle = light ? '#92180c' : '#fff9e0'
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.fillStyle = accent
      ctx.beginPath()
      ctx.arc(x, y - 33, 5, 0, PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#fff3cd'
      ctx.stroke()
    }
  }
  function hit(x, y) {
    for (let k = hits.length - 1; k >= 0; k--) {
      const { poly, index } = hits[k]
      let inside = false
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [a, b] = poly[i],
          [c, d] = poly[j]
        if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside
      }
      if (inside) return index
    }
    return -1
  }
  function tick(t) {
    frame = 0
    if (!model.active) return
    const live = rotating && moving && !pointers.size && hover === -1
    if (dirty || (live && t - last >= 40)) {
      if (live) angle += Math.min(t - last, 75) * 0.000095
      last = t
      paint(t)
      dirty = false
    }
    if (live) frame = requestAnimationFrame(tick)
  }
  function invalidate() {
    dirty = true
    const symbol = rotating && moving ? 'pause' : 'play'
    if (spin.dataset.icon !== symbol) {
      spin.dataset.icon = symbol
      spin.innerHTML = icon(symbol)
    }
    spin.title = spin.ariaLabel = rotating && moving ? 'Pause rotation' : 'Rotate city'
    if (!frame && model.active) frame = requestAnimationFrame(tick)
  }
  function center() {
    target = model.dayAt(model.selected)
    hover = -1
    invalidate()
  }
  function zoomBy(amount) {
    zoom = clamp(zoom * amount, 0.72, 3.25)
    center()
  }
  $('#closer').onclick = () => zoomBy(1.28)
  $('#farther').onclick = () => zoomBy(1 / 1.28)
  $('#restore').onclick = () => {
    angle = -0.54
    pitch = 0.58
    zoom = 1
    target = null
    invalidate()
  }
  spin.onclick = () => {
    if (!moving) {
      $('#motion').click()
      rotating = true
    } else rotating = !rotating
    invalidate()
  }
  function location(e) {
    const rect = canvas.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }
  function gap() {
    const [a, b] = pointers.values()
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    down = location(e)
    pointers.set(e.pointerId, down)
    dragged = pointers.size > 1
    if (dragged) pinch = gap()
  }
  function clearHover() {
    if (hover < 0) return
    hover = -1
    $('#day').textContent = $('#date-index').getAttribute('aria-valuetext')
    invalidate()
  }
  canvas.onpointermove = (e) => {
    const p = location(e),
      prev = pointers.get(e.pointerId)
    if (prev) {
      pointers.set(e.pointerId, p)
      if (pointers.size > 1) {
        const next = gap()
        if (pinch > 1 && next > 1) zoomBy(next / pinch)
        pinch = next
        return
      }
      if (!dragged && Math.hypot(p.x - down.x, p.y - down.y) < 4) return
      dragged = true
      rotating = false
      angle += (p.x - prev.x) * 0.009
      pitch = clamp(pitch + (p.y - prev.y) * 0.005, 0.28, 1.33)
      clearHover()
      invalidate()
    } else if (e.pointerType === 'mouse') {
      const idx = hit(p.x, p.y)
      if (idx === hover) return
      if (idx < 0) return clearHover()
      hover = idx
      const day = model.dayAt(idx)
      $('#day').textContent = day.label + ' · ' + day.count + ' contribution' + (day.count === 1 ? '' : 's')
      invalidate()
    }
  }
  canvas.onpointerleave = clearHover
  canvas.onlostpointercapture = (e) => {
    pointers.delete(e.pointerId)
    if (!pointers.size) invalidate()
  }
  canvas.onpointerup = (e) => {
    const p = location(e)
    if (!dragged) {
      const idx = hit(p.x, p.y)
      if (idx >= 0) {
        model.select(idx, true)
        center()
        tone(300 + model.dayAt(idx).count * 24, 0.22)
      }
    }
    pointers.delete(e.pointerId)
    invalidate()
  }
  canvas.onkeydown = (e) => {
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: columns, ArrowUp: -columns }[e.key]
    if (delta) {
      e.preventDefault()
      model.select(model.selected + delta, true)
      center()
    }
    if (['+', '=', '-'].includes(e.key)) {
      e.preventDefault()
      zoomBy(e.key === '-' ? 1 / 1.28 : 1.28)
    }
  }
  new ResizeObserver(resize).observe(canvas)
  new MutationObserver(invalidate).observe(root, {
    attributes: true,
    attributeFilter: ['data-theme', 'data-motion', 'class'],
  })
  for (const dialog of all('dialog')) dialog.addEventListener('close', invalidate)
  document.addEventListener('visibilitychange', invalidate)
  resize()
  return { invalidate, center }
}
