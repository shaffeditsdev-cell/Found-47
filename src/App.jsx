import { useCallback, useEffect, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import Nav from './components/Nav.jsx'
import Hero from './components/Hero.jsx'
import Marquee from './components/Marquee.jsx'
import Events from './components/Events.jsx'
import Tour from './components/Tour.jsx'
import Rates from './components/Rates.jsx'
import Steps from './components/Steps.jsx'
import Rules from './components/Rules.jsx'
import Testimonials from './components/Testimonials.jsx'
import Footer from './components/Footer.jsx'
import FloatingCta from './components/FloatingCta.jsx'
import FoundIntro from './components/FoundIntro/FoundIntro.jsx'
import Cursor from './components/ui/Cursor.jsx'
import { EVENTS } from './data.js'
import { initSmoothScroll, lockScroll, scrollToHash } from './lib/scroll.js'

const SEEN_KEY = 'found47-intro-seen'

// The intro plays once per session and never for reduced-motion users
function introSeen() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true
  try {
    return sessionStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export default function App() {
  const [showIntro] = useState(() => !introSeen())
  const [ready, setReady] = useState(!showIntro)
  const [eventType, setEventType] = useState(EVENTS[0][0])
  const onIntroDone = useCallback(() => setReady(true), [])

  useEffect(() => initSmoothScroll(), [])

  // Keep the page still behind the intro (Lenis ignores the intro's own body lock)
  useEffect(() => {
    if (ready) return
    lockScroll(true)
    return () => lockScroll(false)
  }, [ready])

  useEffect(() => {
    if (!ready) return
    try {
      sessionStorage.setItem(SEEN_KEY, '1')
    } catch { /* storage can be blocked; the intro just plays again */ }

    // Once fonts settle the layout, honour a #section in the URL
    let cancelled = false
    ;(document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (cancelled) return
      if (window.location.hash.length > 1) scrollToHash(window.location.hash)
    })
    return () => {
      cancelled = true
    }
  }, [ready])

  return (
    <MotionConfig reducedMotion="user">
      {showIntro && <FoundIntro oncePerSession={false} onExit={onIntroDone} onDone={onIntroDone} />}
      <a className="skip" href="#host">Skip to content</a>
      <Cursor />
      <Nav ready={ready} />
      <main>
        <Hero ready={ready} />
        <Marquee />
        <Events onPick={setEventType} />
        <Tour />
        <Rates eventType={eventType} setEventType={setEventType} />
        <Steps />
        <Rules />
        <Testimonials />
      </main>
      <Footer />
      <FloatingCta />
    </MotionConfig>
  )
}
