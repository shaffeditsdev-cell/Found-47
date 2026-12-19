import { useRef } from 'react'
import { motion, useSpring } from 'framer-motion'
import { rich } from '../content/Rich.jsx'
import { useContent } from '../site/SiteContext.jsx'
import { fadeUp } from '../lib/motion.js'
import Icon from './ui/Icon.jsx'
import { Reveal, Stagger, Title } from './ui/Reveal.jsx'

const TONES = ['rose', 'light', 'navy', 'sage', 'light', 'rose']
const TILT = { stiffness: 160, damping: 18, mass: 0.5 }

function EventCard({ title, text, photo, index, onPick, sections }) {
  const ref = useRef(null)
  const rotateX = useSpring(0, TILT)
  const rotateY = useSpring(0, TILT)

  function onPointerMove(e) {
    const el = ref.current
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    el.style.setProperty('--mx', `${px * 100}%`)
    el.style.setProperty('--my', `${py * 100}%`)
    if (e.pointerType !== 'mouse') return
    rotateY.set((px - 0.5) * 7)
    rotateX.set(-(py - 0.5) * 7)
  }
  function onPointerLeave() {
    rotateX.set(0)
    rotateY.set(0)
  }

  return (
    <motion.a
      ref={ref}
      href={sections.rates ? '#calc' : '#contact'}
      className={`event tone-${TONES[index % TONES.length]} ${photo ? 'event-wide' : ''}`}
      variants={fadeUp}
      style={{ rotateX, rotateY, transformPerspective: 1100 }}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onClick={() => onPick(title)}
    >
      <span className="event-spot" aria-hidden="true" />
      <div className="event-content">
        <span className="event-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        <div>
          <h3>{title}</h3>
          <p>{text}</p>
        </div>
        <span className="event-cta">
          {sections.rates ? 'Price this event' : 'Enquire'}
          <span className="event-arrow"><Icon name="arrowUpRight" size={16} strokeWidth={2} /></span>
        </span>
      </div>
      {photo && (
        <div className="event-photo shape-arch">
          <img src={photo} alt="" loading="lazy" decoding="async" width={528} height={630} />
        </div>
      )}
    </motion.a>
  )
}

// Each card prefills the event type in the price calculator and scrolls to it
export default function Events({ onPick }) {
  const { services, sections } = useContent()
  return (
    <section id="host" className="section events" tabIndex={-1}>
      <div className="wrap">
        <div className="section-head split">
          <div>
            {services.eyebrow && <Reveal as="p" className="eyebrow">{services.eyebrow}</Reveal>}
            <Title>{rich(services.heading)}</Title>
          </div>
          {services.note && (
            <Reveal as="p" className="section-note" delay={0.2}>{services.note}</Reveal>
          )}
        </div>
        <Stagger className="bento" gap={0.09}>
          {services.items.map((item, i) => (
            <EventCard key={item.id ?? i} title={item.title} text={item.text} photo={item.image} index={i} onPick={onPick} sections={sections} />
          ))}
        </Stagger>
      </div>
    </section>
  )
}
