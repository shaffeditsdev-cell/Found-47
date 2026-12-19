import { useId, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { rich } from '../content/Rich.jsx'
import { useContent } from '../site/SiteContext.jsx'
import { EASE, VIEWPORT, fadeUp } from '../lib/motion.js'
import Counter from './ui/Counter.jsx'
import Icon from './ui/Icon.jsx'
import { Reveal, Stagger, Title } from './ui/Reveal.jsx'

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
  const { rules } = useContent()
  return (
    <section id="rules" className="section rules" tabIndex={-1}>
      <div className="wrap">
        <div className="section-head">
          {rules.eyebrow && <Reveal as="p" className="eyebrow">{rules.eyebrow}</Reveal>}
          <Title>{rich(rules.heading)}</Title>
        </div>

        {rules.refunds?.length > 0 && (
          <Stagger className="refunds" gap={0.12}>
            {rules.refunds.map(({ percent, text }, i) => <Refund key={i} pct={Number(percent) || 0} text={text} />)}
          </Stagger>
        )}
        {rules.reschedule && <Reveal as="p" className="muted resched">{rules.reschedule}</Reveal>}

        <div className="cols">
          {rules.groups.map((group, g) => (
            <Reveal key={g}>
              <h3>{group.title}</h3>
              <div className="acc-grid">
                {group.items.map(({ title, text }, i) => <Rule key={i} index={i} title={title} text={text} />)}
              </div>
            </Reveal>
          ))}
        </div>

        {rules.prohibited && (
          <Reveal as="p" className="no">
            <Icon name="ban" size={22} />
            {rules.prohibited}
          </Reveal>
        )}
      </div>
    </section>
  )
}
