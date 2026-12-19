import { useEffect, useState } from 'react'
import { isConfigured, rpc } from '../lib/supabase.js'

export const todayIso = () => {
  const d = new Date()
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

// Days that are blocked by the venue or already confirmed, for the next year.
// Fetched once per page load and shared by every form. venue_id null = all venues.
let request
function loadUnavailable() {
  if (!isConfigured) return Promise.resolve([])
  if (!request) {
    const from = todayIso()
    const to = new Date(Date.now() + 366 * 864e5).toISOString().slice(0, 10)
    request = rpc('get_unavailable_dates', { from_day: from, to_day: to }).catch(() => {
      request = null // let a later form try again
      return []
    })
  }
  return request
}

export function useUnavailableDates() {
  const [rows, setRows] = useState([])
  useEffect(() => {
    let alive = true
    loadUnavailable().then((r) => alive && setRows(r ?? []))
    return () => {
      alive = false
    }
  }, [])
  return (day, venueId) =>
    Boolean(day) && rows.some((r) => r.day === day && (!r.venue_id || !venueId || r.venue_id === venueId))
}

// Sends an enquiry or booking request to the database. Resolves to the new id.
export function submitEnquiry(payload) {
  if (!isConfigured) return Promise.reject(new Error('Online enquiries are not set up yet'))
  return rpc('submit_enquiry', { payload })
}
