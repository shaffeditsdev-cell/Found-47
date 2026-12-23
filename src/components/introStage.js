// Shared by the opening animations

// The logo's box: the title card's logo space when the film is on, else the middle of the screen
export function logoBox(ratio) {
  const slot = document.querySelector('.film-name')?.getBoundingClientRect()
  if (slot?.width) {
    const w = Math.min(slot.width, slot.height * ratio)
    const h = w / ratio
    return { left: slot.left + (slot.width - w) / 2, top: slot.top + (slot.height - h) / 2, width: w, height: h }
  }
  const w = Math.min(660, window.innerWidth * 0.76)
  const h = w / ratio
  return { left: (document.documentElement.clientWidth - w) / 2, top: (window.innerHeight - h) / 2, width: w, height: h }
}

// Resolves once the film's first frame is up and the browser is drawing steadily, or after 0.8s.
// That work happens in the opening black, where it can't interrupt the reveal.
export function settled() {
  return new Promise((resolve) => {
    const start = performance.now()
    let last = start
    let good = 0
    const tick = (now) => {
      const canvas = document.querySelector('.film-canvas')
      const film = !canvas || canvas.classList.contains('is-ready')
      good = film && now - last < 40 ? good + 1 : 0
      last = now
      if (good >= 4 || now - start > 800) resolve()
      else requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}
