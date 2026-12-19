// Smooth scrolling (Lenis) plus helpers for in-page links and scroll locking.
// Touch devices keep native scrolling; reduced motion turns Lenis off entirely.
import Lenis from 'lenis'

let lenis = null
let locks = 0
const scrollListeners = new Set()

const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function initSmoothScroll() {
  if (!prefersReduced()) {
    lenis = new Lenis({ lerp: 0.11, autoRaf: true })
    lenis.on('scroll', (e) => scrollListeners.forEach((fn) => fn(e)))
    if (locks > 0) lenis.stop()
  }

  // Every in-page link goes through scrollToHash, so the fixed nav never covers a heading
  const onClick = (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
    const link = e.target.closest?.('a[href^="#"]')
    if (!link) return
    e.preventDefault()
    scrollToHash(link.getAttribute('href'))
  }
  document.addEventListener('click', onClick)

  return () => {
    document.removeEventListener('click', onClick)
    lenis?.destroy()
    lenis = null
  }
}

// Lets scroll-driven code (GSAP ScrollTrigger) stay in step with Lenis
export function addScrollListener(fn) {
  scrollListeners.add(fn)
  return () => scrollListeners.delete(fn)
}

export function scrollToHash(hash) {
  const toTop = !hash || hash === '#' || hash === '#top'
  const target = toTop ? null : document.querySelector(hash)
  if (!toTop && !target) return

  if (lenis) {
    lenis.start()
    // Lenis honours the CSS scroll-padding-top that clears the fixed nav
    lenis.scrollTo(toTop ? 0 : target, { duration: 1.4 })
  } else {
    const behavior = prefersReduced() ? 'auto' : 'smooth'
    if (toTop) window.scrollTo({ top: 0, behavior })
    else target.scrollIntoView({ behavior, block: 'start' })
  }

  // Move keyboard focus along with the scroll
  const focusTarget = toTop ? document.getElementById('top') : target
  focusTarget?.focus?.({ preventScroll: true })
  history.replaceState(null, '', toTop ? window.location.pathname + window.location.search : hash)
}

// Counted, so the preloader, menu and lightbox can each lock without unlocking the others
export function lockScroll(on) {
  locks = Math.max(0, locks + (on ? 1 : -1))
  const locked = locks > 0
  document.documentElement.classList.toggle('is-locked', locked)
  if (lenis) locked ? lenis.stop() : lenis.start()
}
