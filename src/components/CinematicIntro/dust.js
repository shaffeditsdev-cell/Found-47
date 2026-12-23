// A few motes drifting through the light. Small canvas, about thirty dots, one draw per frame.
export function startDust(canvas, gsap) {
  const ctx = canvas.getContext('2d')
  const W = (canvas.width = Math.round(canvas.clientWidth / 1.5))
  const H = (canvas.height = Math.round(canvas.clientHeight / 1.5))
  const motes = Array.from({ length: W < 500 ? 18 : 32 }, () => ({
    x: Math.random() * W,
    y: H * (0.15 + Math.random() * 0.7),
    r: 0.5 + Math.random() * 0.9,
    vx: 4 + Math.random() * 9,
    vy: -2 - Math.random() * 5,
    a: 0.12 + Math.random() * 0.3,
    p: Math.random() * 6.3,
  }))
  const draw = (time) => {
    ctx.clearRect(0, 0, W, H)
    for (const m of motes) {
      const near = Math.max(0, 1 - Math.abs((m.x + m.vx * time) / W - 0.5) * 1.7) // brightest in the light
      ctx.globalAlpha = m.a * near * (0.65 + 0.35 * Math.sin(time * 1.4 + m.p))
      ctx.fillStyle = '#f6f1e7'
      ctx.beginPath()
      ctx.arc(m.x + m.vx * time, m.y + m.vy * time, m.r, 0, 6.3)
      ctx.fill()
    }
  }
  const from = gsap.ticker.time
  const tick = (t) => draw(t - from)
  gsap.ticker.add(tick)
  return () => gsap.ticker.remove(tick)
}
