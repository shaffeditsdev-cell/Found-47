import { useEffect, useMemo, useState } from 'react'
import { liveOffers } from '../../content/utils.js'
import { inr } from '../../pricing.js'
import * as api from '../api.js'
import { can } from '../api.js'
import { navigate } from '../router.js'
import { useAuth, useBookings, useDraft, useMedia } from '../store.jsx'
import { Badge, Card, Empty, Icon, ago, fmtDate, fmtDateTime, useToast } from '../ui.jsx'
import { STATUS_TONE, statusLabel } from './Bookings.jsx'
import { MonthGrid, useBlocked } from './Calendar.jsx'

const todayIso = () => new Date().toISOString().slice(0, 10)

export default function Dashboard() {
  const { role, profile } = useAuth()
  const isAdmin = can(role, 'admin')
  const draft = useDraft()
  const media = useMedia()
  const c = draft.content
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{greet}, {(profile.full_name || '').split(' ')[0] || 'there'}</h1>
          <p>
            {draft.published
              ? <>The live website is version {draft.published.id}, published {ago(draft.published.published_at)}.{draft.unpublished || draft.dirty ? ' You have changes waiting to be published.' : ''}</>
              : 'Nothing has been published yet.'}
          </p>
        </div>
        <div className="head-actions">
          <a className="b b-ghost" href="/" target="_blank" rel="noopener"><Icon name="external" size={16} /> View website</a>
        </div>
      </div>

      <div className="quick">
        <a href="#/venues/new"><Icon name="venue" /><span>Add venue</span></a>
        <a href="#/media?upload=1"><Icon name="upload" /><span>Upload photos</span></a>
        <a href="#/website/rates"><Icon name="offers" /><span>Update pricing</span></a>
        {isAdmin ? <a href="#/bookings/new"><Icon name="plus" /><span>Add booking</span></a> : <a href="#/website/hero"><Icon name="edit" /><span>Edit homepage</span></a>}
      </div>

      {isAdmin ? <AdminOverview /> : (
        <div className="stats">
          <Stat icon="venue" label="Venues" value={c.venues.items.length} to="/venues" />
          <Stat icon="image" label="Photos & videos" value={media.items.length} to="/media" />
          <Stat icon="offers" label="Live offers" value={liveOffers(c.offers.items).length} to="/offers" />
          <Stat icon="website" label="Gallery items" value={c.gallery.items.length} to="/website/gallery" />
        </div>
      )}
    </>
  )
}

function Stat({ icon, label, value, sub, to, tone }) {
  return (
    <a className={`stat ${tone ? `is-${tone}` : ''}`} href={`#${to}`}>
      <span className="stat-icon"><Icon name={icon} /></span>
      <b>{value}</b>
      <span>{label}</span>
      {sub && <small>{sub}</small>}
    </a>
  )
}

function AdminOverview() {
  const bookings = useBookings()
  const draft = useDraft()
  const media = useMedia()
  const toast = useToast()
  const [month, setMonth] = useState(() => new Date())
  const { blocked } = useBlocked(month)
  const [reminders, setReminders] = useState([])
  const today = todayIso()
  const c = draft.content
  const venueName = (id) => c.venues.items.find((v) => v.id === id)?.name

  useEffect(() => { api.listReminders({ openOnly: true }).then(setReminders).catch(() => {}) }, [])

  const s = useMemo(() => {
    const b = bookings.items
    const in30 = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10)
    const monthStart = today.slice(0, 7)
    return {
      pending: b.filter((x) => x.status === 'pending').length,
      upcoming: b.filter((x) => x.event_date >= today && x.status !== 'cancelled').sort((a, z) => a.event_date.localeCompare(z.event_date)),
      next30: b.filter((x) => x.event_date >= today && x.event_date <= in30 && x.status === 'confirmed').length,
      thisMonth: b.filter((x) => x.created_at.slice(0, 7) === monthStart).length,
      revenue: b.filter((x) => x.event_date?.slice(0, 7) === monthStart && ['confirmed', 'completed'].includes(x.status)).reduce((sum, x) => sum + (x.quoted_total || 0), 0),
      recent: b.slice(0, 6),
      total: b.length,
    }
  }, [bookings.items, today])

  const due = reminders.filter((r) => new Date(r.due_at) <= new Date(Date.now() + 2 * 864e5))

  async function done(r) {
    try {
      await api.setReminderDone(r.id, true)
      setReminders((l) => l.filter((x) => x.id !== r.id))
      toast('Reminder done')
    } catch (err) { toast(err.message, 'error') }
  }

  return (
    <>
      <div className="stats">
        <Stat icon="bell" label="New enquiries" value={s.pending} sub="waiting for a reply" to="/bookings?status=pending" tone={s.pending ? 'warn' : ''} />
        <Stat icon="calendar" label="Confirmed events" value={s.next30} sub="in the next 30 days" to="/calendar" />
        <Stat icon="bookings" label="Enquiries this month" value={s.thisMonth} sub={`${s.total} in total`} to="/bookings" />
        <Stat icon="offers" label="Booked this month" value={inr(s.revenue)} sub="confirmed & completed" to="/bookings" />
        <Stat icon="venue" label="Venues" value={c.venues.items.length} sub={`${c.venues.items.filter((v) => v.available).length} available`} to="/venues" />
        <Stat icon="image" label="Media files" value={media.items.length} sub={`${c.gallery.items.length} in the gallery`} to="/media" />
      </div>

      <div className="dash-grid">
        <Card title="Upcoming events" actions={<a href="#/calendar" className="link">Calendar</a>} className="span2">
          {s.upcoming.length === 0 ? <Empty icon="calendar" title="No upcoming events">Confirmed and pending bookings with a date show here.</Empty> : (
            <ul className="up-list">
              {s.upcoming.slice(0, 7).map((b) => (
                <li key={b.id}>
                  <a href={`#/bookings/${b.id}`}>
                    <span className="up-date"><b>{new Date(b.event_date + 'T12:00').getDate()}</b><small>{fmtDate(b.event_date, { month: 'short' })}</small></span>
                    <span className="up-main"><b>{b.name}</b><small>{[b.event_type, b.hours && `${b.hours} h`, b.guests && `${b.guests} guests`, c.venues.items.length > 1 && venueName(b.venue_id)].filter(Boolean).join(' · ')}</small></span>
                    <Badge tone={STATUS_TONE[b.status]}>{statusLabel(b.status)}</Badge>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="This month">
          <MonthGrid month={month} setMonth={setMonth} bookings={bookings.items} blocked={blocked} compact onSelect={(d) => navigate(`/calendar?date=${d}`)} />
        </Card>
        <Card title="Recent enquiries" actions={<a href="#/bookings" className="link">All</a>} className="span2">
          {s.recent.length === 0 ? <Empty icon="bookings" title="No enquiries yet">They arrive here the moment someone sends the form on the website.</Empty> : (
            <ul className="recent">
              {s.recent.map((b) => (
                <li key={b.id}>
                  <a href={`#/bookings/${b.id}`}>
                    <span className="avatar">{b.name[0]?.toUpperCase()}</span>
                    <span className="up-main"><b>{b.name}</b><small>{[b.event_type, b.event_date && fmtDate(b.event_date), b.phone].filter(Boolean).join(' · ')}</small></span>
                    <small className="muted">{ago(b.created_at)}</small>
                    <Badge tone={STATUS_TONE[b.status]}>{statusLabel(b.status)}</Badge>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Follow-ups due">
          {due.length === 0 ? <p className="muted small">No follow-ups due in the next two days. Add reminders from any booking.</p> : (
            <ul className="due">
              {due.map((r) => (
                <li key={r.id} className={new Date(r.due_at) < new Date() ? 'is-late' : ''}>
                  <button type="button" className="check" onClick={() => done(r)} aria-label="Mark done"><Icon name="check" size={13} stroke={2.6} /></button>
                  <a href={r.booking_id ? `#/bookings/${r.booking_id}` : '#/bookings'}>
                    <b>{r.title}</b>
                    <small>{r.bookings?.name ? `${r.bookings.name} · ` : ''}{fmtDateTime(r.due_at)}</small>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
