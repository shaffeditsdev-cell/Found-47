// Decides what content the public website shows:
//   - ?preview=draft or ?preview=<version id>: staff preview (needs an admin login)
//   - otherwise the latest published version from Supabase
//   - if Supabase can't be reached: the last version this browser saw, else the defaults
import { DEFAULT_CONTENT } from '../content/defaults.js'
import { mergeContent } from '../content/utils.js'
import { getSupabase, isConfigured, rpc } from '../lib/supabase.js'

const CACHE_KEY = 'found47-site-cache'
const TIMEOUT_MS = 6000

export function previewRequest() {
  const p = new URLSearchParams(window.location.search).get('preview')
  if (!p) return null
  return p === 'draft' ? { version: null, label: 'Draft' } : { version: Number(p), label: `Version ${p}` }
}

export function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    return raw ? mergeContent(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data))
  } catch { /* full or blocked: the site still works without the cache */ }
}

export async function loadPreview({ version }) {
  const sb = await getSupabase()
  const { data: { session } } = await sb.auth.getSession()
  if (!session) throw new Error('Sign in to the admin dashboard to see previews.')
  const { data, error } = await sb.rpc('get_preview_site', { version_id: version })
  if (error) throw new Error(error.message)
  if (!data) throw new Error('There is nothing to preview yet.')
  return mergeContent(data)
}

export async function loadPublished() {
  if (!isConfigured) return { content: mergeContent(DEFAULT_CONTENT), source: 'defaults' }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    const data = await rpc('get_published_site', {}, { signal: ctrl.signal })
    if (data) {
      writeCache(data)
      return { content: mergeContent(data), source: 'live' }
    }
    return { content: mergeContent(DEFAULT_CONTENT), source: 'defaults' }
  } catch {
    return { content: readCache() ?? mergeContent(DEFAULT_CONTENT), source: 'offline' }
  } finally {
    clearTimeout(timer)
  }
}
