import { useId, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { RULES } from '../data.js'
import { EASE, VIEWPORT, fadeUp } from '../lib/motion.js'
import Counter from './ui/Counter.jsx'
import Icon from './ui/Icon.jsx'
import { Reveal, Stagger, Title } from './ui/Reveal.jsx'

const REFUNDS = [
  [100, 'refund when you cancel 48 hours or more before your booking'],
  [50, 'refund when you cancel less than 48 hours before your booking'],
]

function Refund({ pct, text }) {
  return (
    <motion.div className="refund" variants={fadeUp}>
      <div className="ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle className="ring-track" cx="60" cy="60" r="52" />
          <motion.circle
            className="ring-fill"
            cx="60"
            cy="60"
            r="52"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: pct / 100 }}
            viewport={VIEWPORT}
            transition={{ duration: 1.8, ease: EASE, delay: 0.2 }}
          />
        </svg>
        <b><Counter value={pct} format={(n) => `${Math.round(n)}%`} duration={1.8} /></b>
      </div>
      <p>{text}</p>
    </motion.div>
  )
}

function Rule({ index, title, text }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className={`acc ${open ? 'is-open' : ''}`}>
      <h4>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
          <span className="acc-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <span className="acc-title">{title}</span>
          <span className="acc-icon" aria-hidden="true" />
        </button>
      </h4>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            className="acc-panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <p>{text}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function Rules() {
  return (
    <section id="rules" className="section rules" tabIndex={-1}>
      <div className="wrap">
        <div className="section-head">
          <Reveal as="p" className="eyebrow">Policies &amp; guidelines</Reveal>
          <Title>Cancellations &amp; <em>house rules.</em></Title>
        </div>

        <Stagger className="refunds" gap={0.12}>
          {REFUNDS.map(([pct, text]) => <Refund key={pct} pct={pct} text={text} />)}
        </Stagger>
        <Reveal as="p" className="muted resched">You can reschedule if we approve it and the date is free.</Reveal>

        <div className="cols">
          {Object.entries(RULES).map(([heading, items]) => (
            <Reveal key={heading}>
              <h3>{heading}</h3>
              {items.map(([title, text], i) => <Rule key={title} index={i} title={title} text={text} />)}
            </Reveal>
          ))}
        </div>

        <Reveal as="p" className="no">
          <Icon name="ban" size={22} />
          Not permitted on the premises: smoking, liquor and any illegal activity.
        </Reveal>
      </div>
    </section>
  )
}
