// The logo opens large in the middle of the title card, then shrinks into the nav as the
// visitor scrolls. It is the nav's own logo that moves, so there is nothing to swap at the end.
import { useEffect } from 'react'
import small from '../../assets/logo.png'
import large from '../../assets/logo-large.png'

// The standard logo file is too small to fill the title card, so a sharper copy stands in.
// Any other logo uploaded in the dashboard is used as it is.
export const sharpLogo = (src) => (src === small || src?.endsWith('/logo-light-6qugf5.png') ? large : src)

const clamp = (v) => Math.min(1, Math.max(0, v))
const smooth = (v) => v * v * (3 - 2 * v)

// Scroll distance, in pixels, over which the logo travels
export const flightLength = () => Math.min(420, window.innerHeight * 0.45)

// Where an element sits before any transform is applied to it or its parents
function restingBox(el) {
  let x = 0
  let y = 0
  for (let n = el; n; n = n.offsetParent) {
    x += n.offsetLeft
    y += n.offsetTop
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight }
}

export function useLogoFlight(ref, { active, menuOpen }) {
  useEffect(() => {
    const img = ref.current
    const slot = document.querySelector('.film-name')
    if (!active || !img || !slot) return
    const stage = slot.closest('.film-stage')
    const words = slot.parentElement

    function place() {
      const k = clamp(window.scrollY / flightLength())
      words.style.opacity = k ? clamp(1 - k * 3.5) : ''
      if (k === 1 || menuOpen) {
        img.style.transform = 'none'
        return
      }
      const to = restingBox(img)
      if (!to.w || !to.h) return
      const s = slot.getBoundingClientRect()
      const top = s.top - stage.getBoundingClientRect().top
      const big = Math.min(s.width / to.w, s.height / to.h)
      const scale = 1 + (big - 1) * (1 - k) ** 2 // shrinks first, then travels
      const away = 1 - smooth(k)
      const dx = (s.left + s.width / 2 - (to.x + to.w / 2)) * away
      const dy = (top + s.height / 2 - (to.y + to.h / 2)) * away
      img.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`
    }

    place()
    const ro = new ResizeObserver(place)
    ro.observe(img)
    ro.observe(slot)
    ro.observe(stage)
    window.addEventListener('scroll', place, { passive: true })
    return () => {
      ro.disconnect()
      window.removeEventListener('scroll', place)
      img.style.transform = ''
      words.style.opacity = ''
    }
  }, [ref, active, menuOpen])
}
