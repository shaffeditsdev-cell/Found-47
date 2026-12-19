// Price rules. `rates` is content.rates: tiers.weekday / tiers.weekend each have
// an hourly rate and a lower block rate for bookings of `blockFrom` hours or more.
// Saturday and Sunday count as weekend.

export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN')
export const hourlyRate = (rates, tier, hours) =>
  hours >= rates.blockFrom ? rates.tiers[tier].block : rates.tiers[tier].hourly

// Noon avoids the date shifting across time zones
export const toDate = (iso) => new Date(iso + 'T12:00')
export const tierFor = (iso) => ([0, 6].includes(toDate(iso).getDay()) ? 'weekend' : 'weekday')

export function quote(rates, iso, hours) {
  const tier = tierFor(iso)
  const rate = hourlyRate(rates, tier, hours)
  return { tier, rate, total: rate * hours }
}
