import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { whatsappLink } from '../content/utils.js'
import { inr, quote, toDate } from '../pricing.js'
import { EASE } from '../lib/motion.js'
import { submitEnquiry, todayIso, useUnavailableDates } from '../site/availability.js'
import { useContent } from '../site/SiteContext.jsx'
import Button from './ui/Button.jsx'
import Counter from './ui/Counter.jsx'
import Icon from './ui/Icon.jsx'
import { Reveal } from './ui/Reveal.jsx'

const HOURS = [1, 2, 3, 4, 5, 6, 7, 8]
const rupees = (n) => inr(Math.round(n))

// The event type lives in App so the event cards above can preselect it.
// Sending opens WhatsApp with the details and also records the request in the
// admin dashboard's bookings list.
export default function Calculator({ type, setType }) {
  const { rates, services, venues, contact, brand } = useContent()
  const [date, setDate] = useState(todayIso)
  const [hours, setHours] = useState(rates.blockFrom)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [venueId, setVenueId] = useState(venues.items[0]?.id ?? '')
  const [status, setStatus] = useState(null) // { kind: 'ok' | 'error', text }
  const isTaken = useUnavailableDates()

  const venueList = venues.items.filter((v) => v.available !== false)
  const venue = venues.items.find((v) => v.id === venueId)
  const taken = isTaken(date, venues.items.length > 1 ? venueId : null)
  const q = date ? quote(rates, date, hours) : null
  const tierLabel = q && (q.tier === 'weekend' ? 'Weekend' : 'Weekday')
  const suffix = { [rates.blockFrom]: ' (half day)', [rates.blockFrom * 2]: ' (full day)' }
  const hoursLabel = (h) => `${h} ${h > 1 ? 'hours' : 'hour'}${suffix[h] ?? ''}`
  const types = [...services.items.map((s) => s.title), 'Something else']

  function send(e) {
    e.preventDefault()
    if (!q || taken) return
    const day = toDate(date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })
    const lines = [
      `Hi ${brand.name}, is ${day} available?`,
      venueList.length > 1 && venue ? `Venue: ${venue.name}` : null,
      `Event: ${type}`,
      `Duration: ${hours} hour(s)`,
      `Listed rental: ${inr(q.total)}`,
      `Name: ${name.trim()}`,
    ].filter(Boolean)

    // Open WhatsApp straight away (inside the click) so pop-up blockers allow it
    if (contact.whatsapp) window.open(whatsappLink(contact, lines.join('\n')), '_blank', 'noopener')

    setStatus(null)
    submitEnquiry({
      kind: 'booking',
      name: name.trim(),
      phone: phone.trim(),
      event_date: date,
      hours,
      event_type: type,
      venue_id: venue?.id ?? '',
      quoted_total: Math.round(q.total),
      message: 'Sent from the price calculator',
    })
      .then(() => setStatus({ kind: 'ok', text: 'Request received. We will confirm your date shortly.' }))
      .catch((err) => {
        // WhatsApp already has the request, so only report a failure when it didn't open
        if (!contact.whatsapp) setStatus({ kind: 'error', text: err.message })
      })
  }

  return (
    <Reveal as="form" className="calc" id="calc" tabIndex={-1} onSubmit={send}>
      <span className="calc-glow" aria-hidden="true" />
      <div className="calc-head">
        <p className="eyebrow">Instant quote</p>
        <h3>{contact.whatsapp ? 'Price your booking and send it to us on WhatsApp' : 'Price your booking and send us a request'}</h3>
      </div>

      <div className="calc-fields">
        <label className="field">
          <span className="field-label">
            Date
            {tierLabel && <em className="tier-tag">{tierLabel}</em>}
          </span>
          <input id="date" type="date" required min={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} />
          {taken && <small className="field-hint is-warn" role="status">Already booked. Please pick another date.</small>}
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
              {types.map((t) => <option key={t}>{t}</option>)}
            </select>
            <Icon name="chevronDown" />
          </span>
        </label>

        {venueList.length > 1 && (
          <label className="field">
            <span className="field-label">Venue</span>
            <span className="select">
              <select value={venueId} onChange={(e) => setVenueId(e.target.value)}>
                {venueList.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
              <Icon name="chevronDown" />
            </span>
          </label>
        )}

        <div className="field-row">
          <label className="field">
            <span className="field-label">Your name</span>
            <input type="text" required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </label>

          <label className="field">
            <span className="field-label">Phone</span>
            <input
              type="tel"
              required
              pattern="[0-9+\(\)\-\s]{6,20}"
              autoComplete="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
        </div>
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
          {q && hours >= rates.blockFrom && (
            <span className="badge"><Icon name="check" size={14} strokeWidth={2.2} /> Lower {rates.blockFrom}+ hour rate applied</span>
          )}
        </div>
        <div className="calc-send">
          <Button type="submit" variant="light" icon={contact.whatsapp ? 'chat' : 'arrow'} className="calc-submit" disabled={taken}>
            {contact.whatsapp ? 'Check this date on WhatsApp' : 'Send booking request'}
          </Button>
          {status && (
            <p className={`form-status is-${status.kind}`} role="status">{status.text}</p>
          )}
        </div>
      </div>
    </Reveal>
  )
}
