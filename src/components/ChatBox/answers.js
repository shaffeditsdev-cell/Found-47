// The chat box's answers. Everything comes from the site's own content (rates, rules, inclusions,
// contact), so editing the dashboard updates the chat too. It never guesses: anything it does not
// know goes to WhatsApp.
import { inr, quote, tierFor, toDate } from '../../pricing.js'
import { plainText } from '../../content/utils.js'

const pad = (n) => String(n).padStart(2, '0')
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const NUMBERS = { one: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 }
const MONTH = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*'
export const MAX_HOURS = 8

// ---------- Reading the question ----------
export function readHours(t, rates) {
  if (/\bhalf[\s-]*(a[\s-]*)?day/.test(t)) return rates.blockFrom
  if (/\b(full|whole|entire|one)[\s-]*day\b|\ball[\s-]*day/.test(t)) return rates.blockFrom * 2
  const range = t.match(/\b(\d{1,2})\s*(am|pm)?\s*(?:to|-|–|till|until)\s*(\d{1,2})\s*(am|pm)\b/)
  if (range) {
    const clock = (h, half) => (Number(h) % 12) + (half === 'pm' ? 12 : 0)
    const end = clock(range[3], range[4])
    let start = clock(range[1], range[2] ?? range[4])
    if (!range[2] && start >= end) start = clock(range[1], 'am') // "10 to 2 pm"
    if (end > start) return end - start
  }
  const m = t.match(/\b(\d+(?:\.\d+)?|one|an|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[\s-]*(hours?|hrs?|h)\b/)
  return m ? (NUMBERS[m[1]] ?? Number(m[1])) : null
}

// A real date in the future, or { past: true }
export function readDate(t, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12)
  const plus = (n) => ({ iso: iso(new Date(today.getFullYear(), today.getMonth(), today.getDate() + n, 12)) })
  if (/day after tomorrow/.test(t)) return plus(2)
  if (/\b(tomorrow|tmrw|tmr)\b/.test(t)) return plus(1)
  if (/\b(today|tonight)\b/.test(t)) return plus(0)

  let day, month, year
  let m
  if ((m = t.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/))) [, year, month, day] = m.map(Number)
  else if ((m = t.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s+)?${MONTH}\\b(?:\\s*,?\\s*(\\d{4}))?`)))) {
    day = Number(m[1]); month = MONTHS.indexOf(m[2]) + 1; year = m[3] && Number(m[3])
  } else if ((m = t.match(new RegExp(`\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\s*(?:hours?|hrs?|people|guests))(?:\\s*,?\\s*(\\d{4}))?`)))) {
    day = Number(m[2]); month = MONTHS.indexOf(m[1]) + 1; year = m[3] && Number(m[3])
  } else if ((m = t.match(/\b(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?\b/)) && Number(m[2]) <= 12) {
    day = Number(m[1]); month = Number(m[2]); year = m[3] && Number(m[3].length === 2 ? `20${m[3]}` : m[3]) // day first, as in India
  }
  if (day) {
    const make = (y) => new Date(y, month - 1, day, 12)
    let d = make(year || today.getFullYear())
    if (d.getDate() !== day) return null // e.g. 31 February
    if (!year && d < today) d = make(today.getFullYear() + 1)
    return d < today ? { past: true } : { iso: iso(d) }
  }

  m = t.match(/\b(sun|mon|tue|wed|thu|fri|sat)(day|sday|nesday|rsday|urday|s|r|rs)?s?\b/)
  if (m && !(m[1] === 'sat' && !m[2] && /\bsat (down|in|on)\b/.test(t)) && !(m[1] === 'sun' && /\bsun(light|ny)/.test(t))) {
    return { ...plus((DAYS.indexOf(m[1]) - today.getDay() + 7) % 7), weekday: true }
  }
  return null
}

export const niceDate = (d) => toDate(d).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })

// ---------- Answers ----------
const list = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items[0] ?? '')
const hoursText = (n) => `${n} hour${n === 1 ? '' : 's'}`
const PRICE = { label: 'Open price calculator', href: '#calc' }
const ASK = { label: 'Ask on WhatsApp', whatsapp: true }

function rateLines(rates, only) {
  const half = rates.blockFrom
  return ['weekday', 'weekend'].filter((k) => !only || k === only).map((k) => {
    const t = rates.tiers[k]
    return `*${t.label}* (${t.days})\n1 hour: ${inr(t.hourly)}\nHalf day, ${half} hours: ${inr(t.block * half)}\nFull day, ${half * 2} hours: ${inr(t.block * half * 2)}`
  })
}

function priceAnswer(c, { hours, date, tier }) {
  const { rates } = c
  if (hours !== null && (hours > MAX_HOURS || hours <= 0)) {
    return { text: `Bookings run from 1 to ${MAX_HOURS} hours. For anything longer, please ask us and we will see what we can do.`, actions: [ASK, PRICE] }
  }
  if (hours && hours % 1) {
    return { text: `Our rates are per full hour. Shall I price ${hoursText(Math.floor(hours) || 1)} or ${hoursText(Math.ceil(hours))}?`, chips: [...new Set([Math.floor(hours) || 1, Math.ceil(hours)])].map(hoursText), actions: [PRICE] }
  }
  if (hours && date) {
    const q = quote(rates, date, hours)
    return { text: `${hoursText(hours)} on ${niceDate(date)} is *${inr(q.total)}*.\n${hours} × ${inr(q.rate)}, ${q.tier} rate.`, actions: [PRICE, ASK] }
  }
  if (hours) {
    const one = (k) => {
      const r = hours >= rates.blockFrom ? rates.tiers[k].block : rates.tiers[k].hourly
      return `${rates.tiers[k].label}: *${inr(r * hours)}* (${hours} × ${inr(r)})`
    }
    return { text: `For ${hoursText(hours)}:\n${(tier ? [tier] : ['weekday', 'weekend']).map(one).join('\n')}`, actions: [PRICE] }
  }
  const t = tier ?? (date && tierFor(date))
  return {
    text: `${date ? `${niceDate(date)} is at the ${t} rate.\n\n` : ''}${rateLines(rates, t).join('\n\n')}\n\nBookings of ${rates.blockFrom} hours or more get the lower hourly rate.`,
    chips: [`${rates.blockFrom} hours`, '6 hours', 'What is included?'],
    actions: [PRICE],
  }
}

function dateAnswer(c, { date, isTaken }) {
  if (!date) return { text: 'Which date do you have in mind? You can type it like “25 January” or “next Saturday”.', keep: 'date', actions: [ASK] }
  const nice = niceDate(date)
  return isTaken(date)
    ? { text: `Sorry, ${nice} is already booked. Try another date, or ask us about a different time.`, keep: 'date', actions: [ASK] }
    : { text: `I don’t see a booking on ${nice}, but please check with us to be sure. A date is only held once we receive the advance.`, chips: ['Price for 4 hours', 'How do I book?'], actions: [ASK, PRICE] }
}

// Dashboard rules whose title or text fits. The wording shown is always the venue's own.
function rule(c, words) {
  const items = c.rules.groups.flatMap((g) => g.items)
  const hit = items.find((r) => words.test(r.title)) ?? items.find((r) => words.test(r.text))
  return hit?.text
}
const orAsk = (text, fallback) => (text ? { text } : { text: fallback, actions: [ASK] })

function included(c, words, name) {
  const has = c.rates.included.find((x) => words.test(x))
  return has ? `Yes, ${name} is included in every booking.` : null
}

// Checked in order; up to two topics are answered together
const TOPICS = [
  ['refund', /refund|cancel|money back/, (c) => ({ text: [...c.rules.refunds.map((r) => `*${r.percent}%* ${plainText(r.text)}.`), c.rules.reschedule].filter(Boolean).join('\n') })],
  ['reschedule', /re-?schedul|postpone|(change|move|shift)\b.*\bdate|different date/, (c) => orAsk(c.rules.reschedule, 'Please ask us about changing your date.')],
  ['prohibited', /alcohol|liquor|drink(s|ing)?\b(?!ing water)|beer|wine|smok|vap(e|ing)|hookah|cigar|not allowed|prohibit|not permitted/, (c) => orAsk(c.rules.prohibited, 'Please check with us first.')],
  ['advance', /advance|deposit|pay(ment)?\b|upi|gpay|card\b|cash/, (c) => ({ text: `${rule(c, /confirm/i) ?? 'Your booking is confirmed once we receive the advance.'} We will tell you the amount and how to pay when you send your request.`, actions: [ASK] })],
  ['food', /food|cater|snack|\beat\b|lunch|dinner|\bcake\b|kitchen|cook/, (c) => orAsk(rule(c, /food|cater/i), 'Please ask us about food before you book.')],
  ['parking', /park(ing)?\b|valet|\bcars?\b|\bbikes?\b/, (c) => orAsk(rule(c, /parking/i), 'Please ask us about parking.')],
  ['decor', /decorat|\bdecor\b|balloon|\bwalls?\b|\bnails?\b|\btapes?\b|sticker|\bhang\b|backdrop|flowers/, (c) => orAsk([rule(c, /wall/i), rule(c, /^time|setup/i)].filter(Boolean).join('\n'), 'Please ask us about decorations.')],
  ['overtime', /over ?time|extra (time|hour)|extend|\blate\b|set ?up|pack(ing)? up|early access|run over/, (c) => orAsk(rule(c, /overtime|^time/i), 'Please ask us about extra time.')],
  ['damage', /damage|broke|clean(ing)?\b|inspect|tidy/, (c) => orAsk([rule(c, /clean/i), rule(c, /damage/i)].filter(Boolean).join('\n'), 'Please ask us about cleaning and damage.')],
  ['equipment', /projector|speaker|\bmics?\b|microphone|sound|music|\bdj\b|screen|\btv\b|equipment|extra (chairs?|tables?|furniture)/, (c) => ({ text: `${c.rates.extraNote || 'Please ask us about equipment.'} Tell us what you need and we will confirm if we have it.`, actions: [ASK] })],
  ['furniture', /chairs?\b|tables?\b|furniture|seat(s|ing)\b/, (c) => orAsk(rule(c, /furniture/i), 'Please ask us about furniture.')],
  ['wifi', /wi-?fi|internet/, (c) => orAsk(included(c, /wi-?fi|internet/i, 'Wi-Fi'), 'Please ask us about Wi-Fi.')],
  ['ac', /\ba\/?c\b|air[\s-]?con|cooling/, (c) => orAsk(included(c, /air|\bac\b/i, 'air conditioning'), 'Please ask us about air conditioning.')],
  ['washroom', /washroom|toilet|restroom|bathroom|vanity|changing room|make-?up/, (c) => {
    const has = c.rates.included.filter((x) => /washroom|toilet|vanity/i.test(x))
    return orAsk(has.length ? `Every booking includes: ${list(has.map((x) => x.toLowerCase()))}.` : null, 'Please ask us about the washroom.')
  }],
  ['included', /includ|ameniti|facilit|what do (i|we) get|provide|come with/, (c) => ({ text: `Every booking includes ${list(c.rates.included)}.${c.rates.extraNote ? `\n${c.rates.extraNote}` : ''}` })],
  ['capacity', /capacity|how many (people|guests|persons|pax)|\b\d+\s*(people|guests|persons|pax|members|kids)|accommodat|\bfit\b|guest limit/, (c) => {
    const v = c.venues.items.find((x) => x.capacitySeated || x.capacityStanding)
    const size = c.venues.items[0]?.area
    return v
      ? { text: `${v.name} holds ${[v.capacitySeated && `${v.capacitySeated} seated`, v.capacityStanding && `${v.capacityStanding} standing`].filter(Boolean).join(' and ')}.` }
      : { text: `${size ? `The space is ${size}. ` : ''}How many people fit depends on your layout, so tell us your guest count and we will confirm.`, actions: [ASK] }
  }],
  ['size', /\bsize\b|sq\.? ?(ft|feet)|square f|how (big|large)|\barea\b|dimension/, (c) => orAsk(c.venues.items.filter((v) => v.area).map((v) => `${v.name} is ${v.area}.`).join('\n'), 'Please ask us about the size.')],
  ['location', /where|locat|address|direction|\bmaps?\b|how (do i|to) (reach|get there)|landmark|which (area|city)/, (c) => (c.contact.address
    ? { text: `We are at ${c.contact.address}.`, actions: [c.contact.mapUrl && { label: 'Open map', url: c.contact.mapUrl }, ASK].filter(Boolean) }
    : { text: 'Message us on WhatsApp and we will send you the exact location.', actions: [ASK] })],
  ['visit', /visit|\btour\b|see (it|the (space|place|venue))|photos?\b(?!.*shoot)|pictures|look around|come (and )?see/, () => ({ text: 'You can look around in the photo tour on this page. To see it in person, message us and we will fix a time.', actions: [{ label: 'See the photos', href: '#tour' }, ASK] })],
  ['duration', /minimum|maximum|how long|how many hours|(min|max)\.? (hours|booking)/, (c) => ({ text: `You can book from 1 to ${MAX_HOURS} hours: by the hour, for half a day (${c.rates.blockFrom} hours) or a full day (${c.rates.blockFrom * 2} hours).`, actions: [PRICE] })],
  ['timing', /open(ing)? (time|hour)|what time|timings?|closing|24 ?(x|\/) ?7|midnight/, () => ({ text: 'I don’t have the opening times here. Tell us the time you need and we will confirm it.', actions: [ASK] })],
  ['offers', /discount|offers?\b|package|deal|negotia|cheaper|coupon/, (c) => ({ text: `Bookings of ${c.rates.blockFrom} hours or more cost less per hour: ${inr(c.rates.tiers.weekday.block)} instead of ${inr(c.rates.tiers.weekday.hourly)} on weekdays, and ${inr(c.rates.tiers.weekend.block)} instead of ${inr(c.rates.tiers.weekend.hourly)} on weekends.`, actions: [PRICE, ASK] })],
  ['book', /how (do|can|to)\b.*\b(book|reserve)|book(ing)? (process|steps|work)|\bi want to book|\breserve\b|^book\b|how does (it|booking) work/, (c) => ({ text: c.steps.items.map((s, i) => `${i + 1}. *${s.title}.* ${s.text}`).join('\n'), actions: [PRICE, ASK] })],
  ['contact', /contact|phone|\bcall\b|number|whats ?app|email|instagram|talk to|human|person|owner|manager/, (c) => ({ text: [c.contact.phone && `Call or WhatsApp: ${c.contact.phone}`, c.contact.email && `Email: ${c.contact.email}`, c.contact.instagram && `Instagram: @${c.contact.instagram}`].filter(Boolean).join('\n'), actions: [ASK] })],
  ['events', /what (can|kind|type|events?)\b.*\b(host|events?|do)|type of event|birthday|private|celebrat|corporate|workshop|shoot|meet-?up|launch|wedding|reception|engagement|baby shower|anniversary|party|class(es)?\b|training|event\b/, (c, { t }) => {
    const hit = c.services.items.filter((s) => s.title.toLowerCase().split(/\W+/).some((w) => w.length > 5 && t.includes(w.replace(/s$/, ''))))
    return hit.length
      ? { text: `Yes, we host those. ${hit.map((s) => s.text).join(' ')}`, chips: ['What does it cost?', 'What is included?'], actions: [PRICE] }
      : { text: `We host ${list(c.services.items.map((s) => s.title.trim().toLowerCase()))}. Planning something else? Just ask us.`, actions: [ASK, PRICE] }
  }],
]

const PRICE_WORDS = /price|pricing|cost|rates?\b|tariff|charge|how much|fees?\b|rent(al)?\b|quote|budget|₹|\brs\b/
const DATE_WORDS = /availab|\bfree\b|vacant|booked|\bopen on\b|which dates?/
// "Is parking free?" asks about money for something else, not about the calendar
const NOT_A_DATE = /free (parking|wi-?fi|food|water)|(parking|wi-?fi|water|visit|cancell?ation) (is )?free/

export const STARTERS = ['What does it cost?', 'Is my date free?', 'What is included?', 'Cancellation policy']

// memory carries the hours, date and topic between questions, so "and on Sunday?" works
export function reply(text, content, { isTaken = () => false, memory = {}, now } = {}) {
  const t = text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim()
  const { rates } = content
  const hours = readHours(t, rates)
  const when = readDate(t, now)
  const tier = /week ?ends?\b/.test(t) ? 'weekend' : /week ?days?\b/.test(t) ? 'weekday' : null
  const next = { hours: hours ?? memory.hours ?? null, date: when?.iso ?? (tier ? null : memory.date) ?? null, tier: tier ?? (when ? null : memory.tier) ?? null }
  const done = (a, topic) => ({ ...a, memory: { ...next, topic, wait: a.keep } })

  // The venue's own questions and answers come first
  const own = (content.chat.answers ?? []).find((a) => a.answer?.trim() && String(a.words ?? '').toLowerCase().split(',').map((w) => w.trim()).filter(Boolean).some((w) => ` ${t.replace(/[^\p{L}\p{N}\s]/gu, ' ')} `.includes(` ${w} `)))
  if (own) return done({ text: own.answer.trim() }, 'own')

  if (when?.past) return done({ text: 'That date has already passed. Which date would you like?', keep: 'date' }, 'date')

  const asksPrice = PRICE_WORDS.test(t)
  const asksDate = DATE_WORDS.test(t) && !NOT_A_DATE.test(t)
  const topics = TOPICS.filter(([, words]) => words.test(t))
  // An event type is only the subject of the question if nothing more specific was asked
  const specific = topics.filter(([id]) => id !== 'events' && id !== 'duration')

  if (asksDate) {
    const a = dateAnswer(content, { date: when?.iso ?? null, isTaken })
    if (asksPrice && when) a.text += `\n\n${priceAnswer(content, next).text}`
    return done(a, 'date')
  }
  if (asksPrice && !specific.length) return done(priceAnswer(content, { hours: next.hours, date: next.date, tier: next.tier }), 'price')
  if (specific.length) {
    const answers = specific.slice(0, 2).map(([, , fn]) => fn(content, { t }))
    if (asksPrice && (hours || when || tier)) answers.push(priceAnswer(content, next))
    const actions = answers.flatMap((a) => a.actions ?? [])
    return done({
      text: answers.map((a) => a.text).join('\n\n'),
      chips: answers.length === 1 ? answers[0].chips : undefined,
      actions: actions.filter((a, i) => actions.findIndex((b) => b.label === a.label) === i),
    }, specific[0][0])
  }
  if (when && memory.wait === 'date') return done(dateAnswer(content, { date: when.iso, isTaken }), 'date')
  if (hours || when || tier) return done(priceAnswer(content, next), 'price')
  if (topics.length) return done(topics[0][2](content, { t }), topics[0][0])

  if (/^(hi+|hello|hey+|namaste|vanakkam|good (morning|afternoon|evening))\b/.test(t)) return done({ text: 'Hello! What would you like to know?', chips: STARTERS }, 'hello')
  if (/\b(thanks?|thank you|thx|great|perfect|awesome|ok(ay)?|cool)\b/.test(t)) return done({ text: 'You’re welcome! Anything else?', chips: ['How do I book?'], actions: [ASK] }, 'thanks')
  if (/\b(bye|goodbye|see you)\b/.test(t)) return done({ text: 'Bye! We hope to host you soon.' }, 'bye')
  return done({ text: 'I don’t have an answer for that. Send it to us on WhatsApp and we will reply there.', chips: STARTERS.slice(0, 3), actions: [ASK] }, null)
}
