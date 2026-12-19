import { DEFAULT_CONTENT } from './defaults.js'

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

// Fill anything missing from `data` with the defaults. Objects merge key by key;
// arrays and plain values from `data` win, so deleting list items sticks.
export function mergeContent(data, base = DEFAULT_CONTENT) {
  if (!isObject(data)) return structuredClone(base)
  const out = {}
  for (const key of new Set([...Object.keys(base), ...Object.keys(data)])) {
    const b = base[key]
    const d = data[key]
    if (d === undefined) out[key] = structuredClone(b)
    else if (isObject(b) && isObject(d)) out[key] = mergeContent(d, b)
    else out[key] = d
  }
  return out
}

export const newId = () =>
  (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`).slice(0, 13)

export const digits = (s) => String(s ?? '').replace(/\D/g, '')

export const whatsappLink = (contact, text) =>
  `https://wa.me/${digits(contact.whatsapp)}${text ? `?text=${encodeURIComponent(text)}` : ''}`

export const instagramLink = (handle) => `https://instagram.com/${String(handle).replace(/^@/, '')}`

export const plainText = (s) => String(s ?? '').replace(/\*/g, '')

// Offers that should show right now
export function liveOffers(offers, today = new Date().toISOString().slice(0, 10)) {
  return (offers ?? []).filter(
    (o) => o.published && (!o.validFrom || o.validFrom <= today) && (!o.validTo || o.validTo >= today),
  )
}
