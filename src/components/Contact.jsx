import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { rich } from '../content/Rich.jsx'
import { instagramLink, whatsappLink } from '../content/utils.js'
import { EASE } from '../lib/motion.js'
import { submitEnquiry, todayIso, useUnavailableDates } from '../site/availability.js'
import { useContent } from '../site/SiteContext.jsx'
import Button from './ui/Button.jsx'
import Icon from './ui/Icon.jsx'
import { Reveal, Title } from './ui/Reveal.jsx'

const EMPTY = { name: '', phone: '', email: '', event_date: '', event_type: '', guests: '', venue_id: '', message: '', website: '' }

// Enquiry form: saves straight into the admin dashboard's enquiries.
// `prefill` comes from "Enquire" buttons on venues and offers.
export default function Contact({ prefill }) {
  const { contactSection, contact, services, venues } = useContent()
  const [form, setForm] = useState(EMPTY)
  const [state, setState] = useState({ status: 'idle', error: '' }) // idle | sending | sent | error
  const isTaken = useUnavailableDates()
  const venueList = venues.items.filter((v) => v.available !== false)

  useEffect(() => {
    if (!prefill) return
    setForm((f) => ({ ...f, venue_id: prefill.venueId ?? f.venue_id, message: prefill.message ?? f.message }))
    setState({ status: 'idle', error: '' })
  }, [prefill])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const taken = isTaken(form.event_date, form.venue_id || null)

  async function submit(e) {
    e.preventDefault()
    if (form.website) return // bots fill the hidden field
    if (!form.phone.trim() && !form.email.trim()) {
      setState({ status: 'error', error: 'Please add a phone number or email so we can reply.' })
      return
    }
    setState({ status: 'sending', error: '' })
    try {
      const { website, ...data } = form
      await submitEnquiry({
        ...data,
        kind: 'enquiry',
        name: data.name.trim(),
        phone: data.phone.trim(),
        email: data.email.trim(),
        venue_id: data.venue_id || (venues.items.length === 1 ? venues.items[0].id : ''),
      })
      setState({ status: 'sent', error: '' })
      setForm(EMPTY)
    } catch (err) {
      setState({ status: 'error', error: err.message || 'Something went wrong. Please try again.' })
    }
  }

  const waText = [
    'Hi, I have an enquiry.',
    form.name && `Name: ${form.name}`,
    form.event_type && `Event: ${form.event_type}`,
    form.event_date && `Date: ${form.event_date}`,
    form.guests && `Guests: ${form.guests}`,
    form.message,
  ].filter(Boolean).join('\n')

  return (
    <section id="contact" className="section contact" tabIndex={-1}>
      <div className="wrap contact-grid">
        <div className="contact-intro">
          {contactSection.eyebrow && <Reveal as="p" className="eyebrow">{contactSection.eyebrow}</Reveal>}
          <Title>{rich(contactSection.heading)}</Title>
          {contactSection.note && <Reveal as="p" className="contact-note" delay={0.1}>{contactSection.note}</Reveal>}
          <Reveal as="ul" className="contact-list" delay={0.15}>
            {contact.whatsapp && (
              <li><a href={whatsappLink(contact)} target="_blank" rel="noopener"><Icon name="chat" /> WhatsApp {contact.phone || contact.whatsapp}</a></li>
            )}
            {contact.phone && (
              <li><a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}><Icon name="phone" /> Call {contact.phone}</a></li>
            )}
            {contact.email && <li><a href={`mailto:${contact.email}`}><Icon name="mail" /> {contact.email}</a></li>}
            {contact.address && (
              <li>
                {contact.mapUrl
                  ? <a href={contact.mapUrl} target="_blank" rel="noopener"><Icon name="pin" /> {contact.address}</a>
                  : <span><Icon name="pin" /> {contact.address}</span>}
              </li>
            )}
            {contact.instagram && (
              <li><a href={instagramLink(contact.instagram)} target="_blank" rel="noopener"><Icon name="instagram" /> @{contact.instagram.replace(/^@/, '')}</a></li>
            )}
          </Reveal>
        </div>

        <Reveal as="div" className="contact-card" delay={0.1}>
          <AnimatePresence mode="wait" initial={false}>
            {state.status === 'sent' ? (
              <motion.div
                key="sent"
                className="contact-sent"
                role="status"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5, ease: EASE }}
              >
                <span className="sent-icon"><Icon name="check" size={28} strokeWidth={2.2} /></span>
                <h3>Thank you, we have your enquiry.</h3>
                <p>We will get back to you shortly.</p>
                <button type="button" className="link-btn" onClick={() => setState({ status: 'idle', error: '' })}>Send another enquiry</button>
              </motion.div>
            ) : (
              <motion.form key="form" className="enquiry" onSubmit={submit} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="field-row">
                  <label className="field"><span className="field-label">Name *</span>
                    <input required minLength={2} maxLength={120} autoComplete="name" value={form.name} onChange={set('name')} />
                  </label>
                  <label className="field"><span className="field-label">Phone</span>
                    <input type="tel" inputMode="tel" autoComplete="tel" pattern="[0-9+\(\)\-\s]{6,20}" value={form.phone} onChange={set('phone')} />
                  </label>
                </div>
                <label className="field"><span className="field-label">Email</span>
                  <input type="email" autoComplete="email" value={form.email} onChange={set('email')} />
                </label>
                <div className="field-row">
                  <label className="field"><span className="field-label">Event date</span>
                    <input type="date" min={todayIso()} value={form.event_date} onChange={set('event_date')} />
                    {taken && <small className="field-hint is-warn">That date is already booked.</small>}
                  </label>
                  <label className="field"><span className="field-label">Guests</span>
                    <input type="number" min={1} max={10000} inputMode="numeric" value={form.guests} onChange={set('guests')} />
                  </label>
                </div>
                <div className="field-row">
                  <label className="field"><span className="field-label">Type of event</span>
                    <span className="select">
                      <select value={form.event_type} onChange={set('event_type')}>
                        <option value="">Choose…</option>
                        {[...services.items.map((s) => s.title), 'Wedding', 'Reception', 'Engagement', 'Something else']
                          .filter((t, i, all) => all.indexOf(t) === i)
                          .map((t) => <option key={t}>{t}</option>)}
                      </select>
                      <Icon name="chevronDown" />
                    </span>
                  </label>
                  {venueList.length > 1 && (
                    <label className="field"><span className="field-label">Venue</span>
                      <span className="select">
                        <select value={form.venue_id} onChange={set('venue_id')}>
                          <option value="">Not sure yet</option>
                          {venueList.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                        </select>
                        <Icon name="chevronDown" />
                      </span>
                    </label>
                  )}
                </div>
                <label className="field"><span className="field-label">Message</span>
                  <textarea rows={4} maxLength={2000} value={form.message} onChange={set('message')} />
                </label>
                <label className="hp" aria-hidden="true">
                  Website <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
                </label>
                {state.status === 'error' && <p className="form-status is-error" role="alert">{state.error}</p>}
                <div className="enquiry-actions">
                  <Button type="submit" variant="solid" disabled={state.status === 'sending'}>
                    {state.status === 'sending' ? 'Sending…' : 'Send enquiry'}
                  </Button>
                  {contact.whatsapp && (
                    <a className="link-btn" href={whatsappLink(contact, waText)} target="_blank" rel="noopener">
                      <Icon name="chat" size={16} /> Or send on WhatsApp
                    </a>
                  )}
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </Reveal>
      </div>
    </section>
  )
}
