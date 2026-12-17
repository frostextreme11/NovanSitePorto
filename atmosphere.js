// Artwork and effects share a camera, so the drawn details track the object-fit crop.
function createAtmosphere(canvas) {
  const ctx = canvas.getContext('2d')
  const { sin, cos, PI, random } = Math
  const tau = PI * 2
  const particles = Array.from({ length: 150 }, (_, i) => ({
    x: random(),
    y: random(),
    phase: random() * tau,
    depth: i % 11 === 0 ? 0.92 + random() * 0.08 : 0.16 + random() * 0.62,
    vx: 0,
    vy: 0,
  }))
  const ripples = [],
    sparks = [],
    trail = []
  let w = 0,
    h = 0,
    time = 0,
    scale = 1,
    left = 0,
    top = 0,
    chapter = -1,
    lastTouch = -1
  let pointerX = -1000,
    pointerY = -1000,
    originX,
    originY
  const ear = { x: 0, y: 0, r: 0 }
  function resize(width, height, ratio) {
    w = width
    h = height
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    trail.length = 0
  }
  function place(image) {
    const pos = getComputedStyle(image)
      .objectPosition.split(' ')
      .map((s) => parseFloat(s) / 100)
    scale = Math.max(w / 820, h / 461)
    left = (w - 820 * scale) * pos[0]
    top = (h - 461 * scale) * pos[1]
    ear.x = left + 623 * scale
    ear.y = top + 152 * scale
    ear.r = scale * 24
    return ear
  }
  function clear() {
    ctx.clearRect(0, 0, w, h)
    ripples.length = sparks.length = trail.length = 0
    originX = originY = undefined
    pointerX = pointerY = -1000
  }
  function point(x, y, burst = false) {
    pointerX = x
    pointerY = y
    lastTouch = time
    if (!burst && originX !== undefined && Math.hypot(x - originX, y - originY) < 3) return
    if (burst) {
      trail.length = 0
      if (ripples.length >= 4) ripples.shift()
      ripples.push({ x, y, born: time })
    }
    originX = x
    originY = y
    trail.push({ x, y, born: time })
    if (trail.length > 32) trail.shift()
    const count = burst ? 26 : 2
    for (let i = 0; i < count; i++) {
      const a = random() * tau,
        speed = burst ? 90 + random() * 340 : 20 + random() * 70
      sparks.push({ x, y, vx: cos(a) * speed, vy: sin(a) * speed, life: burst ? 0.72 : 0.34, born: time })
    }
    if (sparks.length > 100) sparks.splice(0, sparks.length - 100)
  }
  function ink() {
    for (let i = ripples.length - 1; i >= 0; i--) {
      const p = ripples[i],
        age = (time - p.born) / 0.7
      if (age >= 1) {
        ripples.splice(i, 1)
        continue
      }
      ctx.globalAlpha = 0.9 * (1 - age)
      ctx.lineWidth = 4 * (1 - age)
      ctx.strokeStyle = '#ff3419'
      ctx.beginPath()
      ctx.arc(p.x, p.y, 10 + 110 * (1 - (1 - age) ** 3), 0, tau)
      ctx.stroke()
    }
    while (trail.length && time - trail[0].born > 0.26) trail.shift()
    ctx.strokeStyle = '#ff4224'
    ctx.lineCap = 'round'
    for (let i = 1; i < trail.length; i++) {
      const p = trail[i],
        prev = trail[i - 1]
      if (p.born - prev.born > 0.12 || Math.hypot(p.x - prev.x, p.y - prev.y) > 125) continue
      ctx.globalAlpha = 0.8 * (1 - (time - p.born) / 0.26)
      ctx.lineWidth = (3 * i) / trail.length
      ctx.beginPath()
      ctx.moveTo(prev.x, prev.y)
      ctx.lineTo(p.x, p.y)
      ctx.stroke()
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i],
        t = time - p.born
      if (t >= p.life) {
        sparks.splice(i, 1)
        continue
      }
      const x = p.x + p.vx * t,
        y = p.y + p.vy * t + 160 * t * t
      ctx.globalAlpha = 1 - t / p.life
      ctx.strokeStyle = i % 4 ? '#ff3621' : '#ffbc86'
      ctx.lineWidth = 2.4 * ctx.globalAlpha
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x - p.vx * 0.032, y - p.vy * 0.032)
      ctx.stroke()
    }
  }
  function headphones(sound) {
    const { x, y, r } = ear
    const phase = (time / (sound ? 0.46 : 2.2)) % 1
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2)
    glow.addColorStop(0, '#ff7744')
    glow.addColorStop(1, '#ff210000')
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = (1 - phase) ** 3 * (sound ? 0.77 : 0.46)
    ctx.fillStyle = glow
    ctx.fillRect(x - 2 * r, y - 2 * r, 4 * r, 4 * r)
    ctx.strokeStyle = '#ff5c35'
    ctx.lineWidth = Math.max(1, scale)
    for (let i = 0; i < 2; i++) {
      const pulse = (phase + i * 0.5) % 1
      ctx.globalAlpha = (1 - pulse) ** 2 * 0.85
      ctx.beginPath()
      ctx.arc(x, y, r * (0.94 + (sound ? 2.05 : 1.05) * pulse), 0, tau)
      ctx.stroke()
    }
    // The ear cup animates silently too, with a quicker pulse when music is enabled.
    ctx.globalAlpha = sound ? 0.96 : 0.76
    ctx.fillStyle = '#ffe8cf'
    const rhythm = time * (sound ? 6.83 : 4.2)
    for (let j = -4; j <= 4; j++) {
      const size = r * (0.11 + 0.61 * Math.abs(sin(rhythm + j * 0.67)) * (1 - Math.abs(j) * 0.15))
      ctx.fillRect(x + j * r * 0.128 - r * 0.03, y - size / 2, r * 0.066, size)
    }
    ctx.globalCompositeOperation = 'source-over'
  }
  function flock() {
    ctx.fillStyle = '#160d0a'
    for (let i = 0; i < 8; i++) {
      const t = (time * 0.112 + i * 0.029 + 0.12) % 1
      const x = left + scale * (522 - 227 * t)
      const y = top + scale * (65 + Math.sin(t * 4) * 22 + i * 6 + sin(i * 31) * 19)
      const size = ((i % 3) + 2.8) * scale
      const wing = sin(time * 6 + i * 19)
      ctx.globalAlpha = Math.min(1, t * 9, (1 - t) * 8)
      ctx.beginPath()
      ctx.moveTo(x - size, y - size * wing * 0.6)
      ctx.quadraticCurveTo(x - size * 0.32, y - size * 0.24, x, y)
      ctx.quadraticCurveTo(x + size * 0.4, y - size * 0.21, x + size, y - size * wing * 0.56)
      ctx.quadraticCurveTo(x + size * 0.27, y - size * 0.05, x, y + size * 0.29)
      ctx.quadraticCurveTo(x - size * 0.36, y - size * 0.05, x - size, y - size * wing * 0.6)
      ctx.fill()
    }
  }
  function weather(dt) {
    const rain = chapter === 1,
      orbit = chapter === 2
    const count = (w < 720 ? 54 : 90) * (rain ? 1.6 : 1)
    const gust = sin(time * 1.27) * 0.28 + 1
    const active = time - lastTouch < 0.55
    for (let i = 0; i < count; i++) {
      const p = particles[i],
        z = p.depth,
        near = z > 0.9
      const speed = (w < 720 ? 190 : 300) * z
      const wind = gust + sin(time * 1.7 + p.phase) * 0.34
      p.phase += dt * (0.8 + z * 2.2)
      if (active) {
        const dx = p.x * w - pointerX,
          dy = p.y * h - pointerY,
          dist = Math.hypot(dx, dy)
        if (dist < 155) {
          const force = (dt * (1 - dist / 155) * 2000) / (dist + 1)
          p.vx += (dx - dy * 0.6) * force
          p.vy += (dy + dx * 0.6) * force
        }
      }
      p.vx *= Math.exp(-dt * 4)
      p.vy *= Math.exp(-dt * 4)
      const meteor = orbit && i % 15 === 0
      const vx = rain ? -speed * 0.64 : orbit ? -(meteor ? 840 : 32) * z : -speed * wind
      const vy = rain ? speed * 4.7 : orbit ? -vx * 0.68 : speed * (0.14 + 0.31 * cos(p.phase))
      p.x += ((vx + p.vx) * dt) / w
      p.y += ((vy + p.vy) * dt) / h
      if (p.x < -0.09) p.x = 1.09
      if (p.x > 1.1) p.x = -0.08
      if (p.y > 1.1) p.y = -0.09
      if (p.y < -0.1) p.y = 1.09
      const x = p.x * w,
        y = p.y * h
      const strength = w < 720 ? 1 : Math.min(1, 0.46 + Math.max(0, p.x - 0.33) * 5)
      if (rain || orbit) {
        ctx.globalAlpha = strength * z * (rain ? 0.54 : meteor ? 1 : 0.58 + 0.42 * sin(p.phase))
        ctx.strokeStyle = rain ? '#ffeddd' : meteor ? '#ff562b' : '#ffe3c9'
        ctx.lineWidth = z * (rain ? 1.7 : meteor ? 3 : 2)
        const duration = rain ? 0.046 : meteor ? 0.15 : 0.065
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x - vx * duration, y - vy * duration)
        ctx.stroke()
        if (meteor) {
          ctx.strokeStyle = '#fff7c7'
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x - vx * 0.027, y - vy * 0.027)
          ctx.stroke()
        }
      } else {
        // Curved petals tumble at different depths, with independent roll and pitch.
        const r = (near ? 20 : 11) * z * (w < 720 ? 0.72 : 1)
        ctx.globalAlpha = strength * (near ? 0.91 : z + 0.16)
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(-0.48 + 0.72 * sin(p.phase))
        ctx.scale(r, r * (0.2 + 0.8 * Math.abs(cos(p.phase * 0.7))))
        ctx.fillStyle = i % 7 === 0 ? '#ffad76' : i % 4 ? '#ff2d14' : '#ac150c'
        ctx.beginPath()
        ctx.moveTo(-1, 0.1)
        ctx.quadraticCurveTo(0.1, -0.57, 1, -0.12)
        ctx.quadraticCurveTo(0.45, 0.47, -1, 0.1)
        ctx.fill()
        ctx.restore()
      }
    }
  }
  function draw(dt, scene, sound) {
    if (!w || !h) return
    if (chapter !== scene) {
      chapter = scene
      time = 0
      clear()
    }
    time += dt
    ctx.clearRect(0, 0, w, h)
    ctx.save()
    if (scene === 0) {
      flock()
      headphones(sound)
    }
    weather(dt)
    ink()
    ctx.restore()
  }
  return { resize, place, point, draw, clear }
}
