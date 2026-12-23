// Opening animation: light finds the logo in the dark, then the darkness parts like a pair of
// doors onto the scroll film. The logo already sits exactly where the page's own logo is, so it
// simply turns from cream to ink along the moving edge.
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { useContent } from '../../site/SiteContext.jsx'
import { lockScroll } from '../../lib/scroll.js'
import { sharpLogo } from '../film/useLogoFlight.js'
import { startDust } from './dust.js'
import { logoBox, settled } from '../introStage.js'
import './CinematicIntro.css'

const OPEN_AT = 2.5 // seconds: when the doors part
// Too faint to see, but enough to make the browser prepare each layer during the opening black.
// Drawing something for the first time can freeze a frame, so nothing starts at a true zero.
const UNSEEN = 0.004
const MAX_HOLD = 0.9 // extra wait, at most, for the first film frame on slow connections

// onReveal: start the page's own entrance underneath. onDone: the intro is over; unmount it.
export default function CinematicIntro({ showSkip = true, onReveal, onDone }) {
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
    const $ = (s) => el.querySelector(s)
    const img = $('.ci-logo img')
    const canvas = () => document.querySelector('.film-canvas')
    let finished = false
    let stopDust = () => {}

    function place() {
      const ratio = img.naturalWidth ? img.naturalWidth / img.naturalHeight : 420 / 115
      sit(logoBox(ratio))
    }
    function sit(b) {
      for (const k of ['left', 'top', 'width', 'height']) el.style.setProperty(`--${k}`, `${b[k]}px`)
    }
    function finish() {
      if (finished) return
      finished = true
      calls.current.onReveal?.()
      calls.current.onDone?.()
    }

    const ctx = gsap.context(() => {
      place()
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
      tl
        // Light arrives
        .fromTo('.ci-glow', { opacity: UNSEEN, scale: 0.7 }, { opacity: 1, scale: 1, duration: 1.8, ease: 'sine.out' }, 0)
        .fromTo('.ci-dust', { opacity: UNSEEN }, { opacity: 1, duration: 1.2, ease: 'none' }, 0.1)
        // It sweeps across; the logo appears in its wake, turning gently to face us
        .fromTo('.ci-beam', { xPercent: -160, opacity: 0 }, { xPercent: 160, duration: 1.6, ease: 'power2.inOut' }, 0.2)
        .to('.ci-beam', { opacity: 1, duration: 0.5, ease: 'none' }, 0.2)
        .to('.ci-beam', { opacity: 0, duration: 0.5, ease: 'none' }, 1.25)
        .fromTo('.ci-stage', { '--sweep': 0 }, { '--sweep': 1, duration: 1.6, ease: 'power2.inOut' }, 0.2)
        .fromTo('.ci-tilt', { rotationY: -16, rotationX: 7, z: -160 }, { rotationY: 0, rotationX: 0, z: 0, duration: 2.1 }, 0.2)
        .fromTo('.ci-reflection', { opacity: UNSEEN }, { opacity: 0.17, duration: 1.1, ease: 'sine.out' }, 0.9)
        // Name and tagline
        .fromTo('.ci-rule', { scaleX: 0 }, { scaleX: 1, duration: 0.6 }, 1)
        .fromTo('.ci-words > *', { opacity: UNSEEN, y: 10 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.12 }, 1.05)
        // The page wakes underneath, unseen, so that it is settled when the doors part
        .call(() => calls.current.onReveal?.(), null, 1.6)
        .set('.ci-door img', { opacity: 1 }, OPEN_AT - 0.4)
        .to('.ci-words, .ci-rule, .ci-reflection, .ci-dust, .ci-glow', { opacity: 0, duration: 0.35, ease: 'power1.in' }, OPEN_AT - 0.35)
        .addLabel('hold', OPEN_AT)
        .call(() => hold(), null, OPEN_AT)

      const open = gsap.timeline({ paused: true, onComplete: finish })
      open
        .call(() => { align(); el.classList.add('is-open'); document.documentElement.classList.remove('has-intro') }, null, 0.001)
        .fromTo('.ci-edge', { scaleY: 0, opacity: 1, immediateRender: false }, { scaleY: 1, duration: 0.3, ease: 'power2.out' }, 0)
        // Each door slides away while its contents slide back by the same amount, so the logo stays put
        .to('.ci-door.is-left', { xPercent: -100, duration: 0.95, ease: 'power3.inOut' }, 0.12)
        .to('.ci-door.is-left > div', { xPercent: 50, duration: 0.95, ease: 'power3.inOut' }, 0.12)
        .to('.ci-door.is-right', { xPercent: 100, duration: 0.95, ease: 'power3.inOut' }, 0.12)
        .to('.ci-door.is-right > div', { xPercent: -50, duration: 0.95, ease: 'power3.inOut' }, 0.12)
        .to('.ci-edge.is-left', { x: () => -window.innerWidth / 2, duration: 0.95, ease: 'power3.inOut' }, 0.12)
        .to('.ci-edge.is-right', { x: () => window.innerWidth / 2, duration: 0.95, ease: 'power3.inOut' }, 0.12)
        .to('.ci-edge', { opacity: 0, duration: 0.45, ease: 'none' }, 0.7)
        .to('.ci-skip', { opacity: 0, duration: 0.2 }, 0)
      // The film settles back as if we had just stopped moving (wide screens; phones do without)
      open.add(() => {
        const c = canvas()
        if (c && window.innerWidth > 860) gsap.fromTo(c, { scale: 1.1 }, { scale: 1, duration: 1.5, ease: 'power3.out', clearProps: 'transform' })
      }, 0.12)

      // Match the page's real logo to the pixel, or let ours go if the page has no large logo
      function align() {
        const real = document.querySelector('.film-name') && document.querySelector('.nav-logo img')?.getBoundingClientRect()
        if (real?.width > 180) sit(real)
        else gsap.to('.ci-door img', { opacity: 0, duration: 0.4 })
      }

      function hold() {
        const c = canvas()
        const since = performance.now()
        const check = () => {
          if (finished) return
          if (!c || c.classList.contains('is-ready') || performance.now() - since > MAX_HOLD * 1000) open.play()
          else gsap.delayedCall(0.05, check)
        }
        check()
      }

      leave.current = () => {
        if (finished || open.time() > 0) return
        tl.pause()
        calls.current.onReveal?.()
        gsap.to(el, { opacity: 0, duration: 0.45, ease: 'power1.inOut', onComplete: finish })
      }

      // Begin once the logo can be drawn. If it can't be, don't keep anyone waiting.
      img.decode().then(settled).then(() => {
        if (finished || !el.isConnected) return
        place()
        stopDust = startDust($('.ci-dust'), gsap)
        tl.play()
      }, () => leave.current())
    }, el)

    gsap.ticker.lagSmoothing(120, 33) // a slow moment pauses the animation rather than skipping it
    document.fonts?.ready.then(() => !finished && place())
    const onKey = (e) => e.key === 'Escape' && leave.current()
    window.addEventListener('resize', place)
    window.addEventListener('keydown', onKey)
    el.focus({ preventScroll: true }) // so the first Tab lands on Skip
    const html = document.documentElement
    html.classList.add('has-intro')
    return () => {
      finished = true
      stopDust()
      gsap.ticker.lagSmoothing(500, 33) // GSAP's default
      window.removeEventListener('resize', place)
      window.removeEventListener('keydown', onKey)
      html.classList.remove('has-intro')
      ctx.revert()
    }
  }, [])

  const skip = useCallback(() => leave.current?.(), [])

  return (
    <div className="ci" ref={root} tabIndex={-1} role="dialog" aria-label={`${brand.name} opening animation`}>
      {['left', 'right'].map((side) => (
        <div key={side} className={`ci-door is-${side}`} aria-hidden="true"><div><img src={logo} alt="" /></div></div>
      ))}
      <div className="ci-scene">
        <div className="ci-glow" />
        <div className="ci-beam" />
        <canvas className="ci-dust" aria-hidden="true" />
        <div className="ci-stage" style={{ '--logo': `url("${logo}")` }}>
          <div className="ci-tilt">
            <div className="ci-logo"><img src={logo} alt={brand.name} /></div>
            <div className="ci-light" />
            <div className="ci-reflection" aria-hidden="true"><img src={logo} alt="" /></div>
          </div>
          <div className="ci-caption">
            <span className="ci-rule" />
            <div className="ci-words">
              <p className="ci-name">{brand.name}</p>
              {brand.tagline && <p className="ci-tagline">{brand.tagline}</p>}
            </div>
          </div>
        </div>
      </div>
      <i className="ci-edge is-left" />
      <i className="ci-edge is-right" />
      {showSkip && <button type="button" className="ci-skip" onClick={skip}>Skip intro</button>}
    </div>
  )
}
