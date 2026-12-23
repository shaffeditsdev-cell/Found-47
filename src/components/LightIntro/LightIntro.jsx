// Opening animation: light sweeps across the logo in the dark, the words settle beneath it,
// then we move through the logo into the page behind. Any scroll, swipe or Escape hurries it on.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { useContent } from '../../site/SiteContext.jsx'
import { lockScroll } from '../../lib/scroll.js'
import { sharpLogo } from '../film/useLogoFlight.js'
import { startDust } from '../CinematicIntro/dust.js'
import { logoBox, settled } from '../introStage.js'
import './LightIntro.css'

// Too faint to see. Drawing a layer for the first time can freeze a frame, so every layer is
// drawn from the start, during the opening black.
const UNSEEN = 0.004
const HURRY_KEYS = ['Escape', 'ArrowDown', 'PageDown', ' ', 'End']

// onReveal: start the page's own entrance underneath. onDone: the intro is over; unmount it.
export default function LightIntro({ showSkip = true, tagline, onReveal, onDone }) {
  const { brand } = useContent()
  const logo = sharpLogo(brand.logo)
  const root = useRef(null)
  const leave = useRef(null)
  const calls = useRef({})
  useEffect(() => { calls.current = { onReveal, onDone } })

  useEffect(() => {
    lockScroll(true)
    return () => lockScroll(false)
  }, [])

  useLayoutEffect(() => {
    const el = root.current
    const html = document.documentElement
    const img = el.querySelector('.li-logo')
    let over = false
    let leaving = false
    let stopDust = () => {}

    function place() {
      const b = logoBox(img.naturalWidth ? img.naturalWidth / img.naturalHeight : 420 / 115)
      for (const k of ['left', 'top', 'width', 'height']) el.style.setProperty(`--${k}`, `${b[k]}px`)
    }
    function finish() {
      if (over) return
      over = true
      calls.current.onReveal?.()
      calls.current.onDone?.()
    }

    const ctx = gsap.context(() => {
      place()
      const tl = gsap.timeline({ paused: true, onComplete: () => whenFilmReady(() => exit(0.9)) })
        .fromTo('.li-glow', { opacity: UNSEEN }, { opacity: 0.99, duration: 1.6, ease: 'sine.out' }, 0)
        .fromTo('.li-dust', { opacity: UNSEEN }, { opacity: 0.99, duration: 1, ease: 'none' }, 0)
        .fromTo('.li-lockup', { scale: 0.93, rotationX: 16, y: 14, transformPerspective: 900 }, { scale: 1, rotationX: 0, y: 0, duration: 2.3, ease: 'power3.out' }, 0.25)
        .fromTo('.li-mark', { '--reveal': 0 }, { '--reveal': 1, duration: 1.35, ease: 'power2.inOut' }, 0.3)
        .fromTo('.li-reflect', { opacity: UNSEEN }, { opacity: 0.14, duration: 1.1, ease: 'power1.out' }, 0.9)
        .set('.li-sweep', { opacity: 1 }, 1.35)
        .fromTo('.li-sweep i', { xPercent: -130 }, { xPercent: 330, duration: 1.1, ease: 'power2.inOut', immediateRender: false }, 1.35)
        .fromTo('.li-tag', { opacity: UNSEEN, y: 8, letterSpacing: '0.7em' }, { opacity: 0.85, y: 0, letterSpacing: '0.46em', duration: 0.9, ease: 'power2.out' }, 1.6)
        // The page wakes underneath, unseen, so that it is settled when we reach it
        .call(() => calls.current.onReveal?.(), null, 1.9)
        .to({}, { duration: 0.35 }, 2.5)

      // Into the page: the logo comes towards us and dissolves over the page's own logo
      function exit(t) {
        if (over || leaving) return
        leaving = true
        tl.pause()
        calls.current.onReveal?.()
        gsap.timeline({ onComplete: finish })
          .call(() => html.classList.remove('has-intro'), null, t * 0.65) // the strip beside the scrollbar
          .to('.li-skip', { autoAlpha: 0, duration: 0.2 }, 0)
          .to('.li-tag, .li-reflect, .li-sweep', { opacity: 0, duration: t * 0.4 }, 0)
          .to('.li-lockup', { scale: 1.35, duration: t, ease: 'power2.in' }, 0)
          .to('.li-mark', { opacity: 0, duration: t * 0.6, ease: 'power1.in' }, t * 0.25)
          .to('.li-bg, .li-dust', { opacity: 0, duration: t * 0.75, ease: 'power2.inOut' }, t * 0.25)
      }
      leave.current = () => exit(0.35)

      // On slow connections, wait briefly for the first film frame
      function whenFilmReady(go) {
        const canvas = document.querySelector('.film-canvas')
        const start = performance.now()
        const check = () => {
          if (!canvas || canvas.classList.contains('is-ready') || performance.now() - start > 800) go()
          else gsap.delayedCall(0.08, check)
        }
        check()
      }

      img.decode().then(settled).then(() => {
        if (over || !el.isConnected) return
        place()
        stopDust = startDust(el.querySelector('.li-dust'), gsap)
        if (!leaving) tl.play()
      }, () => leave.current())
    }, el)

    const hurry = (e) => {
      if (e.type === 'keydown' && !HURRY_KEYS.includes(e.key)) return
      if (e.key === ' ' && e.target?.tagName === 'BUTTON') return // Space presses the Skip button itself
      leave.current()
    }
    const inputs = ['wheel', 'touchmove', 'keydown']
    html.classList.add('has-intro')
    gsap.ticker.lagSmoothing(120, 33) // a slow moment pauses the animation rather than skipping it
    document.fonts?.ready.then(() => !over && place())
    window.addEventListener('resize', place)
    inputs.forEach((n) => window.addEventListener(n, hurry, { passive: true }))
    el.focus({ preventScroll: true }) // so the first Tab lands on Skip
    return () => {
      over = true
      stopDust()
      gsap.ticker.lagSmoothing(500, 33) // GSAP's default
      html.classList.remove('has-intro')
      window.removeEventListener('resize', place)
      inputs.forEach((n) => window.removeEventListener(n, hurry))
      ctx.revert()
    }
  }, [])

  return (
    <div className="li" ref={root} tabIndex={-1} role="dialog" aria-label={`${brand.name} opening animation`}>
      <div className="li-bg"><div className="li-glow" /></div>
      <canvas className="li-dust" aria-hidden="true" />
      <div className="li-lockup">
        <div className="li-mark">
          <img className="li-logo" src={logo} alt={brand.name} />
        </div>
        <div className="li-sweep" style={{ '--logo': `url("${logo}")` }}><i /></div>
        <img className="li-reflect" src={logo} alt="" aria-hidden="true" />
        {tagline && <p className="li-tag">{tagline}</p>}
      </div>
      {showSkip && <button type="button" className="li-skip" onClick={() => leave.current?.()}>Skip intro</button>}
    </div>
  )
}
