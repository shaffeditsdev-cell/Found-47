import { useEffect, useMemo, useState } from 'react'
import { digits } from '../../content/utils.js'
import { inr } from '../../pricing.js'
import * as api from '../api.js'
import { navigate, useRoute } from '../router.js'
import { useAuth, useBookings, useDraft } from '../store.jsx'
import { Badge, Drawer, Empty, Icon, NumberField, Select, Spinner, Text, ago, fmtDate, fmtDateTime, useConfirm, useToast } from '../ui.jsx'

export const STATUSES = [['pending', 'Pending'], ['confirmed', 'Confirmed'], ['completed', 'Completed'], ['cancelled', 'Cancelled']]
export const STATUS_TONE = { pending: 'warn', confirmed: 'ok', completed: 'info', cancelled: 'muted' }
export const statusLabel = (s) => STATUSES.find(([v]) => v === s)?.[1] ?? s

const blank = () => ({ kind: 'booking', status: 'confirmed', name: '', phone: '', email: '', event_date: '', hours: null, event_type: '', guests: null, venue_id: '', message: '', quoted_total: null })

function toCsv(rows, venueName) {
  const cols = ['created_at', 'kind', 'status', 'name', 'phone', 'email', 'event_date', 'hours', 'event_type', 'guests', 'venue', 'quoted_total', 'message']
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(c === 'venue' ? venueName(r.venue_id) : r[c])).join(','))].join('\n')
}

export default function Bookings() {
  const bookings = useBookings()
  const { content } = useDraft()
  const { parts, query } = useRoute()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState(query.status ?? '')
  const [kind, setKind] = useState('')
  const [venue, setVenue] = useState('')
  const [when, setWhen] = useState('all') // all | upcoming | past
  const [sort, setSort] = useState('created')
  const venues = content.venues.items
  const venueName = (id) => venues.find((v) => v.id === id)?.name ?? ''
  const today = new Date().toISOString().slice(0, 10)

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    return bookings.items
      .filter((b) => !status || b.status === status)
      .filter((b) => !kind || b.kind === kind)
      .filter((b) => !venue || b.venue_id === venue)
      .filter((b) => when === 'all' || (when === 'upcoming' ? b.event_date >= today : b.event_date && b.event_date < today))
      .filter((b) => !term || `${b.name} ${b.phone} ${b.email} ${b.event_type} ${b.message}`.toLowerCase().includes(term))
      .sort((a, b) => sort === 'event' ? String(a.event_date || '9999').localeCompare(String(b.event_date || '9999')) : b.created_at.localeCompare(a.created_at))
  }, [bookings.items, q, status, kind, venue, when, sort, today])

  const counts = Object.fromEntries(STATUSES.map(([s]) => [s, bookings.items.filter((b) => b.status === s).length]))
  const openId = parts[1]
  const open = openId === 'new' ? 'new' : bookings.items.find((b) => b.id === openId)

  function exportCsv() {
    const blob = new Blob([toCsv(list, venueName)], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `bookings-${today}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Bookings & enquiries</h1>
          <p>Everything sent from the website's enquiry form and price calculator, plus bookings you add yourself.</p>
        </div>
        <div className="head-actions">
          <button type="button" className="b b-ghost" onClick={exportCsv} disabled={!list.length}><Icon name="download" size={16} /> Export CSV</button>
          <a className="b b-primary" href="#/bookings/new"><Icon name="plus" size={16} /> Add booking</a>
        </div>
      </div>

      <div className="filters">
        <button type="button" className={`chip ${!status ? 'is-on' : ''}`} onClick={() => setStatus('')}>All <b>{bookings.items.length}</b></button>
        {STATUSES.map(([s, l]) => (
          <button type="button" key={s} className={`chip ${status === s ? 'is-on' : ''}`} onClick={() => setStatus(s)}>{l} <b>{counts[s]}</b></button>
        ))}
      </div>
      <div className="toolbar">
        <label className="search-inline"><Icon name="search" size={16} /><input type="search" placeholder="Name, phone, email…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Type">
          <option value="">Enquiries & bookings</option><option value="enquiry">Enquiries</option><option value="booking">Booking requests</option>
        </select>
        <select value={when} onChange={(e) => setWhen(e.target.value)} aria-label="Event date">
          <option value="all">Any date</option><option value="upcoming">Upcoming events</option><option value="past">Past events</option>
        </select>
        {venues.length > 1 && (
          <select value={venue} onChange={(e) => setVenue(e.target.value)} aria-label="Venue">
            <option value="">All venues</option>{venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        )}
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="created">Newest first</option><option value="event">By event date</option>
        </select>
      </div>

      {bookings.loading ? <Spinner /> : bookings.error ? <Empty icon="alert" title="Couldn't load bookings">{bookings.error}</Empty> : list.length === 0 ? (
        <Empty icon="bookings" title={bookings.items.length ? 'No matches' : 'No enquiries yet'}>
          {bookings.items.length ? 'Try clearing the filters.' : 'Enquiries from the website will appear here as soon as they arrive.'}
        </Empty>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Event</th><th>Date</th><th className="hide-md">Guests</th><th className="hide-md">Received</th><th>Status</th></tr></thead>
            <tbody>
              {list.map((b) => (
                <tr key={b.id} className={`is-click ${b.status === 'pending' ? 'is-new' : ''}`} onClick={() => navigate(`/bookings/${b.id}`)}>
                  <td><b>{b.name}</b><small className="sub">{b.phone || b.email}</small></td>
                  <td>{b.event_type || '—'}<small className="sub">{b.kind === 'booking' ? 'Booking request' : 'Enquiry'}{venues.length > 1 && b.venue_id ? ` · ${venueName(b.venue_id)}` : ''}</small></td>
                  <td>{b.event_date ? fmtDate(b.event_date) : '—'}{b.hours ? <small className="sub">{b.hours} h</small> : null}</td>
                  <td className="hide-md">{b.guests ?? '—'}</td>
                  <td className="hide-md">{ago(b.created_at)}</td>
                  <td><Badge tone={STATUS_TONE[b.status]}>{statusLabel(b.status)}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <BookingDrawer booking={open} onClose={() => navigate('/bookings')} />
    </>
  )
}

export function BookingDrawer({ booking, onClose }) {
  const isNew = booking === 'new'
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const bookings = useBookings()
  const { content } = useDraft()
  const toast = useToast()
  const confirm = useConfirm()
  const venues = content.venues.items

  useEffect(() => {
    if (!booking) return
    setForm(isNew ? { ...blank(), venue_id: venues[0]?.id ?? '' } : { ...booking })
  }, [booking, isNew]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))
  const changed = form && !isNew && booking && JSON.stringify(form) !== JSON.stringify(booking)

  async function save(patch = {}) {
    const row = { ...form, ...patch }
    if (!row.name?.trim()) { toast('Add a name', 'error'); return }
    setSaving(true)
    try {
      const clean = { ...row, venue_id: row.venue_id || null, event_date: row.event_date || null, phone: row.phone || null, email: row.email || null }
      const saved = await api.saveBooking(clean)
      bookings.upsert(saved)
      setForm(saved)
      toast(isNew ? 'Booking added' : 'Saved')
      if (isNew) navigate(`/bookings/${saved.id}`)
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!(await confirm({ title: `Delete ${booking.name}'s ${booking.kind}?`, body: 'This permanently deletes it with its notes and reminders. This cannot be undone.', confirmLabel: 'Delete permanently', danger: true }))) return
    try {
      await api.deleteBooking(booking.id)
      bookings.remove(booking.id)
      toast('Deleted')
      onClose()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const wa = form?.phone && `https://wa.me/${digits(form.phone).length === 10 ? '91' + digits(form.phone) : digits(form.phone)}`

  return (
    <Drawer open={Boolean(booking)} onClose={onClose} title={isNew ? 'Add booking' : form?.name || 'Booking'}
      footer={form && <>
        {!isNew && <button type="button" className="b b-soft is-danger" onClick={remove}><Icon name="trash" size={15} /> Delete</button>}
        <button type="button" className="b b-primary" disabled={saving || (!isNew && !changed)} onClick={() => save()}>{saving ? 'Saving…' : isNew ? 'Add booking' : 'Save changes'}</button>
      </>}>
      {form && (
        <div className="stack">
          {!isNew && (
            <>
              <div className="status-picker">
                {STATUSES.map(([s, l]) => (
                  <button type="button" key={s} className={`sp is-${STATUS_TONE[s]} ${form.status === s ? 'is-on' : ''}`}
                    onClick={() => { if (form.status !== s) save({ status: s }) }} disabled={saving}>{l}</button>
                ))}
              </div>
              <div className="contact-quick">
                {form.phone && <a className="b b-soft" href={`tel:${form.phone}`}><Icon name="phone" size={15} /> Call</a>}
                {wa && <a className="b b-soft" href={wa} target="_blank" rel="noopener"><Icon name="chat" size={15} /> WhatsApp</a>}
                {form.email && <a className="b b-soft" href={`mailto:${form.email}`}><Icon name="mail" size={15} /> Email</a>}
              </div>
              <p className="muted small">
                {form.kind === 'booking' ? 'Booking request' : 'Enquiry'} from {form.source === 'admin' ? 'the dashboard' : 'the website'}, {fmtDateTime(form.created_at)}
                {form.quoted_total ? ` · quoted ${inr(form.quoted_total)}` : ''}
              </p>
            </>
          )}
          {isNew && <Select label="Status" value={form.status} options={STATUSES} onChange={set('status')} />}
          <div className="grid2 tight">
            <Text label="Name" value={form.name} onChange={set('name')} required />
            <Text label="Phone" type="tel" value={form.phone} onChange={set('phone')} />
            <Text label="Email" type="email" value={form.email} onChange={set('email')} />
            <Select label="Type" value={form.kind} options={[['enquiry', 'Enquiry'], ['booking', 'Booking']]} onChange={set('kind')} />
            <Text label="Event date" type="date" value={form.event_date} onChange={set('event_date')} />
            <NumberField label="Hours" min={1} max={24} value={form.hours} onChange={set('hours')} />
            <Text label="Event type" value={form.event_type} onChange={set('event_type')} list="event-types" />
            <NumberField label="Guests" min={0} value={form.guests} onChange={set('guests')} />
            {venues.length > 0 && <Select label="Venue" value={form.venue_id ?? ''} options={[['', 'Not set'], ...venues.map((v) => [v.id, v.name])]} onChange={set('venue_id')} />}
            <NumberField label="Price (₹)" min={0} value={form.quoted_total} onChange={set('quoted_total')} />
          </div>
          <datalist id="event-types">{content.services.items.map((s) => <option key={s.id} value={s.title} />)}</datalist>
          <Text label="Message" multiline rows={3} value={form.message} onChange={set('message')} />
          {!isNew && <Notes bookingId={form.id} />}
          {!isNew && <Reminders bookingId={form.id} />}
        </div>
      )}
    </Drawer>
  )
}

function Notes({ bookingId }) {
  const { user } = useAuth()
  const toast = useToast()
  const [notes, setNotes] = useState(null)
  const [text, setText] = useState('')
  useEffect(() => { api.listNotes(bookingId).then(setNotes).catch((e) => toast(e.message, 'error')) }, [bookingId, toast])
  async function add(e) {
    e.preventDefault()
    if (!text.trim()) return
    try {
      const n = await api.addNote(bookingId, text.trim(), user)
      setNotes((list) => [n, ...(list ?? [])])
      setText('')
    } catch (err) { toast(err.message, 'error') }
  }
  return (
    <section className="sub-panel">
      <h3>Internal notes <small>Only your team sees these</small></h3>
      <form onSubmit={add} className="inline-form">
        <textarea rows={2} value={text} placeholder="Add a note, e.g. Advance received" onChange={(e) => setText(e.target.value)} />
        <button className="b b-primary" disabled={!text.trim()}>Add</button>
      </form>
      {notes === null ? <Spinner /> : notes.map((n) => (
        <article className="note" key={n.id}>
          <p>{n.body}</p>
          <small>{n.author_email} · {ago(n.created_at)}</small>
          <button type="button" className="icon-btn" aria-label="Delete note" onClick={async () => { await api.deleteNote(n.id); setNotes((l) => l.filter((x) => x.id !== n.id)) }}><Icon name="trash" size={14} /></button>
        </article>
      ))}
    </section>
  )
}

function Reminders({ bookingId }) {
  const { user } = useAuth()
  const toast = useToast()
  const [items, setItems] = useState(null)
  const [title, setTitle] = useState('')
  const [due, setDue] = useState(() => new Date(Date.now() + 864e5).toISOString().slice(0, 10) + 'T10:00')
  useEffect(() => { api.listReminders({ bookingId }).then(setItems).catch((e) => toast(e.message, 'error')) }, [bookingId, toast])
  async function add(e) {
    e.preventDefault()
    try {
      const r = await api.addReminder({ booking_id: bookingId, title: title.trim(), due_at: new Date(due).toISOString() }, user)
      setItems((l) => [...(l ?? []), r].sort((a, b) => a.due_at.localeCompare(b.due_at)))
      setTitle('')
      toast('Reminder set. It shows on the dashboard when due.')
    } catch (err) { toast(err.message, 'error') }
  }
  return (
    <section className="sub-panel">
      <h3>Follow-up reminders</h3>
      <form onSubmit={add} className="inline-form">
        <input required value={title} placeholder="e.g. Call about the advance" onChange={(e) => setTitle(e.target.value)} />
        <input type="datetime-local" required value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due" />
        <button className="b b-primary" disabled={!title.trim()}>Add</button>
      </form>
      {items === null ? <Spinner /> : items.map((r) => (
        <label className={`reminder ${r.done ? 'is-done' : ''} ${!r.done && new Date(r.due_at) < new Date() ? 'is-due' : ''}`} key={r.id}>
          <input type="checkbox" checked={r.done} onChange={async (e) => {
            await api.setReminderDone(r.id, e.target.checked)
            setItems((l) => l.map((x) => (x.id === r.id ? { ...x, done: !x.done } : x)))
          }} />
          <span>{r.title}</span>
          <small>{fmtDateTime(r.due_at)}</small>
          <button type="button" className="icon-btn" aria-label="Delete reminder" onClick={async (e) => { e.preventDefault(); await api.deleteReminder(r.id); setItems((l) => l.filter((x) => x.id !== r.id)) }}><Icon name="trash" size={14} /></button>
        </label>
      ))}
    </section>
  )
}
