import { useCallback, useEffect, useMemo, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import Nav from './components/Nav.jsx'
import Hero from './components/Hero.jsx'
import Marquee from './components/Marquee.jsx'
import About from './components/About.jsx'
import Events from './components/Events.jsx'
import Venues from './components/Venues.jsx'
import Tour from './components/Tour.jsx'
import Rates from './components/Rates.jsx'
import Offers from './components/Offers.jsx'
import Steps from './components/Steps.jsx'
import Rules from './components/Rules.jsx'
import Testimonials from './components/Testimonials.jsx'
import Contact from './components/Contact.jsx'
import Footer from './components/Footer.jsx'
import FloatingCta from './components/FloatingCta.jsx'
import FoundIntro from './components/FoundIntro/FoundIntro.jsx'
import LogoIntro from './components/LogoIntro.jsx'
import PreviewBar from './components/PreviewBar.jsx'
import Cursor from './components/ui/Cursor.jsx'
import { liveOffers } from './content/utils.js'
import { initSmoothScroll, lockScroll, scrollToHash } from './lib/scroll.js'
import { applyBrand, applySeo } from './site/applyBrand.js'
import { SiteProvider } from './site/SiteContext.jsx'

const SEEN_KEY = 'found47-intro-seen'

function shouldPlayIntro(intro, isPreview) {
  if (!intro.enabled || isPreview) return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  if (!intro.oncePerSession) return true
  try {
    return sessionStorage.getItem(SEEN_KEY) !== '1'
  } catch {
    return true
  }
}

// Which sections are switched on and actually have something to show
function visibleSections(c) {
  const on = c.sections
  return {
    marquee: on.marquee && c.services.items.length > 0,
    about: on.about && Boolean(c.about.heading || c.about.body),
    services: on.services && c.services.items.length > 0,
    venues: on.venues && c.venues.items.length > 0,
    gallery: on.gallery && c.gallery.items.length > 0,
    rates: on.rates,
    offers: on.offers && liveOffers(c.offers.items).length > 0,
    steps: on.steps && c.steps.items.length > 0,
    rules: on.rules,
    testimonials: on.testimonials && c.testimonials.items.length > 0,
    contact: on.contact,
  }
}

export default function App({ site }) {
  const { content, mode } = site
  const isPreview = mode.startsWith('preview')
  const [introStyle] = useState(() => (shouldPlayIntro(content.intro, isPreview) ? content.intro.style : null))
  const [ready, setReady] = useState(!introStyle)
  const [eventType, setEventType] = useState(content.services.items[0]?.title ?? '')
  const [enquiry, setEnquiry] = useState(null) // prefill for the contact form
  const onIntroDone = useCallback(() => setReady(true), [])
  const show = useMemo(() => visibleSections(content), [content])

  useEffect(() => {
    applyBrand(content)
    applySeo(content)
  }, [content])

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
      if (!cancelled && window.location.hash.length > 1) scrollToHash(window.location.hash)
    })
    return () => {
      cancelled = true
    }
  }, [ready])

  const enquire = useCallback((prefill) => {
    setEnquiry({ ...prefill, at: Date.now() })
    scrollToHash('#contact')
  }, [])

  return (
    <SiteProvider value={site}>
      <MotionConfig reducedMotion="user">
        {introStyle === 'signature' && (
          <FoundIntro oncePerSession={false} showSkip={content.intro.showSkip} onExit={onIntroDone} onDone={onIntroDone} />
        )}
        {introStyle === 'logo' && <LogoIntro onExit={onIntroDone} />}
        <a className="skip" href="#main">Skip to content</a>
        <Cursor />
        <Nav ready={ready} show={show} />
        <main id="main">
          <Hero ready={ready} />
          {show.marquee && <Marquee />}
          {show.about && <About />}
          {show.services && <Events onPick={setEventType} />}
          {show.venues && <Venues onEnquire={enquire} />}
          {show.gallery && <Tour />}
          {show.rates && <Rates eventType={eventType} setEventType={setEventType} />}
          {show.offers && <Offers onEnquire={enquire} />}
          {show.steps && <Steps />}
          {show.rules && <Rules />}
          {show.testimonials && <Testimonials />}
          {show.contact && <Contact prefill={enquiry} />}
        </main>
        <Footer show={show} />
        {show.rates && <FloatingCta />}
        {isPreview && <PreviewBar />}
      </MotionConfig>
    </SiteProvider>
  )
}
