// Draws the scroll film on one fixed canvas. Frames are pre-cut images rather than a
// seeked <video>, because seeking stutters (badly on iOS) and cannot run backwards smoothly.
//
// Loading: a sparse pass first (every 8th frame), then the gaps, nearest clip first, so the
// film is scrubbable almost at once. Decoding: only frames around the playhead stay in memory.
import { CLIPS, SHOTS } from './timeline.js'

const BASE = `${import.meta.env.BASE_URL}film`
const STRIDES = [8, 4, 2, 1]
const PARALLEL = 6
const PAPER = '#f7f7f7'
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (v) => v * v * (3 - 2 * v)
const url = (set, clip, i) => `${BASE}/${set}/${clip}/${String(i + 1).padStart(3, '0')}.webp`

export function createPlayer(canvas, { onFail }) {
  const ctx = canvas.getContext('2d', { alpha: false })
  const saveData = Boolean(navigator.connection?.saveData)
  let set = null // 'd' or 'm'
  let blobs, bitmaps, decoding, queue, active, abort
  let raf = 0
  let last = 0
  let source = null // element driving the film right now
  let playhead = 0
  let direction = 1
  let started = false
  let dead = false

  /* ---------- loading ---------- */
  function open(nextSet) {
    release()
    set = nextSet
    blobs = new Map()
    bitmaps = new Map() // insertion order = least recently used first
    decoding = new Set()
    active = 0
    abort = new AbortController()
    queue = []
    for (const stride of saveData ? STRIDES.slice(0, 2) : STRIDES) {
      for (const [clip, { frames }] of Object.entries(CLIPS)) {
        for (let i = 0; i < frames; i += stride) {
          if (stride === 8 || i % (stride * 2)) queue.push({ clip, i, stride })
        }
      }
    }
    // The opening frame goes first and alone: it is the poster, and tells us the film exists
    const { signal } = abort
    load({ clip: 'tour', i: 0 }, signal)
      .then(() => decode('tour', 0))
      .then(() => { for (let n = 0; n < PARALLEL; n++) pump() })
      .catch(() => { if (!signal.aborted && !dead) onFail?.() })
  }

  function release() {
    abort?.abort()
    bitmaps?.forEach((b) => b.close())
  }

  async function load({ clip, i }, signal) {
    const res = await fetch(url(set, clip, i), { signal })
    if (!res.ok || !/image/.test(res.headers.get('content-type') ?? 'image')) throw new Error('Film frame missing')
    blobs.set(`${clip}:${i}`, await res.blob())
  }

  // Next job: coarse frames before fine ones, and clips near the playhead before distant ones
  function nextJob() {
    const order = Object.keys(CLIPS)
    const here = Math.max(0, order.indexOf(currentClip()))
    let best = -1
    let score = Infinity
    queue.forEach((job, n) => {
      const away = order.indexOf(job.clip) - here
      const s = (away < 0 ? -away + 1 : away) * 10 - job.stride * (away === 0 || away === 1 ? 4 : 1)
      if (s < score) { score = s; best = n }
    })
    return best < 0 ? null : queue.splice(best, 1)[0]
  }

  function pump() {
    const { signal } = abort
    if (signal.aborted || active >= PARALLEL) return
    const job = nextJob()
    if (!job) return
    if (blobs.has(`${job.clip}:${job.i}`)) return pump()
    active++
    load(job, signal)
      .then(wake, () => {}) // a lost frame is covered by its neighbours
      .finally(() => { if (!signal.aborted) { active--; pump() } })
  }

  /* ---------- decoding ---------- */
  async function decode(clip, i) {
    const key = `${clip}:${i}`
    const blob = blobs.get(key)
    if (!blob || bitmaps.has(key) || decoding.has(key)) return
    const mine = bitmaps
    decoding.add(key)
    try {
      const bmp = await createImageBitmap(blob)
      if (mine !== bitmaps || dead) return bmp.close()
      bitmaps.set(key, bmp)
      const cap = set === 'm' ? 24 : 36
      while (bitmaps.size > cap) {
        const [old, b] = bitmaps.entries().next().value
        bitmaps.delete(old)
        b.close()
      }
      wake()
    } finally {
      if (mine === bitmaps) decoding.delete(key)
    }
  }

  function nearest(map, clip, i) {
    const { frames } = CLIPS[clip]
    for (let d = 0; d < frames; d++) {
      if (map.has(`${clip}:${i - d}`)) return i - d
      if (map.has(`${clip}:${i + d}`)) return i + d
    }
    return -1
  }

  function frame(clip, i) {
    const want = nearest(blobs, clip, i)
    if (want >= 0) decode(clip, want).catch(() => {})
    const have = nearest(bitmaps, clip, i)
    if (have < 0) return null
    const key = `${clip}:${have}`
    const bmp = bitmaps.get(key)
    bitmaps.delete(key) // mark as recently used
    bitmaps.set(key, bmp)
    return bmp
  }

  function prefetch(clip, i) {
    for (let d = 1; d <= 8; d++) {
      decode(clip, i + d * direction).catch(() => {})
      if (d <= 3) decode(clip, i - d * direction).catch(() => {})
    }
  }

  /* ---------- where are we? ---------- */
  function locate() {
    const vh = window.innerHeight
    for (const el of document.querySelectorAll('[data-film]')) {
      const r = el.getBoundingClientRect()
      if (r.bottom <= 0 || r.top >= vh) continue
      const p = el.dataset.film === 'main' ? -r.top / Math.max(1, r.height - vh) : (vh - r.top) / (r.height + vh)
      return { el, p: clamp(p) }
    }
    return null
  }

  function layers(el, p) {
    if (el.dataset.film !== 'main') return [{ clip: el.dataset.film, t: p, light: 1 }]
    const out = []
    SHOTS.forEach((s, n) => {
      if (p < s.from || p > s.to) return
      const prev = SHOTS[n - 1]
      const next = SHOTS[n + 1]
      // Fade out over the first half of an overlap, in over the second: never two rooms at once
      let light = 1
      if (prev && p < prev.to) light = clamp(((p - s.from) / (prev.to - s.from)) * 2 - 1)
      if (next && p > next.from) light = clamp(1 - ((p - next.from) / (s.to - next.from)) * 2)
      out.push({ clip: s.clip, t: (p - s.from) / (s.to - s.from), light: smooth(light) })
    })
    return out
  }

  function currentClip() {
    return source ? layers(source, playhead).at(-1)?.clip ?? 'tour' : 'tour'
  }

  /* ---------- drawing ---------- */
  function paint(bmp, alpha, zoom, focus) {
    const { width: W, height: H } = canvas
    const s = Math.max(W / bmp.width, H / bmp.height) * zoom
    const w = bmp.width * s
    const h = bmp.height * s
    ctx.globalAlpha = alpha
    ctx.drawImage(bmp, (W - w) * (set === 'm' ? 0.5 : focus), (H - h) / 2, w, h)
  }

  function draw() {
    let drew = false
    const shots = layers(source, playhead)
    for (const { clip, t } of shots) prefetch(clip, Math.round(t * (CLIPS[clip].frames - 1)))
    // Only the brighter of two overlapping shots is drawn
    for (const { clip, t, light } of shots.sort((x, y) => y.light - x.light).slice(0, 1)) {
      const { frames, focus } = CLIPS[clip]
      // One whole frame at a time: blending neighbours would double every pencil line
      const i = Math.round(t * (frames - 1))
      const zoom = 1 + (1 - light) * 0.04 // the camera move is in the frames; only cuts add a push
      const a = frame(clip, i)
      if (!a) continue
      paint(a, 1, zoom, focus)
      drew = true
      if (light < 1) {
        ctx.globalAlpha = (1 - light) * 0.84 // never fully blank, in case someone stops here
        ctx.fillStyle = PAPER
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }
    }
    if (drew && !started) {
      started = true
      canvas.classList.add('is-ready')
    }
  }

  function tick(now) {
    raf = 0
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
    last = now
    const at = locate()
    canvas.style.visibility = at ? 'visible' : 'hidden'
    if (!at) { source = null; return }
    if (at.el !== source) { source = at.el; playhead = at.p }
    const gap = at.p - playhead
    if (Math.abs(gap) > 1e-5) direction = gap > 0 ? 1 : -1
    // Long jumps (nav links) snap; normal scrolling glides
    playhead = Math.abs(gap) > 0.3 ? at.p : playhead + gap * (1 - Math.exp(-dt * 11))
    const settled = Math.abs(at.p - playhead) < 0.0004
    if (settled) playhead = at.p
    draw()
    if (!settled) wake()
  }

  function wake() {
    if (!raf && !dead) raf = requestAnimationFrame(tick)
  }

  /* ---------- sizing ---------- */
  function resize() {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    const next = w / h < 0.85 ? 'm' : 'd'
    if (next !== set) open(next)
    // No sharper than the frames themselves: extra pixels would only cost battery
    const scale = Math.min(window.devicePixelRatio || 1, Math.max(1, (next === 'm' ? 720 : 1920) / w))
    const W = Math.round(w * scale)
    const H = Math.round(h * scale)
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W
      canvas.height = H
      ctx.imageSmoothingQuality = 'high'
    }
    wake()
  }

  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  window.addEventListener('scroll', wake, { passive: true })
  window.addEventListener('resize', wake)

  return () => {
    dead = true
    cancelAnimationFrame(raf)
    ro.disconnect()
    window.removeEventListener('scroll', wake)
    window.removeEventListener('resize', wake)
    release()
  }
}
