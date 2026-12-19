import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import logo from '../assets/logo.png'
import * as api from './api.js'
import { can } from './api.js'
import { navigate, useRoute } from './router.js'
import { BookingsProvider, DraftProvider, MediaProvider, useAuth, useBookings, useDraft, useMedia } from './store.jsx'
import { ago, Icon, Spinner, useConfirm, useToast } from './ui.jsx'
import SetupSite from './pages/SetupSite.jsx'

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const Website = lazy(() => import('./pages/Website.jsx'))
const Venues = lazy(() => import('./pages/Venues.jsx'))
const Bookings = lazy(() => import('./pages/Bookings.jsx'))
const Calendar = lazy(() => import('./pages/Calendar.jsx'))
const Media = lazy(() => import('./pages/Media.jsx'))
const Offers = lazy(() => import('./pages/Offers.jsx'))
const Settings = lazy(() => import('./pages/Settings.jsx'))
const Team = lazy(() => import('./pages/Team.jsx'))
const History = lazy(() => import('./pages/History.jsx'))

export const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', min: 'editor', page: Dashboard },
  { id: 'website', label: 'Website content', icon: 'website', min: 'editor', page: Website },
  { id: 'venues', label: 'Venues', icon: 'venue', min: 'editor', page: Venues },
  { id: 'bookings', label: 'Bookings & enquiries', icon: 'bookings', min: 'admin', page: Bookings },
  { id: 'calendar', label: 'Calendar', icon: 'calendar', min: 'admin', page: Calendar },
  { id: 'media', label: 'Media library', icon: 'media', min: 'editor', page: Media },
  { id: 'offers', label: 'Offers & packages', icon: 'offers', min: 'editor', page: Offers },
  { id: 'settings', label: 'Settings', icon: 'settings', min: 'editor', page: Settings },
  { id: 'team', label: 'Team', icon: 'team', min: 'owner', page: Team },
  { id: 'history', label: 'Versions', icon: 'history', min: 'editor', page: History },
]

const COLLAPSE_KEY = 'found47-admin-collapsed'

export default function Shell() {
  const { role } = useAuth()
  return (
    <DraftProvider>
      <MediaProvider>
        <BookingsProvider enabled={can(role, 'admin')}>
          <Frame />
        </BookingsProvider>
      </MediaProvider>
    </DraftProvider>
  )
}

function Frame() {
  const { role, profile, guest } = useAuth()
  const draft = useDraft()
  const bookings = useBookings()
  const { parts } = useRoute()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1')
  const [mobileOpen, setMobileOpen] = useState(false)
  const items = NAV.filter((n) => can(role, n.min))
  const current = items.find((n) => n.id === parts[0]) ?? items[0]
  const Page = current.page
  const pending = bookings.items.filter((b) => b.status === 'pending').length

  useEffect(() => { localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0') }, [collapsed])
  useEffect(() => { setMobileOpen(false); document.querySelector('.main')?.scrollTo(0, 0) }, [parts[0]])
  useEffect(() => { document.title = `${current.label} | Admin` }, [current.label])

  return (
    <div className={`shell ${collapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-menu' : ''}`}>
      <aside className="side" aria-label="Main menu">
        <div className="side-top">
          <a href="#/dashboard" className="side-logo"><img src={logo} alt="Found47 admin" width={420} height={115} /></a>
          <button type="button" className="icon-btn side-collapse" onClick={() => setCollapsed((c) => !c)} aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}>
            <Icon name="collapse" />
          </button>
        </div>
        <nav className="side-nav">
          {items.map((n) => (
            <a key={n.id} href={`#/${n.id}`} className={n.id === current.id ? 'is-active' : ''} title={collapsed ? n.label : undefined}
              aria-current={n.id === current.id ? 'page' : undefined}>
              <Icon name={n.icon} />
              <span>{n.label}</span>
              {n.id === 'bookings' && pending > 0 && <b className="side-count">{pending}</b>}
            </a>
          ))}
        </nav>
        <div className="side-foot">
          <a href="/" target="_blank" rel="noopener" title="Open the live website"><Icon name="external" /><span>View website</span></a>
          <div className="side-user">
            <span className="avatar">{(profile.full_name || profile.email)[0].toUpperCase()}</span>
            <div><b>{profile.full_name || profile.email}</b><small>{guest ? 'No-login mode' : profile.role}</small></div>
            {!guest && (
              <button type="button" className="icon-btn" aria-label="Sign out" title="Sign out" onClick={async () => (await api.client()).auth.signOut()}>
                <Icon name="logout" />
              </button>
            )}
          </div>
        </div>
      </aside>
      <div className="side-scrim" onClick={() => setMobileOpen(false)} />

      <div className="main">
        <header className="top">
          <button type="button" className="icon-btn top-menu" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Icon name="menu" /></button>
          <GlobalSearch items={items} />
          <PublishBar />
        </header>
        <main className="page" id="page">
          {draft.loading ? <Spinner label="Loading your website…" />
            : draft.error ? <LoadError message={draft.error} retry={draft.reload} />
            : !draft.content ? <SetupSite />
            : (
              <AnimatePresence mode="wait">
                <motion.div key={current.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                  <Suspense fallback={<Spinner />}>
                    <Page />
                  </Suspense>
                </motion.div>
              </AnimatePresence>
            )}
        </main>
      </div>
    </div>
  )
}

function LoadError({ message, retry }) {
  const hint = /relation|does not exist|schema cache|function/i.test(message)
    ? 'The database tables are missing. Run the setup (see README: npm run db:setup).'
    : ''
  return (
    <div className="empty">
      <span className="empty-icon"><Icon name="alert" size={26} /></span>
      <h3>Couldn't load the website content</h3>
      <p>{message}</p>
      {hint && <p>{hint}</p>}
      <button type="button" className="b b-primary" onClick={retry}>Try again</button>
    </div>
  )
}

// Save draft / preview / publish, with the draft's state
function PublishBar() {
  const { role } = useAuth()
  const draft = useDraft()
  const toast = useToast()
  const confirm = useConfirm()
  const [busy, setBusy] = useState('')
  const canPublish = can(role, 'admin')

  async function save() {
    setBusy('save')
    try {
      await draft.save()
      toast('Draft saved')
      return true
    } catch (err) {
      if (/conflict/.test(err.message)) {
        const overwrite = await confirm({
          title: 'Someone else saved changes',
          body: 'Another team member saved the draft after you opened it. Overwrite their changes with yours, or cancel and reload to see theirs.',
          confirmLabel: 'Overwrite with mine',
          danger: true,
        })
        if (overwrite) {
          await draft.save({ force: true })
          toast('Draft saved')
          return true
        }
      } else toast(err.message, 'error')
      return false
    } finally {
      setBusy('')
    }
  }

  // Ctrl/Cmd + S saves the draft
  const saveRef = useRef(save)
  saveRef.current = save
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        saveRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  async function preview() {
    // Open the tab inside the click so pop-up blockers allow it, then point it at the preview
    const tab = window.open('about:blank', '_blank')
    if (draft.dirty && !(await save())) { tab?.close(); return }
    if (tab) tab.location.href = '/?preview=draft'
  }

  async function publish() {
    const note = await confirm({
      title: 'Publish to the live website?',
      body: 'Everyone visiting the website will see this version straight away. You can restore an earlier version from Versions at any time.',
      confirmLabel: 'Publish now',
      input: { label: 'What changed? (optional)', placeholder: 'e.g. New gallery photos', value: '' },
    })
    if (note === false) return
    setBusy('publish')
    try {
      const id = await draft.publish(note)
      toast(`Published version ${id}. The live website is updated.`)
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setBusy('')
    }
  }

  if (!draft.content) return null
  const status = draft.dirty ? ['warn', 'Unsaved changes'] : draft.unpublished ? ['info', 'Saved, not published'] : draft.published ? ['ok', 'Live'] : ['info', 'Not published yet']

  return (
    <div className="publish">
      <span className={`status is-${status[0]}`} title={draft.published ? `Version ${draft.published.id} published ${ago(draft.published.published_at)}` : ''}>
        <i />{status[1]}
      </span>
      <button type="button" className="b b-ghost" onClick={save} disabled={!draft.dirty || Boolean(busy)}>
        {busy === 'save' ? 'Saving…' : 'Save draft'}
      </button>
      <button type="button" className="b b-ghost" onClick={preview} disabled={Boolean(busy)}>
        <Icon name="eye" size={16} /> <span className="hide-sm">Preview</span>
      </button>
      {canPublish && (
        <button type="button" className="b b-primary" onClick={publish} disabled={Boolean(busy) || (!draft.dirty && !draft.unpublished && Boolean(draft.published))}>
          {busy === 'publish' ? 'Publishing…' : 'Publish'}
        </button>
      )}
    </div>
  )
}

// Searches pages, bookings, venues, offers and media
function GlobalSearch({ items }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const draft = useDraft()
  const media = useMedia()
  const bookings = useBookings()
  const ref = useRef(null)

  const results = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (term.length < 2) return []
    const has = (...v) => v.some((x) => String(x ?? '').toLowerCase().includes(term))
    const out = []
    items.filter((n) => has(n.label)).forEach((n) => out.push({ type: 'Page', label: n.label, to: `/${n.id}`, icon: n.icon }))
    bookings.items.filter((b) => has(b.name, b.phone, b.email, b.event_type)).slice(0, 6)
      .forEach((b) => out.push({ type: b.kind === 'booking' ? 'Booking' : 'Enquiry', label: `${b.name}${b.event_date ? ` · ${b.event_date}` : ''}`, to: `/bookings/${b.id}`, icon: 'bookings' }))
    const c = draft.content
    if (c) {
      c.venues.items.filter((v) => has(v.name, v.location)).forEach((v) => out.push({ type: 'Venue', label: v.name, to: `/venues/${v.id}`, icon: 'venue' }))
      c.offers.items.filter((o) => has(o.title)).forEach((o) => out.push({ type: 'Offer', label: o.title, to: `/offers/${o.id}`, icon: 'offers' }))
      c.services.items.filter((s) => has(s.title)).forEach((s) => out.push({ type: 'Event type', label: s.title, to: '/website/services', icon: 'website' }))
    }
    media.items.filter((m) => has(m.title, m.alt, m.event_type)).slice(0, 5)
      .forEach((m) => out.push({ type: 'Media', label: m.title || m.path.split('/').pop(), to: `/media/${m.id}`, icon: m.kind === 'video' ? 'video' : 'image' }))
    return out.slice(0, 12)
  }, [q, items, bookings.items, draft.content, media.items])

  useEffect(() => setActive(0), [q])
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement?.tagName)) {
        e.preventDefault()
        ref.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const go = (r) => {
    navigate(r.to)
    setQ('')
    setOpen(false)
    ref.current?.blur()
  }

  return (
    <div className="search" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <Icon name="search" size={17} />
      <input ref={ref} type="search" placeholder="Search bookings, venues, media…  ( / )" value={q} aria-label="Search the dashboard"
        onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true) }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
          if (e.key === 'Enter' && results[active]) go(results[active])
          if (e.key === 'Escape') { setQ(''); ref.current?.blur() }
        }} />
      {open && q.trim().length >= 2 && (
        <div className="search-pop" role="listbox">
          {results.length === 0 ? <p className="search-empty">No matches for “{q}”</p> : results.map((r, i) => (
            <button type="button" key={`${r.type}-${r.to}-${i}`} role="option" aria-selected={i === active}
              className={i === active ? 'is-active' : ''} onMouseEnter={() => setActive(i)} onClick={() => go(r)}>
              <Icon name={r.icon} size={16} />
              <span>{r.label}</span>
              <small>{r.type}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
