// All site content lives here. Source: Found47 Venue Tariff & Booking Guide.
import entrance from './assets/entrance.jpg'
import windows from './assets/windows.jpg'
import chairs from './assets/chairs.jpg'
import floors from './assets/floors.jpg'
import ringlight from './assets/ringlight.jpg'
import beams from './assets/beams.jpg'
import welcome from './assets/welcome.jpg'
import vanity from './assets/vanity.jpg'

export const WHATSAPP = '919677796832'
export const WHATSAPP_LABEL = '+91 96777 96832'
export const INSTAGRAM = 'found47.in'
export const HERO_PHOTO = chairs

// [title, text, optional photo]. Cards with a photo are shown wide.
export const EVENTS = [
  ['Birthdays', 'Birthday parties for every age.'],
  ['Celebrations', 'Personal events and small get-togethers.', welcome],
  ['Corporate events', 'Team meets, talks and client events.', beams],
  ['Workshops', 'Classes, hands-on sessions and training.'],
  ['Shoots', 'Photo and video shoots in a styled space.', ringlight],
  ['Meetups & launches', 'Community meetups and product launches.'],
]

export const PHOTOS = [
  [entrance, 'Step inside', 'Entrance hall with checkerboard floor'],
  [windows, 'Pink windows', 'Main room with pink framed windows'],
  [chairs, 'Rows of white chairs', 'Two rows of white chairs'],
  [floors, 'Checkerboard floors', 'Checkerboard floor across both halls'],
  [ringlight, 'Gold ring lights', 'Gold ring light on the ceiling'],
  [beams, 'Warm, glowing beams', 'Seating under warm ceiling beams'],
  [welcome, 'A little welcome', 'Welcome sign on an easel'],
  [vanity, 'The vanity corner', 'Vanity with marble counter and round mirror'],
]

// hourly: 1 to 3 hours. block: 4 hours and above.
export const RATES = {
  weekday: { label: 'Weekdays', hourly: 1500, block: 1250 },
  weekend: { label: 'Weekends', hourly: 1750, block: 1500 },
}

export const INCLUDED = ['Air conditioning', 'Basic furniture', 'Lighting', 'Wi-Fi', 'Vanity area', 'Washroom', 'Tabletop water arrangement']

export const STEPS = [
  ['Share your plan', 'Tell us what your event is and about any food arrangements.'],
  ['Pay the advance', 'Your booking is confirmed once we receive the agreed advance.'],
  ['Host your event', 'Set up, host and pack up within your booked time.'],
  ['Hand over', 'Leave the space tidy. We inspect it after every booking.'],
]

// Real guest quotes only: [quote, name, event]. The testimonials slider stays
// hidden while this list is empty, e.g.
// ['The room looked beautiful in every photo.', 'Priya S.', 'Birthday party'],
export const TESTIMONIALS = []

export const RULES = {
  'Planning your day': [
    ['Confirmation', 'Your booking is confirmed once we receive the advance payment.'],
    ['Event details', 'Tell us what your event is when you book. Ask us first if the event type changes.'],
    ['Food and catering', 'Tell us about any food or catering and get our okay first.'],
    ['Furniture', 'Basic furniture is included. Extra furniture or equipment costs extra.'],
    ['Parking', 'Parking is for two cars only. If you need valet, you arrange and pay for it.'],
    ['Time and overtime', 'Setup, decoration, the event and packing must all finish within your booked time. Extra time is charged at the hourly rate, if the space is free.'],
    ['Your guests', 'You are responsible for your guests, vendors and event team.'],
  ],
  'Leave it as you found it': [
    ['Walls and property', 'Please keep the walls clear of nails, pins, stickers, tape and hooks, and avoid writing on walls, doors or furniture.'],
    ['Fixtures', 'Need to move heavy furniture or fixtures? Just ask us first.'],
    ['Vanity', 'Please keep the basin and countertop dry. A quick wipe after use helps.'],
    ['Washroom', 'Please use the bins for tissues, napkins and sanitary items, and turn off the taps when done.'],
    ['Clean handover', 'Please take your things, decor and packaging with you and leave the space tidy.'],
    ['Inspection and damage', 'We check the space after every booking. Any damage or extra cleaning is charged to the booker.'],
  ],
}
