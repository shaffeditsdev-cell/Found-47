import { motion } from 'framer-motion'
import { rich } from '../content/Rich.jsx'
import { EASE, fadeUp } from '../lib/motion.js'
import { useContent } from '../site/SiteContext.jsx'
import EventArt from './EventArt.jsx'
import Icon from './ui/Icon.jsx'
import { Reveal, Stagger, Title } from './ui/Reveal.jsx'

// Soft, muted pastels, cycled across the cards
const TONES = ['rose', 'sage', 'sand', 'mist', 'blush', 'moss']

function EventCard({ title, text, index, onPick, sections }) {
  return (
    <motion.a
      href={sections.rates ? '#calc' : '#contact'}
      className={`event tone-${TONES[index % TONES.length]}`}
      variants={fadeUp}
      whileHover={{ y: -6 }}
      transition={{ duration: 0.5, ease: EASE }}
      onClick={() => onPick(title)}
    >
      <EventArt title={title} index={index} />
      <span className="event-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
      <div className="event-body">
        <h3>{title}</h3>
        {text && <p>{text}</p>}
      </div>
      <span className="event-cta">
        {sections.rates ? 'Price this event' : 'Enquire'}
        <span className="event-arrow"><Icon name="arrowUpRight" size={16} strokeWidth={1.8} /></span>
      </span>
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
            <EventCard key={item.id ?? i} title={item.title} text={item.text} index={i} onPick={onPick} sections={sections} />
          ))}
        </Stagger>
      </div>
    </section>
  )
}
