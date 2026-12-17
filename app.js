const $ = (selector, host = document) => host.querySelector(selector)
const all = (selector, host = document) => [...host.querySelectorAll(selector)]
const root = document.documentElement
const icon = (id) => '<svg class="icon" aria-hidden="true"><use href="#i-' + id + '"/></svg>'
const save = (key, value) => {
  try {
    localStorage.setItem(key, value)
  } catch {}
}
const read = (key) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const pad = (value) => String(value).padStart(2, '0')
const clamp = (n, min, max) => Math.min(max, Math.max(min, n))

function theme(light) {
  root.dataset.theme = light ? 'light' : 'dark'
  $('#theme').ariaLabel = 'Switch to ' + (light ? 'dark' : 'light') + ' mode'
  $('meta[name="theme-color"]').content = light ? '#f5f1e9' : '#0d0c0b'
}
theme(root.dataset.theme === 'light')
$('#theme').onclick = () => {
  theme(root.dataset.theme !== 'light')
  save('theme', root.dataset.theme)
}
function menu(open) {
  $('.nav').classList.toggle('expanded', open)
  $('#menu').setAttribute('aria-expanded', open)
  document.body.style.overflow = open ? 'hidden' : ''
  if (open) $('#links a').focus()
  wind()
}
$('#menu').onclick = () => menu(!$('.nav').classList.contains('expanded'))
$('.bar').addEventListener('click', (e) => {
  if (e.target.closest('a')) menu(false)
})
matchMedia('(max-width:760px)').onchange = () => menu(false)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('.nav').classList.contains('expanded')) {
    menu(false)
    $('#menu').focus()
  }
})
const nav = $('.nav')
const links = all('nav a[href^="#"]')
const sections = links.map((a) => $(a.hash))
function locate() {
  const current = sections.findLastIndex((s) => s.getBoundingClientRect().top < innerHeight * 0.38)
  nav.classList.toggle('compact', scrollY > 35)
  links.forEach((a, i) => {
    if (i === current) a.setAttribute('aria-current', 'location')
    else a.removeAttribute('aria-current')
  })
}
addEventListener('scroll', locate, { passive: true })
addEventListener('resize', locate)
locate()

// Synthesized ambience with a repeating four-chord pattern. No audio starts on load.
let audio,
  master,
  timer,
  beat = 0,
  soundOn = false
function tone(freq, duration, volume = 0.06, type = 'sine', delay = 0) {
  if (!soundOn || audio.state !== 'running') return
  const oscillator = audio.createOscillator(),
    level = audio.createGain()
  const t = audio.currentTime + delay
  oscillator.type = type
  oscillator.frequency.value = freq
  level.gain.setValueAtTime(0, t)
  level.gain.linearRampToValueAtTime(volume, t + Math.min(0.48, duration * 0.13))
  level.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  oscillator.connect(level).connect(master)
  oscillator.start(t)
  oscillator.stop(t + duration + 0.01)
}
function music() {
  const triad = [
    [110, 164.81, 261.63],
    [87.31, 130.81, 220],
    [130.81, 196, 329.63],
    [98, 146.83, 246.94],
  ][beat >> 3]
  if (beat % 8 === 0) triad.forEach((pitch, i) => tone(pitch, 5, 0.1, 'sine', i * 0.08))
  if (beat % 3 !== 2)
    tone(triad[[1, 2, 0, 2, 0, 1, 2, 1][beat % 8]] * (beat % 3 ? 2 : 4), 1.62, 0.035, 'triangle')
  beat = (beat + 1) % 32
}
$('#sound').onclick = async () => {
  if (!audio) {
    audio = new AudioContext()
    master = audio.createGain()
    master.gain.value = 0.6
    master.connect(audio.destination)
  }
  soundOn = !soundOn
  $('#sound').setAttribute('aria-pressed', soundOn)
  $('#sound span:last-child').textContent = soundOn ? 'Sound on' : 'Sound off'
  clearInterval(timer)
  if (soundOn) {
    await audio.resume()
    if (soundOn) {
      music()
      timer = setInterval(music, 460)
    }
  } else await audio.suspend()
}
document.addEventListener('visibilitychange', () => {
  if (soundOn) document.hidden ? audio.suspend() : audio.resume()
})

// Keep all ambient effects on the same clock, suspended outside the hero.
const hero = $('#home'),
  art = $('.hero__bg'),
  canvas = $('#wind')
const atmosphere = createAtmosphere(canvas)
let scene = 0,
  pending = 0,
  heroVisible = false,
  moving = true
let frame,
  previous = 0,
  elapsed = 0,
  ear,
  activeImage = $('img', art),
  cameraX = 0,
  cameraY = 0
let aimX = 0,
  aimY = 0
const titles = ['Full-stack developer', 'IT manager', 'AI visual creator', 'Operations manager']
let lastTitle = titles[0]
function writeRole(t) {
  const cycle = 4.2
  const index = Math.floor(t / cycle) % titles.length
  const text = titles[index],
    phase = t % cycle
  const length =
    phase > 3.72
      ? Math.ceil(((cycle - phase) / 0.48) * text.length)
      : t >= cycle
        ? Math.floor(phase * 30)
        : text.length
  const value = text.slice(0, Math.max(0, length))
  if (lastTitle !== value) {
    $('#profession').textContent = value
    lastTitle = value
  }
}
function air(t) {
  frame = requestAnimationFrame(air)
  if (t - previous < 32) return
  const dt = Math.min(50, t - previous) / 1000
  previous = t
  elapsed += dt
  writeRole(elapsed)
  // Ease the camera toward the pointer, with a slower idle drift.
  const follow = 1 - Math.exp(-4.5 * dt)
  cameraX += (aimX - cameraX) * follow
  cameraY += (aimY - cameraY) * follow
  const x = cameraX + Math.sin(elapsed * 0.77) * 0.007
  const y = cameraY + Math.sin(elapsed * 0.94) * 0.006
  art.style.setProperty('--x', (x * 100).toFixed(3) + '%')
  art.style.setProperty('--y', (y * 100).toFixed(3) + '%')
  atmosphere.draw(dt, scene, soundOn)
}
function wind() {
  cancelAnimationFrame(frame)
  if (heroVisible && moving && !document.hidden && !$('dialog[open]') && !$('.nav.expanded')) {
    previous = performance.now()
    frame = requestAnimationFrame(air)
  }
}
function align() {
  ear = atmosphere.place(activeImage)
}
new ResizeObserver(() => {
  atmosphere.resize(art.clientWidth, art.clientHeight, Math.min(devicePixelRatio, 1.35))
  align()
}).observe(art)
new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting
  wind()
}).observe(hero)
document.addEventListener('visibilitychange', wind)
function motion(value) {
  moving = value
  root.dataset.motion = moving ? 'live' : 'off'
  const button = $('#motion')
  button.title = button.ariaLabel = moving ? 'Pause motion' : 'Play motion'
  button.innerHTML =
    icon(moving ? 'pause' : 'play') + '<span>' + (moving ? 'Motion on' : 'Play motion') + '</span>'
  if (!moving) {
    atmosphere.clear()
    art.style.removeProperty('--x')
    art.style.removeProperty('--y')
    hero.classList.remove('over-ear')
    aimX = aimY = cameraX = cameraY = elapsed = 0
    writeRole(0)
  }
  wind()
  window.dispatchEvent(new Event('motionchange'))
}
motion(moving)
// Pause only affects this page view. Audio always requires a separate user gesture.
$('#motion').onclick = () => motion(!moving)
function canvasPoint(e) {
  const box = canvas.getBoundingClientRect()
  const x = ((e.clientX - box.left) * art.clientWidth) / box.width
  const y = ((e.clientY - box.top) * art.clientHeight) / box.height
  return { x, y, onEar: scene === 0 && ear && Math.hypot(x - ear.x, y - ear.y) < ear.r * 1.48 }
}
function pointer(e, burst) {
  if (!moving || !ear || !e.isPrimary || e.target.closest('button,a')) return
  const { x, y, onEar } = canvasPoint(e)
  if (y > art.clientHeight || y < 0) return
  aimX = (0.5 - x / art.clientWidth) * 0.03
  aimY = (0.5 - y / art.clientHeight) * 0.03
  hero.classList.toggle('over-ear', onEar)
  atmosphere.point(x, y, burst)
  if (burst) tone([392, 523, 659][scene], 0.44, 0.038)
}
hero.addEventListener('pointermove', (e) => pointer(e, false))
hero.addEventListener('pointerdown', (e) => pointer(e, true))
hero.addEventListener('pointerleave', () => {
  aimX = aimY = 0
  hero.classList.remove('over-ear')
})
hero.addEventListener('click', (e) => {
  if (!e.target.closest('button,a') && canvasPoint(e).onEar) $('#sound').click()
})
let touch
hero.addEventListener('touchstart', (e) => (touch = e.touches[0]), { passive: true })
hero.addEventListener(
  'touchend',
  (e) => {
    if (!touch) return
    const dx = e.changedTouches[0].clientX - touch.clientX
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - touch.clientY) * 1.7)
      changeScene(dx < 0 ? 1 : -1)
  },
  { passive: true },
)
let revision = 0
async function changeScene(delta) {
  pending = (pending + delta + 3) % 3
  const current = ++revision
  const n = pending + 1
  const next = new Image()
  next.alt = ''
  next.sizes = '(max-width:700px) 270vw, 100vw'
  next.srcset = 'media/chapter' + n + '-sm.webp 1080w, media/chapter' + n + '.webp 1672w'
  next.src = 'media/chapter' + n + '.webp'
  try {
    await next.decode()
  } catch {
    pending = scene
    return
  }
  if (current !== revision) return
  const old = activeImage
  activeImage = next
  art.insertBefore(next, canvas)
  scene = pending
  align()
  hero.classList.remove('over-ear')
  $('#number').textContent = pad(n)
  $('.count').style.setProperty('--progress', (n / 3) * 100 + '%')
  tone([220, 261.63, 329.63][scene], 0.8)
  if (moving) {
    const from = delta > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)'
    const cut = next.animate(
      [
        { clipPath: from, filter: 'brightness(1.55) saturate(.4)' },
        { clipPath: 'inset(0)', filter: 'brightness(1) saturate(1)' },
      ],
      { duration: 720, easing: 'cubic-bezier(.65,0,.16,1)' },
    )
    const slash = document.createElement('i')
    slash.className = 'scene-cut'
    art.append(slash)
    const sweep = slash.animate(
      [{ left: delta > 0 ? '101%' : '-1%' }, { left: delta > 0 ? '-1%' : '101%' }],
      { duration: 720, easing: 'cubic-bezier(.65,0,.16,1)' },
    )
    await Promise.all([cut.finished, sweep.finished])
    slash.remove()
  }
  old.remove()
  if (current === revision) art.replaceChildren(next, canvas)
}
$('.next').onclick = () => changeScene(1)
$('.prev').onclick = () => changeScene(-1)

// Gallery
const projects = all('.project'),
  more = $('#more'),
  modal = $('#project')
let filter = 'all',
  expanded = false,
  selected
const galleryActivity = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) entry.target.classList.toggle('in-frame', entry.isIntersecting)
  },
  { threshold: 0.06 },
)
projects.forEach((card) => galleryActivity.observe(card))
function gallery() {
  all('[data-filter]').forEach((button) =>
    button.setAttribute('aria-pressed', button.dataset.filter === filter),
  )
  let order = 0
  projects.forEach((card, i) => {
    card.hidden = filter === 'all' ? !expanded && i >= 4 : !card.dataset.tags.split(' ').includes(filter)
    if (!card.hidden && moving)
      card.animate(
        [
          { opacity: 0.44, scale: 0.94 },
          { opacity: 1, scale: 1 },
        ],
        { duration: 380, delay: Math.min(order++, 4) * 48, easing: 'ease-out', fill: 'backwards' },
      )
  })
  more.hidden = filter !== 'all'
  more.setAttribute('aria-expanded', expanded)
  more.innerHTML = (expanded ? 'Show fewer' : 'Show all 9 projects') + icon('plus')
}
all('[data-filter]').forEach(
  (button) =>
    (button.onclick = () => {
      filter = button.dataset.filter
      expanded = false
      gallery()
    }),
)
more.onclick = () => {
  expanded = !expanded
  gallery()
  if (!expanded) $('#work').scrollIntoView()
  else projects[4].querySelector('button').focus({ preventScroll: true })
}
all('dialog').forEach((dialog) => {
  $('.close', dialog).onclick = () => dialog.close()
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return
    const { top, bottom, left, right } = dialog.getBoundingClientRect()
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dialog.close()
  })
  dialog.addEventListener('close', wind)
})
// The studies in this panel are local examples. They never request account data or contact a remote AI service.
function demo(key, el) {
  const sample = document.createElement('div')
  sample.className = 'sample ' + key
  const intro = '<span class="eyebrow">Interactive concept · Sample data</span>'
  const live = '<output aria-live="polite"></output>'
  function choices(items, choose) {
    const row = document.createElement('div')
    row.className = 'choices'
    items.forEach((label, i) => {
      const button = document.createElement('button')
      button.textContent = label
      button.onclick = () => {
        for (const b of row.children) b.setAttribute('aria-pressed', b === button)
        choose(label, i)
      }
      row.append(button)
    })
    sample.append(row)
    row.firstChild.click()
  }
  if (key === 'content') {
    sample.innerHTML =
      intro +
      '<div class="frame"><img alt="" width="720" height="405"><b></b></div><label>Edit title <input value="After hours" maxlength="24"></label>'
    const field = $('input', sample)
    field.oninput = () => {
      $('b', sample).textContent = field.value
    }
    field.oninput()
    choices(['City', 'Studio', 'Orbit'], (_, i) => {
      $('img', sample).src = 'media/chapter' + (i + 1) + '-sm.webp'
    })
  } else if (key === 'wa') {
    sample.innerHTML = intro + '<div class="message-log" aria-live="polite"><span></span><span></span></div>'
    const flows = [
      [
        'Do you have the red pair in stock?',
        'Yes, sizes 40 through 43 are available. What size do you usually wear?',
      ],
      ['When will my order arrive?', 'Order #0042 is on the way. It should reach you by Friday.'],
      [
        'Can I exchange a pair?',
        'Yes, you can exchange unworn shoes within 14 days. Which size would you like instead?',
      ],
    ]
    choices(['Availability', 'Track order', 'Returns'], (_, i) => {
      all('.message-log span', sample).forEach((s, j) => {
        s.textContent = flows[i][j]
        if (moving)
          s.animate(
            [
              { opacity: 0, translate: '0 6px' },
              { opacity: 1, translate: '0' },
            ],
            { duration: 220, delay: j * 180, fill: 'backwards' },
          )
      })
    })
  } else if (key === 'nova') {
    sample.innerHTML = intro + '<strong>What does your business need?</strong>' + live
    const results = [
      'Company website · Service pages and inquiry form',
      'Online store · Catalog, checkout and payments',
      'Point of sale · Inventory and daily reporting',
    ]
    choices(
      ['Get inquiries', 'Sell online', 'Run a store'],
      (_, i) => ($('output', sample).textContent = results[i]),
    )
  } else if (key === 'squad') {
    sample.innerHTML =
      intro +
      '<strong>Campaign calculator</strong><label>Ad spend ($) <input type="number" min="0" max="100000" value="100"></label><label>Signups <input type="number" min="1" max="100000" value="25"></label>' +
      live
    const [spend, signups] = all('input', sample)
    sample.oninput = () => {
      const valid = [spend, signups].every((input) => input.value !== '' && input.validity.valid)
      $('output', sample).textContent = valid
        ? '$' + (+spend.value / +signups.value).toFixed(2) + ' per signup'
        : 'Enter a budget and at least one signup.'
    }
    sample.oninput()
  } else if (key === 'store' || key === 'shop') {
    const pack = key === 'store' ? 12 : 1
    sample.innerHTML =
      intro +
      '<div class="product"><svg viewBox="0 0 120 110" width="102" aria-hidden="true"><path fill="currentColor" d="M8 24 43 7Q60 28 77 7l35 17-11 27-13-7v56H32V44l-13 7Z"/><path fill="#161515" d="M46 21q14 10 28 0-14 19-28 0"/></svg><div><strong>Studio tee</strong><br>' +
      (pack === 12 ? '12 per case · $9 each' : 'Single item · $15 each') +
      '</div></div>' +
      live +
      '<div class="choices"><button aria-label="Remove pack">− ' +
      pack +
      '</button><button aria-label="Add pack">+ ' +
      pack +
      '</button></div>'
    let units = pack
    const [minus, plus] = all('button', sample)
    function total() {
      $('output', sample).textContent = units + ' × Studio tee · $' + units * (pack === 1 ? 15 : 9)
      minus.disabled = units <= pack
    }
    minus.onclick = () => {
      units = Math.max(pack, units - pack)
      total()
    }
    plus.onclick = () => {
      units += pack
      total()
    }
    total()
  } else if (key === 'chat') {
    sample.innerHTML =
      intro +
      '<strong>One prompt, three model profiles</strong><div class="message-log" aria-live="polite"><span>What is an API?</span><span></span></div>'
    const replies = [
      'An interface that lets software systems communicate.',
      'Think of a restaurant menu. You choose a dish and the kitchen sends it back. An API works like that menu for software.',
      'A contract between programs. For example, a weather app sends a city name and receives a forecast.',
    ]
    choices(
      ['Local · Brief', 'Cloud · Tutor', 'Custom · Code'],
      (_, i) => ($('.message-log span:last-child', sample).textContent = replies[i]),
    )
  } else {
    sample.innerHTML =
      intro +
      '<strong>Qafa community meetup</strong><span>Friday · 7 PM · Design studio</span>' +
      live +
      '<button>Join event</button>'
    const button = $('button', sample)
    let joined = false
    function display() {
      button.textContent = joined ? 'Leave event' : 'Join event'
      $('output', sample).textContent = joined ? 'You and 18 members going' : '18 members going'
    }
    button.onclick = () => {
      joined = !joined
      display()
    }
    display()
  }
  el.append(sample)
}
function openProject(card) {
  selected = card
  const key = $('button', card).dataset.key
  const viewer = $('.detail-art')
  viewer.replaceChildren()
  viewer.className = 'detail-art'
  $('#project-title').textContent = $('h3', card).textContent
  $('.detail-text .eyebrow').textContent = $('p', card).textContent
  $('.desc').replaceChildren($('template', card).content.cloneNode(true))
  if (key === 'swarm') {
    viewer.className = 'detail-art swarm'
    viewer.append($('.cover', card).cloneNode(true))
  } else {
    demo(key, viewer)
    if (['nova', 'squad', 'wa', 'content'].includes(key)) {
      const source = document.createElement('details')
      source.className = 'source'
      const summary = document.createElement('summary')
      summary.innerHTML = 'Original website screenshot (Indonesian) ' + icon('plus')
      const shot = new Image()
      shot.alt = $('#project-title').textContent + ' original website in Indonesian'
      shot.width = 1300
      shot.height = 813
      source.ontoggle = () => {
        if (source.open) shot.src = 'media/' + key + '.webp'
      }
      source.append(summary, shot)
      $('.desc').append(source)
    }
  }
  document.dispatchEvent(new CustomEvent('projectopen', { detail: key }))
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
  wind()
}
projects.forEach((card) => ($('button', card).onclick = () => openProject(card)))
function step(delta) {
  const subset = selected.hidden ? projects : projects.filter((card) => !card.hidden)
  openProject(subset[(subset.indexOf(selected) + delta + subset.length) % subset.length])
}
$('#backProject').onclick = () => step(-1)
$('#nextProject').onclick = () => step(1)
modal.onkeydown = (e) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') step(e.key === 'ArrowRight' ? 1 : -1)
}

// A seekable, locally rendered motion reel. The timeline drives both the cuts and camera.
const cuts = [
  [0, 'chapter1', 'Novan Aditya', 'Developer / Creator'],
  [2.4, 'swarm', 'Space Swarm', 'Android / Orbital defense'],
  [5.8, 'content', 'NextContent', 'AI video / Canvas 2D'],
  [8.8, 'wa', 'WANextBot', 'AI / Sales automation'],
  [11.7, 'nova', 'NovaNext', 'Web / Mobile'],
  [14.3, 'chapter2', 'After hours', 'AI art / Editing'],
  [17.4, 'chapter3', 'Night Run', 'Original browser arcade'],
]
const reel = $('#reel'),
  screenEl = $('.screen'),
  seek = $('#reel input'),
  transport = $('#transport')
let position = 0,
  playing = false,
  cutIndex = -1,
  reelFrame,
  anchor
function render() {
  const index = cuts.findLastIndex((c) => position >= c[0])
  const [start, key, title, tag] = cuts[index]
  const progress = (position - start) / ((cuts[index + 1]?.[0] || 20) - start)
  if (index !== cutIndex) {
    cutIndex = index
    const panel = document.createElement('div')
    panel.className = 'caption'
    panel.innerHTML = '<small>' + tag + '</small>' + title
    let shot
    if (key.startsWith('chapter')) {
      shot = new Image()
      shot.src = 'media/' + key + '.webp'
      shot.alt = ''
      shot.className = 'shot'
    } else {
      const card = $('.project.' + key)
      shot = $('.cover', card).cloneNode(true)
      all('img', shot).forEach((image) => (image.loading = 'eager'))
    }
    screenEl.className = 'screen ' + key
    screenEl.replaceChildren(shot, panel)
    if (playing) tone(220 + 55 * index, 0.72)
  }
  if (moving) {
    screenEl.firstChild.style.transform = 'scale(' + (1 + 0.115 * progress) + ')'
    screenEl.lastChild.style.transform =
      'translateY(' + Math.pow(Math.max(0, 1 - 5 * progress), 3) * 110 + '%)'
    screenEl.lastChild.style.opacity = Math.min(1, progress * 10 + 0.12)
  }
  seek.value = position * 1000
  seek.setAttribute('aria-valuetext', Math.floor(position) + ' seconds')
  $('.playbar span').textContent = '0:' + pad(Math.floor(position)) + ' / 0:20'
}
function tick(now) {
  position = clamp((now - anchor) / 1000, 0, 20)
  render()
  if (position < 20) reelFrame = requestAnimationFrame(tick)
  else play(false)
}
function play(active) {
  playing = active
  cancelAnimationFrame(reelFrame)
  if (active) {
    if (position >= 20) position = 0
    anchor = performance.now() - position * 1000
    reelFrame = requestAnimationFrame(tick)
  }
  transport.ariaLabel = active ? 'Pause reel' : 'Play reel'
  transport.innerHTML = icon(active ? 'pause' : 'play')
}
seek.oninput = () => {
  position = +seek.value / 1000
  anchor = performance.now() - position * 1000
  render()
}
transport.onclick = () => play(!playing)
$('#watch').onclick = () => {
  reel.showModal()
  position = 0
  cutIndex = -1
  play(true)
  render()
  wind()
}
reel.addEventListener('close', () => {
  play(false)
  screenEl.replaceChildren()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing) play(false)
})
