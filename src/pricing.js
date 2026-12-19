import { RATES } from './data.js'

export const inr = (n) => '₹' + n.toLocaleString('en-IN')
export const hourlyRate = (tier, hours) => (hours >= 4 ? RATES[tier].block : RATES[tier].hourly)

// Noon avoids the date shifting across time zones
export const toDate = (iso) => new Date(iso + 'T12:00')
export const tierFor = (iso) => ([0, 6].includes(toDate(iso).getDay()) ? 'weekend' : 'weekday')

export function quote(iso, hours) {
  const tier = tierFor(iso)
  const rate = hourlyRate(tier, hours)
  return { tier, rate, total: rate * hours }
}
