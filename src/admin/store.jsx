import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { mergeContent } from '../content/utils.js'
import * as api from './api.js'

// ---------- Session ----------
const AuthCtx = createContext(null)
export const useAuth = () => useContext(AuthCtx)
export const AuthProvider = AuthCtx.Provider

// ---------- Helpers ----------
// JSON with sorted keys, so two documents compare equal whatever their key order
// (Postgres jsonb reorders keys).
export function canon(value) {
  if (Array.isArray(value)) return `[${value.map(canon).join(',')}]`
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().filter((k) => value[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canon(value[k])}`).join(',')}}`
  }
  return JSON.stringify(value ?? null)
}

// Immutable set by path: setIn(obj, ['hero', 'stats', 0, 'value'], '1,300')
export function setIn(obj, path, value) {
  if (!path.length) return value
  const [key, ...rest] = path
  const copy = Array.isArray(obj) ? [...obj] : { ...(obj ?? {}) }
  copy[key] = setIn(copy[key], rest, value)
  return copy
}

// Every place a URL is used in the document, as readable labels
export function findUsage(content, url, path = []) {
  if (!url || content == null) return []
  if (typeof content === 'string') return content === url ? [path] : []
  if (typeof content !== 'object') return []
  return Object.entries(content).flatMap(([k, v]) => findUsage(v, url, [...path, k]))
}
export const usageLabel = (path) => {
  const names = { hero: 'Hero', gallery: 'Gallery', venues: 'Venues', services: 'Events', brand: 'Branding', seo: 'SEO', about: 'About', offers: 'Offers', testimonials: 'Testimonials' }
  return names[path[0]] ?? path[0]
}

// Replace a URL everywhere in the document. With to = '', list entries that are
// the URL (or objects whose url is it) are dropped and single fields are cleared.
export function replaceUrl(content, from, to) {
  if (typeof content === 'string') return content === from ? to : content
  if (Array.isArray(content)) {
    const mapped = content
      .filter((v) => to !== '' || !(v === from || (v && typeof v === 'object' && v.url === from)))
      .map((v) => replaceUrl(v, from, to))
    return mapped
  }
  if (content && typeof content === 'object') {
    return Object.fromEntries(Object.entries(content).map(([k, v]) => [k, replaceUrl(v, from, to)]))
  }
  return content
}

// ---------- Draft website document ----------
const DraftCtx = createContext(null)
export const useDraft = () => useContext(DraftCtx)

export function DraftProvider({ children }) {
  const [state, setState] = useState({ loading: true, error: '' })
  const [content, setContent] = useState(null)
  const [savedCanon, setSavedCanon] = useState('')
  const [publishedCanon, setPublishedCanon] = useState('')
  const [published, setPublished] = useState(null) // { id, published_at, published_by_email }
  const [publishedContent, setPublishedContent] = useState(null)
  const [hasDraft, setHasDraft] = useState(false)
  const [saving, setSaving] = useState(false)
  const baseRef = useRef(null)

  const load = useCallback(async () => {
    setState({ loading: true, error: '' })
    try {
      const [draft, latest] = await Promise.all([api.loadDraft(), api.latestVersion()])
      const pubContent = latest ? mergeContent(latest.data) : null
      setPublished(latest ? { id: latest.id, published_at: latest.published_at, published_by_email: latest.published_by_email } : null)
      setPublishedCanon(pubContent ? canon(pubContent) : '')
      setPublishedContent(pubContent)
      const doc = draft ? mergeContent(draft.data) : pubContent
      baseRef.current = draft?.updated_at ?? null
      setHasDraft(Boolean(draft))
      setContent(doc)
      setSavedCanon(doc && draft ? canon(doc) : '')
      setState({ loading: false, error: '' })
    } catch (err) {
      setState({ loading: false, error: err.message })
    }
  }, [])

  useEffect(() => { load() }, [load])

  const currentCanon = useMemo(() => (content ? canon(content) : ''), [content])
  const dirty = Boolean(content) && currentCanon !== savedCanon
  const unpublished = Boolean(content) && (hasDraft ? savedCanon !== publishedCanon : false)

  const save = useCallback(async ({ force = false } = {}) => {
    if (!content) return
    setSaving(true)
    try {
      const stamp = await api.saveDraft(content, force ? null : baseRef.current)
      baseRef.current = stamp
      setHasDraft(true)
      setSavedCanon(canon(content))
      return true
    } finally {
      setSaving(false)
    }
  }, [content])

  const publish = useCallback(async (note) => {
    if (dirty) await save()
    const id = await api.publishSite(note)
    const latest = await api.latestVersion()
    setPublished({ id, published_at: latest?.published_at, published_by_email: latest?.published_by_email })
    const pub = latest ? mergeContent(latest.data) : null
    setPublishedCanon(pub ? canon(pub) : '')
    setPublishedContent(pub)
    return id
  }, [dirty, save])

  // Change part of the document: update(['hero', 'heading'], 'New')
  const update = useCallback((path, value) => {
    setContent((c) => setIn(c, path, typeof value === 'function' ? value(path.reduce((o, k) => o?.[k], c)) : value))
  }, [])

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return
    const onLeave = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', onLeave)
    return () => window.removeEventListener('beforeunload', onLeave)
  }, [dirty])

  const value = { ...state, content, setContent, update, dirty, unpublished, published, publishedContent, hasDraft, saving, save, publish, reload: load }
  return <DraftCtx.Provider value={value}>{children}</DraftCtx.Provider>
}

// ---------- Media library ----------
const MediaCtx = createContext(null)
export const useMedia = () => useContext(MediaCtx)

export function MediaProvider({ children }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    setLoading(true)
    try {
      setItems(await api.listMedia())
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => { load() }, [load])
  const add = useCallback((row) => setItems((list) => [row, ...list]), [])
  const replace = useCallback((row) => setItems((list) => list.map((m) => (m.id === row.id ? row : m))), [])
  const remove = useCallback((id) => setItems((list) => list.filter((m) => m.id !== id)), [])
  return <MediaCtx.Provider value={{ items, loading, error, reload: load, add, replace, remove }}>{children}</MediaCtx.Provider>
}

// ---------- Bookings (admins only) ----------
const BookingsCtx = createContext(null)
export const useBookings = () => useContext(BookingsCtx)

export function BookingsProvider({ enabled, children }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!enabled) return
    try {
      setItems(await api.listBookings())
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [enabled])

  // Refresh when the tab comes back into focus, and every minute while open,
  // so new enquiries from the website show up without a reload
  useEffect(() => {
    if (!enabled) return
    load()
    const onFocus = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onFocus)
    const t = setInterval(onFocus, 60000)
    return () => {
      document.removeEventListener('visibilitychange', onFocus)
      clearInterval(t)
    }
  }, [enabled, load])

  const upsert = useCallback((row) => setItems((list) => (list.some((b) => b.id === row.id) ? list.map((b) => (b.id === row.id ? row : b)) : [row, ...list])), [])
  const remove = useCallback((id) => setItems((list) => list.filter((b) => b.id !== id)), [])
  return <BookingsCtx.Provider value={{ items, loading, error, reload: load, upsert, remove, enabled }}>{children}</BookingsCtx.Provider>
}
