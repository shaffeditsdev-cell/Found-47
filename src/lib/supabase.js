// Supabase connection. The URL and publishable key are public by design; every
// permission is enforced by the database (see supabase/setup.sql).
export const SUPABASE_URL = import.meta.env.NEXT_PUBLIC_SUPABASE_URL ?? import.meta.env.VITE_SUPABASE_URL
export const SUPABASE_KEY =
  import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY)

export const MEDIA_BUCKET = 'media'
export const publicMediaUrl = (path) => `${SUPABASE_URL}/storage/v1/object/public/${MEDIA_BUCKET}/${path}`

// Error text from the database (e.g. a validation message) when there is one
async function errorMessage(res) {
  try {
    const body = await res.json()
    return body.message || body.error_description || body.error || res.statusText
  } catch {
    return res.statusText
  }
}

// Lightweight call to a database function for the public website
export async function rpc(fn, args = {}, { signal } = {}) {
  if (!isConfigured) throw new Error('Supabase is not configured')
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    signal,
  })
  if (!res.ok) throw new Error(await errorMessage(res))
  return res.status === 204 ? null : res.json()
}

// Full client (auth, storage, tables) for the admin dashboard and staff preview.
// Loaded on demand so the public website stays small.
let clientPromise
export function getSupabase() {
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    }),
  )
  return clientPromise
}
