import { useRef } from 'react'
import { motion, useScroll, useSpring, useTransform } from 'framer-motion'
import { rich } from '../content/Rich.jsx'
import { useContent } from '../site/SiteContext.jsx'
import { EASE, EASE_IN_OUT } from '../lib/motion.js'
import Button from './ui/Button.jsx'
import Counter from './ui/Counter.jsx'
import Icon from './ui/Icon.jsx'
import { Title } from './ui/Reveal.jsx'

const TILT = { stiffness: 90, damping: 20, mass: 0.6 }

// "1,300" counts up to 1,300; "1 to 8" keeps "1 to " and counts the 8; text stays text
export function StatValue({ value, play, margin }) {
  const m = String(value).match(/^(.*?)(\d[\d,]*)(\D*)$/)
  if (!m) return value
  const n = Number(m[2].replace(/,/g, ''))
  const from = m[1] ? Math.min(1, n) : 0
  return (
    <>
      {m[1]}
      <Counter value={n} from={from} play={play} duration={n > 100 ? 2 : 1.4} margin={margin} />
      {m[3]}
    </>
  )
}

export default function Hero({ ready }) {
  const { hero, brand, sections } = useContent()
  const ref = useRef(null)
  const media = hero.media ?? {}
  const bg = hero.background ?? {}

  // Layers drift at different speeds as the hero scrolls away
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const copyY = useTransform(scrollYProgress, [0, 1], ['0%', '24%'])
  const copyOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0])
  const photoY = useTransform(scrollYProgress, [0, 1], ['0%', '14%'])
  const orbitY = useTransform(scrollYProgress, [0, 1], ['0%', '-70%'])

  // Gentle 3D tilt of the photo stack toward the mouse
  const rotateX = useSpring(0, TILT)
  const rotateY = useSpring(0, TILT)
  function onPointerMove(e) {
    if (e.pointerType !== 'mouse') return
    const r = ref.current.getBoundingClientRect()
    rotateY.set(((e.clientX - r.left) / r.width - 0.5) * 12)
    rotateX.set(-((e.clientY - r.top) / r.height - 0.5) * 8)
  }
  function onPointerLeave() {
    rotateX.set(0)
    rotateY.set(0)
  }

  const fade = (delay) => ({
    initial: { opacity: 0, y: 24 },
    animate: ready ? { opacity: 1, y: 0 } : {},
    transition: { duration: 1, ease: EASE, delay },
  })

  return (
    <header className="hero" id="top" tabIndex={-1} ref={ref} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
      <div className="hero-bg" aria-hidden="true">
        <span className="orb orb-1" />
        <span className="orb orb-2" />
        <span className="orb orb-3" />
        <div className="hero-floor"><div className="hero-floor-tiles" /></div>
        {bg.type === 'image' && bg.url && (
          <img className="hero-backdrop" src={bg.url} alt="" style={{ opacity: bg.opacity ?? 0.35 }} />
        )}
        {bg.type === 'video' && bg.url && (
          <video className="hero-backdrop" src={bg.url} autoPlay muted loop playsInline style={{ opacity: bg.opacity ?? 0.35 }} />
        )}
      </div>

      <div className="wrap hero-grid">
        <motion.div className="hero-copy" style={{ y: copyY, opacity: copyOpacity }}>
          {hero.eyebrow && <motion.p className="eyebrow" {...fade(0.05)}>{hero.eyebrow}</motion.p>}
          <Title as="h1" play={ready} delay={0.15}>{rich(hero.heading)}</Title>
          {hero.description && <motion.p className="hero-lead" {...fade(0.55)}>{hero.description}</motion.p>}
          <motion.div className="actions" {...fade(0.7)}>
            {sections.rates ? (
              <Button href="#calc" variant="light">Check your date</Button>
            ) : sections.contact && (
              <Button href="#contact" variant="light">Enquire now</Button>
            )}
            {sections.gallery && <Button href="#tour" variant="ghost-light" icon="arrowDown">Take a tour</Button>}
          </motion.div>
          {hero.stats?.length > 0 && (
            <motion.div className="stats" {...fade(0.85)}>
              {hero.stats.map((st, i) => (
                <div key={i}><b><StatValue value={st.value} play={ready} /></b><span>{st.label}</span></div>
              ))}
            </motion.div>
          )}
        </motion.div>

        <div className="hero-visual">
          <motion.div className="hero-stage" style={{ rotateX, rotateY }}>
            <span className="arch-outline" aria-hidden="true" />
            <motion.div
              className="arch shape-arch"
              initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
              animate={ready ? { clipPath: 'inset(0% 0% 0% 0%)' } : {}}
              transition={{ duration: 1.4, ease: EASE_IN_OUT, delay: 0.25 }}
            >
              {media.type === 'video' ? (
                <motion.video
                  src={media.url}
                  poster={media.poster || undefined}
                  aria-label={media.alt || undefined}
                  autoPlay
                  muted
                  loop
                  playsInline
                  width={528}
                  height={630}
                  style={{ y: photoY }}
                  initial={{ scale: 1.45 }}
                  animate={ready ? { scale: 1.18 } : {}}
                  transition={{ duration: 1.8, ease: EASE, delay: 0.25 }}
                />
              ) : (
                <motion.img
                  src={media.url}
                  alt={media.alt ?? ''}
                  width={528}
                  height={630}
                  fetchPriority="high"
                  style={{ y: photoY }}
                  initial={{ scale: 1.45 }}
                  animate={ready ? { scale: 1.18 } : {}}
                  transition={{ duration: 1.8, ease: EASE, delay: 0.25 }}
                />
              )}
            </motion.div>

            {hero.accentImage && <motion.div
              className="hero-orbit"
              style={{ y: orbitY, z: 70 }}
              initial={{ scale: 0, opacity: 0 }}
              animate={ready ? { scale: 1, opacity: 1 } : {}}
              transition={{ duration: 1.1, ease: EASE, delay: 0.9 }}
            >
              <img src={hero.accentImage} alt="" width={528} height={630} />
            </motion.div>}

            <motion.div
              className="hero-badge"
              style={{ z: 110 }}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={ready ? { opacity: 1, scale: 1 } : {}}
              transition={{ duration: 1, ease: EASE, delay: 1.1 }}
              aria-hidden="true"
            >
              <svg className="badge-ring" viewBox="0 0 120 120">
                <defs>
                  <path id="badge-path" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
                </defs>
                <text>
                  <textPath href="#badge-path" textLength="272">{badgeText(brand.tagline)}</textPath>
                </text>
              </svg>
              <Icon name="sparkle" size={22} strokeWidth={1.2} />
            </motion.div>
          </motion.div>
        </div>
      </div>

      <motion.a href={sections.services ? '#host' : '#main'} className="scroll-cue" {...fade(1.2)}>
        <span>Scroll</span>
        <i aria-hidden="true" />
      </motion.a>
    </header>
  )
}

// "Create. Connect. Curate." -> "CREATE · CONNECT · CURATE ·" for the circular badge
function badgeText(tagline) {
  const words = String(tagline || 'Create. Connect. Curate.').split(/[.·,!]+/).map((w) => w.trim()).filter(Boolean)
  return words.map((w) => w.toUpperCase() + ' ·').join(' ')
}
