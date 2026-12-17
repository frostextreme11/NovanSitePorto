// The terminal is a small command palette. Only the actions below are available.
;(() => {
  const profile = 'https://github.com/frostextreme11'
  const repos = {
    squad: {
      name: 'Digital Squad',
      repo: 'digitalsquad',
      stack: ['React', 'TypeScript', 'Supabase', 'Three.js'],
      path: 'main/package.json',
      note: 'A React interface built with Vite. The project uses Tiptap for editing content and includes a separate API directory for server-side work.',
      layers: ['React UI', 'API routes', 'Supabase'],
    },
    nova: {
      name: 'NovaNext',
      repo: 'novanextagency',
      stack: ['Next.js', 'React', 'TypeScript'],
      path: 'master/package.json',
      note: 'The site separates written content from reusable React components. MDX support lets articles and interactive components live on the same page.',
      layers: ['MDX content', 'Next.js pages', 'React UI'],
    },
    qafa: {
      name: 'Qafa',
      repo: 'qafa',
      stack: ['Flutter', 'Dart'],
      path: 'main/pubspec.yaml',
      note: 'A Flutter project with Dart packages for location, compass readings and calendar views. Local preferences keep user settings on the device.',
      layers: ['Device sensors', 'Dart', 'Flutter UI'],
    },
  }
  const tech = [
    ['React', 'react', '#68dbfb', 'Component-based interfaces for Digital Squad and NovaNext.'],
    [
      'TypeScript',
      'typescript',
      '#549aff',
      'Typed application code shared across web interfaces and server routes.',
    ],
    ['Next.js', 'nextdotjs', '#f6f2ec', 'Page routing and content delivery for the NovaNext site.'],
    ['Supabase', 'supabase', '#50db9c', 'Database and backend services in Digital Squad.'],
    ['Flutter', 'flutter', '#5cc9ff', 'Mobile screens for the Qafa community app.'],
    ['Dart', 'dart', '#37a1ff', 'Application logic and device integration in Qafa.'],
    ['Three.js', 'threedotjs', '#ff7961', 'A 3D dependency in Digital Squad alongside React Three Fiber.'],
  ]
  function node(tag, text, cls) {
    const el = document.createElement(tag)
    if (text != null) el.textContent = text
    if (cls) el.className = cls
    return el
  }
  function link(text, url) {
    const a = node('a', text)
    a.href = url
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    return a
  }
  function projectLink(key) {
    const button = node('button', repos[key].name + ' ↗')
    button.onclick = () => openProject($('.project.' + key))
    return button
  }
  function showCode(key) {
    if (!repos[key]) return
    const info = repos[key]
    const box = node('details', null, 'source engineering')
    const summary = node('summary', 'Behind the Code')
    summary.insertAdjacentHTML('beforeend', icon('plus'))
    const flow = node('div', null, 'flow')
    info.layers.forEach((label, i) => {
      if (i) flow.append(node('b', '→'))
      flow.append(node('span', label))
    })
    const url = profile + '/' + info.repo
    const links = node('div', null, 'code-links')
    links.append(
      link('Source on GitHub ↗', url),
      link('Dependencies ↗', url + '/blob/' + info.path),
      link('Commit history ↗', url + '/commits'),
    )
    box.append(summary, flow, node('p', info.note), links)
    box.ontoggle = () => {
      if (box.open) award('Under the hood')
    }
    $('.desc').insertBefore(box, $('.desc .source'))
  }
  document.addEventListener('projectopen', (e) => showCode(e.detail))

  // Depth-sorted orbital controls. Only visible planets are animated.
  const orbit = $('#orbit')
  let current = 'galaxy',
    onScreen = false,
    angle = 0,
    frame,
    last = 0,
    holding = false
  const planets = tech.map(([name, id, color], i) => {
    const b = node('button')
    b.ariaLabel = name
    b.title = name
    b.style.setProperty('--brand', color)
    b.style.setProperty('--logo', 'url(media/tech/' + id + '.svg)')
    b.append(node('i'))
    b.onclick = () => choose(i)
    orbit.append(b)
    return b
  })
  function choose(i) {
    const [name, , , text] = tech[i]
    $('#tech-name').textContent = name
    $('#tech-info').textContent = text
    planets.forEach((el, k) => el.setAttribute('aria-pressed', i === k))
    const list = $('#tech-projects')
    list.replaceChildren()
    for (const [key, info] of Object.entries(repos))
      if (info.stack.includes(name)) list.append(projectLink(key))
  }
  choose(0)
  function position() {
    planets.forEach((el, i) => {
      const a = (i / planets.length) * Math.PI * 2 + angle
      const depth = (Math.sin(a) + 1) * 0.5
      el.style.left = 50 + Math.cos(a) * 37 + '%'
      el.style.top = 50 + Math.sin(a) * 31 - Math.cos(a) * 9 + '%'
      el.style.zIndex = depth > 0.5 ? 3 : 1
      el.style.transform = 'translate(-50%,-50%) scale(' + (1 + 0.17 * depth) + ')'
    })
  }
  function animate(now) {
    frame = 0
    if (!onScreen || current !== 'galaxy' || !moving || document.hidden || holding || $('dialog[open]'))
      return
    if (now - last >= 39) {
      angle += Math.min(64, now - last) * 0.000158
      position()
      last = now
    }
    frame = requestAnimationFrame(animate)
  }
  function wake() {
    if (!frame) frame = requestAnimationFrame(animate)
  }
  position()
  orbit.onpointerover = (e) => {
    if (e.target.closest('button')) holding = true
  }
  orbit.onpointerout = (e) => {
    if (!orbit.contains(e.relatedTarget) || !e.relatedTarget?.closest?.('button')) {
      holding = false
      wake()
    }
  }
  orbit.onfocusin = () => (holding = true)
  orbit.onfocusout = () => {
    holding = false
    wake()
  }
  addEventListener('motionchange', wake)
  document.addEventListener('visibilitychange', wake)
  all('dialog').forEach((d) => d.addEventListener('close', wake))
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    wake()
    if (onScreen && current === 'activity') refresh()
  }).observe($('#lab'))
  const tabs = all('[data-tool]')
  function show(id, scroll = false) {
    current = id
    tabs.forEach((t) => {
      const selected = t.dataset.tool === id
      t.setAttribute('aria-pressed', selected)
      $('#' + t.dataset.tool).hidden = !selected
    })
    if (scroll) $('#lab').scrollIntoView()
    if (id === 'activity') refresh()
    if (id === 'terminal') $('#prompt').focus({ preventScroll: true })
    wake()
  }
  tabs.forEach((button) => (button.onclick = () => show(button.dataset.tool)))

  // Keep a dated snapshot for offline, rate-limited and slow connections.
  const names = Object.values(repos).map((info) => info.repo)
  const status = $('#feed-status')
  const ttl = 30 * 60 * 1000
  const cacheKey = 'portfolio.commits.1'
  let requestPending = false,
    seen = 0
  const format = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' })
  function renderFeed(rows) {
    const container = $('#feed')
    container.replaceChildren()
    for (const row of rows) {
      if (
        !names.includes(row.repo) ||
        !/^[a-f0-9]{40}$/i.test(row.sha) ||
        !Number.isFinite(Date.parse(row.at))
      )
        continue
      const item = link('', profile + '/' + row.repo + '/commit/' + row.sha)
      item.append(
        node('span', row.repo),
        node('strong', row.title),
        node('time', format.format(new Date(row.at))),
        node('b', '↗'),
      )
      container.append(item)
    }
  }
  function timestamp(ms) {
    return (
      'Selected public repositories · Checked ' +
      new Date(ms).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })
    )
  }
  renderFeed(window.portfolioData.pushes || [])
  status.textContent = 'Saved GitHub activity'
  try {
    const cache = JSON.parse(read(cacheKey))
    if (cache?.rows?.length && cache.time <= Date.now() && Date.now() - cache.time < ttl) {
      renderFeed(cache.rows)
      seen = cache.time
      status.textContent = timestamp(seen)
    }
  } catch {}
  async function refresh(force = false) {
    if (requestPending || (!force && Date.now() - seen < ttl)) return
    requestPending = true
    $('#refresh').disabled = true
    status.textContent = 'Checking GitHub…'
    try {
      const results = await Promise.all(
        names.map(async (repo) => {
          const response = await fetch(
            'https://api.github.com/repos/frostextreme11/' + repo + '/commits?per_page=2',
            { signal: AbortSignal.timeout(6000) },
          )
          if (!response.ok) throw Error()
          return (await response.json()).map((e) => ({
            repo,
            sha: e.sha,
            at: e.commit.committer.date,
            title: e.commit.message.split('\n')[0].slice(0, 115),
          }))
        }),
      )
      const rows = results.flat().sort((a, b) => b.at.localeCompare(a.at))
      seen = Date.now()
      renderFeed(rows)
      save(cacheKey, JSON.stringify({ time: seen, rows }))
      status.textContent = timestamp(seen)
    } catch {
      status.textContent = 'GitHub unavailable · Showing saved activity'
    } finally {
      requestPending = false
      $('#refresh').disabled = false
    }
  }
  $('#refresh').onclick = () => refresh(true)
  setInterval(() => {
    if (onScreen && current === 'activity' && !document.hidden) refresh()
  }, ttl)

  const awards = ['City scout', 'Under the hood', 'Crystal collector', 'Midnight hacker']
  let earned = []
  try {
    earned = JSON.parse(read('city.awards') || '[]').filter((value) => awards.includes(value))
  } catch {}
  let toast
  function award(name) {
    if (earned.includes(name)) return
    earned.push(name)
    save('city.awards', JSON.stringify(earned))
    const reward = $('#reward')
    reward.textContent = 'Unlocked · ' + name
    reward.classList.add('visible')
    clearTimeout(toast)
    toast = setTimeout(() => reward.classList.remove('visible'), 2700)
  }
  document.addEventListener('inspectday', () => award('City scout'))
  document.addEventListener('runfinish', (e) => {
    if (e.detail.crystals) award('Crystal collector')
  })
  const log = $('#history'),
    input = $('#prompt')
  let previous = [],
    cursor = 0
  function line(text, cls) {
    log.append(node('div', text, cls))
    if (log.children.length > 64) log.firstElementChild.remove()
    log.scrollTop = log.scrollHeight
  }
  function command(raw) {
    const cmd = raw.trim().toLowerCase()
    if (!cmd) return
    previous.push(cmd)
    previous = previous.slice(-40)
    cursor = previous.length
    line('❯ ' + cmd, 'typed')
    const go = (id) => $('#' + id).scrollIntoView()
    switch (cmd) {
      case 'help':
        line('whoami · projects · skills · github · activity · city · play · contact · badges · clear')
        break
      case 'whoami':
        line('Novan Aditya / Full-stack developer, backend lead & AI creator in Indonesia.')
        break
      case 'projects':
      case 'ls projects':
        line('Explore the engineering behind these projects:')
        Object.keys(repos).forEach((key) => log.append(projectLink(key)))
        break
      case 'skills':
        show('galaxy')
        break
      case 'activity':
        show('activity')
        break
      case 'github':
        log.append(link('github.com/frostextreme11 ↗', profile))
        break
      case 'contact':
        go('contact')
        break
      case 'city':
      case 'play':
        city.switchMode(cmd === 'play')
        go('arcade')
        break
      case 'badges':
        line(
          earned.length +
            ' / ' +
            awards.length +
            ' unlocked · ' +
            (earned.join(', ') || 'Explore a building to get started.'),
        )
        break
      case 'clear':
        log.replaceChildren()
        break
      case 'dev':
        toggleDev()
        break
      case 'sudo':
        line('Nice try. This terminal is a portfolio.')
        break
      default:
        line('Unknown command. Type help to see the list.')
    }
    log.scrollTop = log.scrollHeight
  }
  line('NOVAN / Developer console')
  line('Type help or tap a command. Use ↑ and ↓ for history.')
  $('#command').onsubmit = (e) => {
    e.preventDefault()
    const raw = input.value
    input.value = ''
    command(raw)
  }
  input.onkeydown = (e) => {
    if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    cursor = clamp(cursor + (e.key === 'ArrowUp' ? -1 : 1), 0, previous.length)
    input.value = previous[cursor] || ''
  }
  $('#wipe').onclick = () => command('clear')
  for (const cmd of ['help', 'whoami', 'projects', 'github', 'play', 'badges']) {
    const b = node('button', cmd)
    b.onclick = () => command(cmd)
    $('#shortcuts').append(b)
  }

  // The secret overlay only measures frames while enabled.
  let debug = false,
    meter,
    sequence = [],
    count = 0,
    started = 0
  function measure(t) {
    count++
    if (t - started > 600) {
      $('#fps').textContent = Math.round((count * 1000) / (t - started)) + ' FPS'
      started = t
      count = 0
    }
    meter = requestAnimationFrame(measure)
  }
  function toggleDev() {
    debug = !debug
    root.classList.toggle('wire', debug)
    $('#dev-hud').hidden = !debug
    cancelAnimationFrame(meter)
    if (debug) {
      started = performance.now()
      count = 0
      meter = requestAnimationFrame(measure)
      $('#fps').textContent = 'DEV'
      if (moving && !reducedDebug())
        document.body.animate(
          [{ translate: '0' }, { translate: '4px' }, { translate: '-4px' }, { translate: '0' }],
          { duration: 190 },
        )
      show('terminal', true)
      award('Midnight hacker')
      line('Developer mode enabled. Press ~ or use Exit dev mode.')
    } else line('Developer mode closed.')
  }
  function reducedDebug() {
    return matchMedia('(prefers-reduced-motion: reduce)').matches
  }
  $('#leave-dev').onclick = toggleDev
  document.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || $('dialog[open]')) return
    if (e.key === 'Escape' && debug) {
      toggleDev()
      return
    }
    if (e.key === '~' && (debug || !e.target.closest('input,textarea,[contenteditable]'))) {
      e.preventDefault()
      toggleDev()
    }
  })
  $('.mark').addEventListener('click', (e) => {
    const now = performance.now()
    sequence = sequence.filter((t) => now - t < 2500)
    sequence.push(now)
    if (sequence.length === 5) {
      sequence = []
      e.preventDefault()
      toggleDev()
    }
  })
})()
