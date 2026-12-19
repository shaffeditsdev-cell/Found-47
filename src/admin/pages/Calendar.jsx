import { useCallback, useEffect, useMemo, useState } from 'react'
import * as api from '../api.js'
import { useRoute } from '../router.js'
import { useAuth, useBookings, useDraft } from '../store.jsx'
import { Badge, Card, Icon, fmtDate, useConfirm, useToast } from '../ui.jsx'
import { STATUS_TONE, statusLabel } from './Bookings.jsx'

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function monthDays(month) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const start = new Date(first)
  start.setDate(1 - ((first.getDay() + 6) % 7)) // back to Monday
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    return d
  })
}

export function useBlocked(month) {
  const [blocked, setBlocked] = useState([])
  const days = monthDays(month)
  const from = iso(days[0])
  const to = iso(days[41])
  const load = useCallback(() => api.listBlocked(from, to).then(setBlocked).catch(() => setBlocked([])), [from, to])
  useEffect(() => { load() }, [load])
  return { blocked, setBlocked, reload: load }
}

// Month grid shared by the calendar page and the dashboard
export function MonthGrid({ month, setMonth, bookings, blocked, selected, onSelect, compact }) {
  const today = iso(new Date())
  const byDay = useMemo(() => {
    const map = {}
    bookings.filter((b) => b.event_date && b.status !== 'cancelled').forEach((b) => { (map[b.event_date] ??= []).push(b) })
    return map
  }, [bookings])
  const blockedDays = new Set(blocked.map((b) => b.day))
  return (
    <div className={`month ${compact ? 'is-compact' : ''}`}>
      <div className="month-head">
        <button type="button" className="icon-btn" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month"><Icon name="left" /></button>
        <h3>{month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</h3>
        <button type="button" className="icon-btn" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month"><Icon name="right" /></button>
      </div>
      <div className="month-grid">
        {WEEK.map((d) => <span key={d} className="month-dow">{compact ? d[0] : d}</span>)}
        {monthDays(month).map((d) => {
          const key = iso(d)
          const list = byDay[key] ?? []
          const out = d.getMonth() !== month.getMonth()
          return (
            <button type="button" key={key} onClick={() => onSelect?.(key)}
              className={`day ${out ? 'is-out' : ''} ${key === today ? 'is-today' : ''} ${selected === key ? 'is-sel' : ''} ${blockedDays.has(key) ? 'is-blocked' : ''}`}
              aria-label={`${fmtDate(key)}${list.length ? `, ${list.length} booking${list.length > 1 ? 's' : ''}` : ''}${blockedDays.has(key) ? ', blocked' : ''}`}>
              <span className="day-n">{d.getDate()}</span>
              {compact ? (
                list.length > 0 && <span className="day-dots">{list.slice(0, 3).map((b) => <i key={b.id} className={`is-${STATUS_TONE[b.status]}`} />)}</span>
              ) : (
                <span className="day-items">
                  {blockedDays.has(key) && <span className="day-chip is-blocked"><Icon name="ban" size={11} /> Blocked</span>}
                  {list.slice(0, 3).map((b) => <span key={b.id} className={`day-chip is-${STATUS_TONE[b.status]}`}>{b.name}</span>)}
                  {list.length > 3 && <span className="day-more">+{list.length - 3} more</span>}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function Calendar() {
  const { query } = useRoute()
  const [month, setMonth] = useState(() => (query.date ? new Date(query.date + 'T12:00') : new Date()))
  const [selected, setSelected] = useState(query.date ?? iso(new Date()))
  const [venueFilter, setVenueFilter] = useState('')
  const bookings = useBookings()
  const { content } = useDraft()
  const venues = content.venues.items
  const { blocked, setBlocked } = useBlocked(month)

  const shownBookings = bookings.items.filter((b) => !venueFilter || b.venue_id === venueFilter)
  const shownBlocked = blocked.filter((b) => !venueFilter || !b.venue_id || b.venue_id === venueFilter)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Calendar</h1>
          <p>Events by date. Block dates to stop the website offering them. Confirmed bookings block their date automatically.</p>
        </div>
        {venues.length > 1 && (
          <select value={venueFilter} onChange={(e) => setVenueFilter(e.target.value)} aria-label="Venue">
            <option value="">All venues</option>{venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        )}
      </div>
      <div className="cal-layout">
        <Card className="cal-card">
          <MonthGrid month={month} setMonth={setMonth} bookings={shownBookings} blocked={shownBlocked} selected={selected} onSelect={setSelected} />
          <div className="legend">
            <span><i className="is-ok" /> Confirmed</span><span><i className="is-warn" /> Pending</span><span><i className="is-info" /> Completed</span><span><i className="is-blocked" /> Blocked</span>
          </div>
        </Card>
        <DayPanel day={selected} bookings={bookings.items.filter((b) => b.event_date === selected)} blocked={blocked.filter((b) => b.day === selected)}
          venues={venues} onBlocked={(row) => setBlocked((l) => [...l, row])} onUnblocked={(id) => setBlocked((l) => l.filter((b) => b.id !== id))} />
      </div>
    </>
  )
}

function DayPanel({ day, bookings, blocked, venues, onBlocked, onUnblocked }) {
  const { user } = useAuth()
  const toast = useToast()
  const confirm = useConfirm()
  const [venue, setVenue] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const past = day < iso(new Date())
  const venueName = (id) => (id ? venues.find((v) => v.id === id)?.name ?? id : 'All venues')
  const wholeDayBlocked = blocked.some((b) => !b.venue_id)

  async function block(e) {
    e.preventDefault()
    setBusy(true)
    try {
      const row = await api.blockDate(day, venue, reason.trim(), user)
      onBlocked(row)
      setReason('')
      toast(`${fmtDate(day)} blocked`)
    } catch (err) {
      toast(/duplicate|unique/i.test(err.message) ? 'That date is already blocked' : err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function unblock(b) {
    if (!(await confirm({ title: 'Unblock this date?', body: `${fmtDate(day)} (${venueName(b.venue_id)}) will be offered on the website again.`, confirmLabel: 'Unblock' }))) return
    try {
      await api.unblockDate(b.id)
      onUnblocked(b.id)
      toast('Date unblocked')
    } catch (err) { toast(err.message, 'error') }
  }

  return (
    <Card title={fmtDate(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} className="day-panel">
      <h3 className="mini-title">Events</h3>
      {bookings.length === 0 ? <p className="muted small">Nothing on this day.</p> : bookings.map((b) => (
        <a key={b.id} href={`#/bookings/${b.id}`} className="day-row">
          <span><b>{b.name}</b><small>{[b.event_type, b.hours && `${b.hours} h`, b.guests && `${b.guests} guests`, venues.length > 1 && venueName(b.venue_id)].filter(Boolean).join(' · ')}</small></span>
          <Badge tone={STATUS_TONE[b.status]}>{statusLabel(b.status)}</Badge>
        </a>
      ))}
      <a className="b b-soft b-block" href={`#/bookings/new`}><Icon name="plus" size={15} /> Add a booking</a>

      <h3 className="mini-title">Availability</h3>
      {blocked.map((b) => (
        <div key={b.id} className="day-row is-blocked">
          <span><b><Icon name="ban" size={14} /> Blocked: {venueName(b.venue_id)}</b>{b.reason && <small>{b.reason}</small>}</span>
          <button type="button" className="b b-soft" onClick={() => unblock(b)}>Unblock</button>
        </div>
      ))}
      {past ? <p className="muted small">This date has passed.</p> : !wholeDayBlocked && (
        <form className="block-form" onSubmit={block}>
          {venues.length > 1 && (
            <select value={venue} onChange={(e) => setVenue(e.target.value)} aria-label="Venue to block">
              <option value="">All venues</option>{venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          )}
          <input placeholder="Reason (only your team sees this)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button className="b b-primary" disabled={busy}><Icon name="ban" size={15} /> Block date</button>
        </form>
      )}
    </Card>
  )
}

