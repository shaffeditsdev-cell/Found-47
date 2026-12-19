import { useRef } from 'react'
import { motion, useSpring } from 'framer-motion'
import { EVENTS } from '../data.js'
import { fadeUp } from '../lib/motion.js'
import Icon from './ui/Icon.jsx'
import { Reveal, Stagger, Title } from './ui/Reveal.jsx'

const TONES = ['rose', 'light', 'navy', 'sage', 'light', 'rose']
const TILT = { stiffness: 160, damping: 18, mass: 0.5 }

function EventCard({ title, text, photo, index, onPick }) {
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
      href="#calc"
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
          Price this event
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
  return (
    <section id="host" className="section events" tabIndex={-1}>
      <div className="wrap">
        <div className="section-head split">
          <div>
            <Reveal as="p" className="eyebrow">What you can host</Reveal>
            <Title>Any good event, in <em>one beautiful room.</em></Title>
          </div>
          <Reveal as="p" className="section-note" delay={0.2}>
            Pick an event to see its price for your date.
          </Reveal>
        </div>
        <Stagger className="bento" gap={0.09}>
          {EVENTS.map(([title, text, photo], i) => (
            <EventCard key={title} title={title} text={text} photo={photo} index={i} onPick={onPick} />
          ))}
        </Stagger>
      </div>
    </section>
  )
}
