import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { PHOTOS } from '../data.js'
import { EASE, VIEWPORT } from '../lib/motion.js'
import { addScrollListener } from '../lib/scroll.js'
import Lightbox from './Lightbox.jsx'
import { Reveal, Title } from './ui/Reveal.jsx'

const PINNED = '(min-width: 861px) and (prefers-reduced-motion: no-preference)'

// Pins the section and moves the photo track sideways with the scroll.
// Returns the undo for gsap.matchMedia to call when the layout no longer applies.
function pinGallery(gsap, { section, pin, track, bar }) {
  section.classList.add('is-pinned')
  const distance = () => Math.max(0, track.scrollWidth - pin.clientWidth)

  const travel = gsap.to(track, {
    x: () => -distance(),
    ease: 'none',
    scrollTrigger: {
      trigger: pin,
      start: 'top top',
      end: () => `+=${distance()}`,
      pin: true,
      scrub: 0.8,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => gsap.set(bar, { scaleX: self.progress }),
    },
  })

  // Each photo slides inside its frame for depth
  gsap.utils.toArray('.shot-par', track).forEach((el) => {
    gsap.fromTo(el, { xPercent: -7 }, {
      xPercent: 7,
      ease: 'none',
      scrollTrigger: {
        trigger: el.closest('.shot'),
        containerAnimation: travel,
        start: 'left right',
        end: 'right left',
        scrub: true,
      },
    })
  })

  return () => section.classList.remove('is-pinned')
}

// Desktop: the section pins and the photos travel sideways as you scroll down.
// Touch, small screens and reduced motion get a native swipe row instead.
export default function Tour() {
  const [open, setOpen] = useState(null) // index of the enlarged photo
  const sectionRef = useRef(null)
  const pinRef = useRef(null)
  const trackRef = useRef(null)
  const barRef = useRef(null)

  useEffect(() => {
    const mq = window.matchMedia(PINNED)
    let mm = null
    let cancelled = false
    let stopListening = null

    // GSAP is only downloaded when the pinned layout applies (now or after a resize)
    async function setup() {
      if (mm || !mq.matches) return
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
      if (cancelled || mm) return
      gsap.registerPlugin(ScrollTrigger)
      stopListening = addScrollListener(ScrollTrigger.update)
      mm = gsap.matchMedia()
      mm.add(PINNED, () => pinGallery(gsap, {
        section: sectionRef.current,
        pin: pinRef.current,
        track: trackRef.current,
        bar: barRef.current,
      }))
      document.fonts?.ready.then(() => !cancelled && ScrollTrigger.refresh())
    }

    setup()
    mq.addEventListener('change', setup)
    return () => {
      cancelled = true
      mq.removeEventListener('change', setup)
      stopListening?.()
      mm?.revert()
    }
  }, [])

  return (
    <section className="section tour" id="tour" tabIndex={-1} ref={sectionRef}>
      <div className="tour-pin" ref={pinRef}>
        <div className="tour-track" ref={trackRef}>
          <div className="tour-intro">
            <Reveal as="p" className="eyebrow">Take a tour</Reveal>
            <Title>Take a <em>look around.</em></Title>
            <Reveal as="p" className="tour-note" delay={0.15}>Tap any photo to see it larger.</Reveal>
            <div className="tour-progress" aria-hidden="true"><span ref={barRef} /></div>
          </div>

          <ul className="tour-shots">
            {PHOTOS.map(([src, caption, alt], i) => (
              <li className="shot" key={caption}>
                <button type="button" onClick={() => setOpen(i)} data-cursor="View">
                  <motion.span
                    className="shot-media"
                    initial={{ clipPath: 'inset(12% 12% 12% 12%)', opacity: 0 }}
                    whileInView={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }}
                    viewport={VIEWPORT}
                    transition={{ duration: 1.2, ease: EASE }}
                  >
                    <span className="shot-par">
                      <img src={src} alt={alt} loading="lazy" decoding="async" width={528} height={630} />
                    </span>
                  </motion.span>
                  <span className="shot-caption">
                    <i>{String(i + 1).padStart(2, '0')}</i>
                    {caption}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Lightbox photos={PHOTOS} index={open} setIndex={setOpen} />
    </section>
  )
}
