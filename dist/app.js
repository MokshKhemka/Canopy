(() => {
  const root = document.documentElement
  const story = document.querySelector('.story')
  const beats = [...document.querySelectorAll('.beat')]
  const canvas = document.querySelector('#soundfield')
  const ctx = canvas.getContext('2d')
  const outroCanvas = document.querySelector('#outroCanvas')
  const outroCtx = outroCanvas.getContext('2d')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  let progress = 0, target = 0, mx = 0, my = 0, raf = 0, visible = true

  const bars = document.querySelector('#spectrumBars')
  for (let i = 0; i < 62; i++) {
    const bar = document.createElement('i')
    const wave = Math.sin(i * .34) * .32 + Math.sin(i * .11 + 2) * .22
    bar.style.setProperty('--h', `${25 + (wave + .55) * 65}%`)
    bar.style.setProperty('--speed', `${.45 + (i % 7) * .11}s`)
    bars.append(bar)
  }

  function resizeCanvas(el, context) {
    const dpr = Math.min(devicePixelRatio || 1, 2)
    const r = el.getBoundingClientRect()
    el.width = Math.max(1, Math.round(r.width * dpr))
    el.height = Math.max(1, Math.round(r.height * dpr))
    context.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  const resize = () => { resizeCanvas(canvas, ctx); resizeCanvas(outroCanvas, outroCtx) }
  addEventListener('resize', resize, { passive: true }); resize()

  function scrollTarget() {
    const r = story.getBoundingClientRect()
    target = Math.max(0, Math.min(1, -r.top / (story.offsetHeight - innerHeight)))
  }
  addEventListener('scroll', scrollTarget, { passive: true }); scrollTarget()
  addEventListener('pointermove', e => {
    mx = (e.clientX / innerWidth - .5) * 2
    my = (e.clientY / innerHeight - .5) * 2
  }, { passive: true })

  const stars = Array.from({ length: 88 }, (_, i) => ({
    x: ((i * 73) % 997) / 997,
    y: ((i * 193) % 991) / 991,
    z: .2 + ((i * 37) % 100) / 100,
    p: i * .71
  }))

  function waveLine(context, w, h, time, offset, color, alpha, amp) {
    context.beginPath()
    for (let x = -20; x < w + 20; x += 8) {
      const y = h * offset + Math.sin(x * .012 + time) * amp + Math.sin(x * .033 - time * .7) * amp * .22
      x < 0 ? context.moveTo(x, y) : context.lineTo(x, y)
    }
    context.strokeStyle = color
    context.globalAlpha = alpha
    context.lineWidth = 1
    context.stroke()
  }

  function drawField(time) {
    const w = canvas.clientWidth, h = canvas.clientHeight
    ctx.clearRect(0, 0, w, h)
    const t = time * .00045
    stars.forEach((s, i) => {
      const drift = progress * (i % 2 ? 90 : -65)
      const x = (s.x * w + drift + Math.sin(t + s.p) * 8 + w) % w
      const y = s.y * h
      ctx.beginPath(); ctx.arc(x, y, s.z * 1.4, 0, Math.PI * 2)
      ctx.fillStyle = i % 9 === 0 ? '#d9ff62' : '#65f2e2'
      ctx.globalAlpha = .08 + s.z * .25; ctx.fill()
    })
    const swell = 8 + progress * 25
    waveLine(ctx, w, h, t * 2, .37, '#65f2e2', .16, swell)
    waveLine(ctx, w, h, -t * 1.4, .55, '#d9ff62', .11, swell * .7)
    if (progress > .55) waveLine(ctx, w, h, t * 3.1, .46, '#ff6b57', (progress - .55) * .45, swell * 1.25)
    ctx.globalAlpha = 1
  }

  function drawOutro(time) {
    const w = outroCanvas.clientWidth, h = outroCanvas.clientHeight
    outroCtx.clearRect(0, 0, w, h)
    const t = time * .0003
    for (let i = 0; i < 6; i++) {
      outroCtx.beginPath()
      const r = 90 + i * 70 + Math.sin(t * 4 + i) * 14
      outroCtx.arc(w / 2, h / 2, r, 0, Math.PI * 2)
      outroCtx.strokeStyle = i % 2 ? '#65f2e2' : '#d9ff62'
      outroCtx.globalAlpha = .11 - i * .012
      outroCtx.lineWidth = 1
      outroCtx.stroke()
    }
    outroCtx.globalAlpha = 1
  }

  function update(time) {
    progress += (target - progress) * (reduce ? 1 : .1)
    root.style.setProperty('--p', progress.toFixed(4))
    const explode = Math.max(0, Math.min(1, 1 - Math.abs(progress - .48) / .15))
    root.style.setProperty('--explode', explode.toFixed(3))
    root.style.setProperty('--turn', `${-18 + progress * 390}deg`)
    root.style.setProperty('--tilt-x', `${my * -2.5}deg`)
    root.style.setProperty('--tilt-y', `${mx * 3.5}deg`)
    document.querySelector('#energyValue').textContent = (0.74 + Math.sin(time * .002) * .08).toFixed(2)

    beats.forEach((beat, i) => {
      const at = Number(beat.dataset.at)
      const windowSize = i === 0 ? .115 : .105
      const active = Math.abs(progress - at) < windowSize
      beat.classList.toggle('is-active', active)
      beat.setAttribute('aria-hidden', active ? 'false' : 'true')
    })
    if (visible || !reduce) { drawField(time); drawOutro(time) }
    raf = requestAnimationFrame(update)
  }
  const observer = new IntersectionObserver(entries => { visible = entries.some(e => e.isIntersecting) })
  observer.observe(story)
  raf = requestAnimationFrame(update)

  document.querySelector('#replay').addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }))
})()
