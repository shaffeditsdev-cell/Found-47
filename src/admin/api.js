// Data layer for the admin dashboard. Every call goes through Supabase with the
// signed-in user's session; the database's security rules decide what is allowed.
import { getSupabase, MEDIA_BUCKET, publicMediaUrl, SUPABASE_KEY, SUPABASE_URL } from '../lib/supabase.js'

export const ROLE_RANK = { owner: 3, admin: 2, editor: 1 }
export const can = (role, min) => (ROLE_RANK[role] ?? 0) >= ROLE_RANK[min]

let sb
export async function client() {
  sb ??= await getSupabase()
  return sb
}

// Throws the database's message (e.g. "Only admins can publish") on failure
function check({ data, error }) {
  if (error) throw new Error(error.message)
  return data
}

// ---------- Auth & profile ----------
// True when the database lets signed-out visitors use the dashboard (supabase/no-login.sql)
export async function isOpenDashboard() {
  const s = await client()
  const { data, error } = await s.rpc('can', { min_role: 'admin' })
  return !error && data === true
}
export const GUEST_PROFILE = { id: null, email: '', full_name: 'Found47 team', role: 'admin', guest: true }
export async function myProfile(userId) {
  const s = await client()
  return check(await s.from('profiles').select('*').eq('id', userId).maybeSingle())
}
export async function updateMyName(name) {
  const s = await client()
  check(await s.rpc('update_my_name', { new_name: name }))
}

// ---------- Site draft & versions ----------
export async function loadDraft() {
  const s = await client()
  return check(await s.from('site_draft').select('data, updated_at, updated_by').eq('id', 1).maybeSingle())
}
export async function saveDraft(data, base) {
  const s = await client()
  return check(await s.rpc('save_draft', { new_data: data, base }))
}
export async function publishSite(note) {
  const s = await client()
  return check(await s.rpc('publish_site', { note: note || null }))
}
export async function restoreVersion(id) {
  const s = await client()
  return check(await s.rpc('restore_version', { version_id: id }))
}
export async function listVersions() {
  const s = await client()
  return check(
    await s.from('site_versions').select('id, note, published_at, published_by_email').order('id', { ascending: false }).limit(100),
  )
}
export async function latestVersion() {
  const s = await client()
  return check(await s.from('site_versions').select('id, data, published_at, published_by_email').order('id', { ascending: false }).limit(1).maybeSingle())
}

// ---------- Media ----------
export async function listMedia() {
  const s = await client()
  return check(await s.from('media').select('*').order('created_at', { ascending: false }).limit(2000))
}
export async function updateMedia(id, patch) {
  const s = await client()
  return check(await s.from('media').update(patch).eq('id', id).select().single())
}
export async function deleteMedia(item) {
  const s = await client()
  const { error } = await s.storage.from(MEDIA_BUCKET).remove([item.path])
  if (error) throw new Error(error.message)
  check(await s.from('media').delete().eq('id', item.id))
}

const safeName = (name) =>
  String(name || 'file').toLowerCase().replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'file'
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' }

// Uploads with progress (supabase-js has no progress events, so this uses XHR
// against the same Storage endpoint with the user's access token).
export async function uploadFile(blob, { name, folder = 'library', onProgress, signal } = {}) {
  const s = await client()
  const { data: { session } } = await s.auth.getSession()
  const type = blob.type || 'application/octet-stream'
  const stamp = new Date().toISOString().slice(0, 10)
  const path = `${folder}/${stamp}/${safeName(name)}-${Math.random().toString(36).slice(2, 8)}.${EXT[type] ?? 'bin'}`

  await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${SUPABASE_URL}/storage/v1/object/${MEDIA_BUCKET}/${path}`)
    // Signed out (no-login mode): the publishable key alone acts as the public role
    if (session) xhr.setRequestHeader('Authorization', `Bearer ${session.access_token}`)
    xhr.setRequestHeader('apikey', SUPABASE_KEY)
    xhr.setRequestHeader('Content-Type', type)
    xhr.setRequestHeader('cache-control', 'max-age=31536000')
    xhr.setRequestHeader('x-upsert', 'false')
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total)
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve()
      let msg = xhr.statusText
      try { msg = JSON.parse(xhr.responseText).message || msg } catch { /* not JSON */ }
      reject(new Error(msg || `Upload failed (${xhr.status})`))
    }
    xhr.onerror = () => reject(new Error('Network error during upload'))
    xhr.onabort = () => reject(new DOMException('Upload cancelled', 'AbortError'))
    signal?.addEventListener('abort', () => xhr.abort())
    xhr.send(blob)
  })
  return { path, url: publicMediaUrl(path), type, size: blob.size }
}

export async function createMediaRow(row) {
  const s = await client()
  return check(await s.from('media').insert(row).select().single())
}

// ---------- Bookings ----------
export async function listBookings() {
  const s = await client()
  return check(await s.from('bookings').select('*').order('created_at', { ascending: false }).limit(5000))
}
export async function saveBooking(row) {
  const s = await client()
  if (row.id) {
    const { id, created_at, updated_at, ...patch } = row
    return check(await s.from('bookings').update(patch).eq('id', id).select().single())
  }
  return check(await s.from('bookings').insert({ ...row, source: 'admin' }).select().single())
}
export async function deleteBooking(id) {
  const s = await client()
  check(await s.from('bookings').delete().eq('id', id))
}
export async function listNotes(bookingId) {
  const s = await client()
  return check(await s.from('booking_notes').select('*').eq('booking_id', bookingId).order('created_at', { ascending: false }))
}
export async function addNote(bookingId, body, user) {
  const s = await client()
  return check(await s.from('booking_notes').insert({ booking_id: bookingId, body, author: user.id, author_email: user.email ?? 'Dashboard' }).select().single())
}
export async function deleteNote(id) {
  const s = await client()
  check(await s.from('booking_notes').delete().eq('id', id))
}
export async function listReminders({ bookingId, openOnly } = {}) {
  const s = await client()
  let q = s.from('reminders').select('*, bookings(name, event_date)').order('due_at')
  if (bookingId) q = q.eq('booking_id', bookingId)
  if (openOnly) q = q.eq('done', false)
  return check(await q)
}
export async function addReminder(row, user) {
  const s = await client()
  return check(await s.from('reminders').insert({ ...row, created_by: user.id }).select().single())
}
export async function setReminderDone(id, done) {
  const s = await client()
  check(await s.from('reminders').update({ done }).eq('id', id))
}
export async function deleteReminder(id) {
  const s = await client()
  check(await s.from('reminders').delete().eq('id', id))
}

// ---------- Calendar ----------
export async function listBlocked(from, to) {
  const s = await client()
  return check(await s.from('blocked_dates').select('*').gte('day', from).lte('day', to).order('day'))
}
export async function blockDate(day, venueId, reason, user) {
  const s = await client()
  return check(await s.from('blocked_dates').insert({ day, venue_id: venueId || null, reason: reason || null, created_by: user.id }).select().single())
}
export async function unblockDate(id) {
  const s = await client()
  check(await s.from('blocked_dates').delete().eq('id', id))
}

// ---------- Team ----------
export async function listTeam() {
  const s = await client()
  return check(await s.from('profiles').select('*').order('created_at'))
}
export async function setRole(memberId, role) {
  const s = await client()
  check(await s.rpc('set_member_role', { member: memberId, new_role: role || null }))
}
