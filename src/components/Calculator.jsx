import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { EVENTS, WHATSAPP } from '../data.js'
import { inr, quote, toDate } from '../pricing.js'
import { EASE } from '../lib/motion.js'
import Button from './ui/Button.jsx'
import Counter from './ui/Counter.jsx'
import Icon from './ui/Icon.jsx'
import { Reveal } from './ui/Reveal.jsx'

const today = () => {
  const d = new Date()
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
const HOURS = [1, 2, 3, 4, 5, 6, 7, 8]
const suffix = { 4: ' (half day)', 8: ' (full day)' }
const rupees = (n) => inr(Math.round(n))
const hoursLabel = (h) => `${h} ${h > 1 ? 'hours' : 'hour'}${suffix[h] ?? ''}`

// The event type lives in App so the event cards above can preselect it
export default function Calculator({ type, setType }) {
  const [date, setDate] = useState(today)
  const [hours, setHours] = useState(4)
  const q = date ? quote(date, hours) : null
  const tierLabel = q && (q.tier === 'weekend' ? 'Weekend' : 'Weekday')

  function send(e) {
    e.preventDefault()
    if (!q) return
    const day = toDate(date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })
    const msg = `Hi Found47, is ${day} available?\nEvent: ${type}\nDuration: ${hours} hour(s)\nListed rental: ${inr(q.total)}`
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener')
  }

  return (
    <Reveal as="form" className="calc" id="calc" tabIndex={-1} onSubmit={send}>
      <span className="calc-glow" aria-hidden="true" />
      <div className="calc-head">
        <p className="eyebrow">Instant quote</p>
        <h3>Price your booking and send it to us on WhatsApp</h3>
      </div>

      <div className="calc-fields">
        <label className="field">
          <span className="field-label">
            Date
            {tierLabel && <em className="tier-tag">{tierLabel}</em>}
          </span>
          <input id="date" type="date" required min={today()} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>

        <fieldset className="field">
          <legend className="field-label">Hours</legend>
          <div className="chips">
            {HOURS.map((h) => (
              <label className={`chip ${hours === h ? 'is-on' : ''}`} key={h}>
                <input
                  type="radio"
                  name="hours"
                  value={h}
                  checked={hours === h}
                  onChange={() => setHours(h)}
                  aria-label={hoursLabel(h)}
                />
                {hours === h && (
                  <motion.span layoutId="chip-bg" className="chip-bg" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />
                )}
                <span aria-hidden="true">{h}</span>
              </label>
            ))}
          </div>
          <small className="field-hint">{hoursLabel(hours)}</small>
        </fieldset>

        <label className="field">
          <span className="field-label">Type of event</span>
          <span className="select">
            <select value={type} onChange={(e) => setType(e.target.value)}>
              {[...EVENTS.map(([t]) => t), 'Something else'].map((t) => <option key={t}>{t}</option>)}
            </select>
            <Icon name="chevronDown" />
          </span>
        </label>
      </div>

      <div className="calc-total">
        <div>
          <span className="field-label">Listed rental</span>
          <b className="total-amount" id="price" aria-hidden="true">
            {q ? <Counter value={q.total} format={rupees} duration={0.7} /> : <span className="total-empty">Pick a date</span>}
          </b>
          <span className="sr-only" aria-live="polite">
            {q ? `${inr(q.total)}. ${tierLabel} rate: ${hours} × ${inr(q.rate)}` : 'Pick a date'}
          </span>
          <AnimatePresence mode="wait" initial={false}>
            {q && (
              <motion.span
                key={`${q.tier}-${hours}`}
                className="total-break"
                aria-hidden="true"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: EASE }}
              >
                {tierLabel} rate: {hours} × {inr(q.rate)}
              </motion.span>
            )}
          </AnimatePresence>
          {q && hours >= 4 && (
            <span className="badge"><Icon name="check" size={14} strokeWidth={2.2} /> Lower 4+ hour rate applied</span>
          )}
        </div>
        <Button type="submit" variant="light" icon="chat" className="calc-submit">Check this date on WhatsApp</Button>
      </div>
    </Reveal>
  )
}
