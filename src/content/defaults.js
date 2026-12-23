// The site document: everything the public website shows, editable from /admin.
// These defaults are Found47's real content (from the Venue Tariff & Booking Guide).
// They are used to seed the database once, and as a fallback if it can't be reached.
// Headings support *emphasis*: words between asterisks render in the italic serif.
import entrance from '../assets/entrance.jpg'
import windows from '../assets/windows.jpg'
import chairs from '../assets/chairs.jpg'
import floors from '../assets/floors.jpg'
import ringlight from '../assets/ringlight.jpg'
import beams from '../assets/beams.jpg'
import welcome from '../assets/welcome.jpg'
import vanity from '../assets/vanity.jpg'
import logo from '../assets/logo.png'
import logoTagline from '../assets/logo-tagline.png'

export const CONTENT_SCHEMA = 1

const photo = (url, caption, alt) => ({ id: caption.toLowerCase().replace(/[^a-z0-9]+/g, '-'), url, caption, alt, kind: 'image' })

const GALLERY = [
  photo(entrance, 'Step inside', 'Entrance hall with checkerboard floor'),
  photo(windows, 'Pink windows', 'Main room with pink framed windows'),
  photo(chairs, 'Rows of white chairs', 'Two rows of white chairs'),
  photo(floors, 'Checkerboard floors', 'Checkerboard floor across both halls'),
  photo(ringlight, 'Gold ring lights', 'Gold ring light on the ceiling'),
  photo(beams, 'Warm, glowing beams', 'Seating under warm ceiling beams'),
  photo(welcome, 'A little welcome', 'Welcome sign on an easel'),
  photo(vanity, 'The vanity corner', 'Vanity with marble counter and round mirror'),
]

const INCLUDED = ['Air conditioning', 'Basic furniture', 'Lighting', 'Wi-Fi', 'Vanity area', 'Washroom', 'Tabletop water arrangement']

export const DEFAULT_CONTENT = {
  schema: CONTENT_SCHEMA,

  brand: {
    name: 'Found47',
    tagline: 'Create. Connect. Curate.',
    logo,                 // nav logo (light, for dark backgrounds)
    logoFull: logoTagline, // footer logo with tagline
    colors: { ink: '#3c4945', navy: '#3c4945', sage: '#96a8a2', cream: '#f6f1e7', rose: '#c9a99e' },
    fonts: { heading: 'Montserrat', accent: 'Instrument Serif', body: 'Montserrat' },
  },

  intro: { enabled: true, style: 'signature', tagline: 'Event Space', oncePerSession: true, showSkip: true },

  seo: {
    title: 'Found47 | Event space by the hour or by the day',
    description: '1,300 sq ft air-conditioned event space for birthdays, workshops, shoots, meetups and corporate events. From ₹1,500 an hour. Book on WhatsApp.',
    image: chairs,
  },

  contact: {
    whatsapp: '919677796832',
    phone: '+91 96777 96832',
    email: '',
    address: '',
    mapUrl: '',
    instagram: 'found47.in',
    facebook: '',
    youtube: '',
  },

  sections: {
    film: true, // scroll-driven film behind the page (off = the classic hero)
    marquee: true,
    about: false,
    services: true,
    venues: true,
    gallery: true,
    rates: true,
    offers: true,
    steps: true,
    rules: true,
    testimonials: true,
    contact: true,
  },

  hero: {
    eyebrow: 'Create. Connect. Curate.',
    heading: 'A space made for *ideas*, celebrations and gatherings.',
    description: 'A 1,300 sq ft event space with a clean, good-looking interior. Bring your idea and the room does the rest. Book it by the hour, for half a day or for a full day.',
    media: { type: 'image', url: chairs, alt: 'Rows of white chairs under glowing ceiling beams', poster: '' },
    accentImage: ringlight,
    stats: [
      { value: '1,300', label: 'sq ft of event space' },
      { value: '1 to 8', label: 'hours per booking' },
      { value: 'AC + Wi-Fi', label: 'included' },
    ],
  },

  // Words over the scroll film. The clips themselves are set in components/film/timeline.js
  film: {
    chapters: [
      { eyebrow: 'Step inside', heading: 'A clean, *good-looking* interior.', text: '1,300 sq ft of air-conditioned event space across two connected halls.' },
      { eyebrow: 'What you can host', heading: 'Bring your idea. *The room does the rest.*', text: 'Birthdays, workshops, shoots, meetups and corporate events.' },
      { eyebrow: 'Book your way', heading: 'By the hour, half a day or *a full day.*', text: '' },
    ],
    windows: [
      { eyebrow: 'Take a closer look', heading: 'Warm light, *lovely details.*' },
      { eyebrow: 'Found47', heading: 'Create. Connect. *Curate.*' },
    ],
  },

  about: { eyebrow: 'About us', heading: '', body: '', image: '' },

  services: {
    eyebrow: 'What you can host',
    heading: 'Any good event, in *one beautiful room.*',
    note: 'Pick an event to see its price for your date.',
    items: [
      { id: 'birthdays', title: 'Birthdays', text: 'Birthday parties for every age.', image: '' },
      { id: 'celebrations', title: 'Celebrations', text: 'Personal events and small get-togethers.', image: welcome },
      { id: 'corporate', title: 'Corporate events', text: 'Team meets, talks and client events.', image: beams },
      { id: 'workshops', title: 'Workshops', text: 'Classes, hands-on sessions and training.', image: '' },
      { id: 'shoots', title: 'Shoots', text: 'Photo and video shoots in a styled space.', image: ringlight },
      { id: 'meetups', title: 'Meetups & launches', text: 'Community meetups and product launches.', image: '' },
    ],
  },

  venues: {
    eyebrow: 'Our spaces',
    heading: 'Find your *space.*',
    note: '',
    items: [
      {
        id: 'found47',
        name: 'Found47',
        description: 'A 1,300 sq ft air-conditioned event space with a clean, good-looking interior.',
        location: '',
        area: '1,300 sq ft',
        capacitySeated: null,
        capacityStanding: null,
        amenities: INCLUDED,
        photos: GALLERY.map((p) => p.url),
        cover: chairs,
        videos: [],
        priceFrom: 1250,
        priceUnit: 'hour',
        packages: [
          { id: 'half-day', name: 'Half day', price: 5000, details: '4 hours on a weekday (₹6,000 on weekends)' },
          { id: 'full-day', name: 'Full day', price: 10000, details: '8 hours on a weekday (₹12,000 on weekends)' },
        ],
        featured: true,
        available: true,
      },
    ],
  },

  gallery: {
    eyebrow: 'Take a tour',
    heading: 'Take a *look around.*',
    note: 'Tap any photo to see it larger.',
    items: GALLERY,
  },

  rates: {
    eyebrow: 'Tariff & inclusions',
    heading: 'Simple, *transparent* rates.',
    note: 'Rental fees for the venue, per booking.',
    blockFrom: 4, // bookings of this many hours or more use the lower block rate
    tiers: {
      weekday: { label: 'Weekdays', days: 'Mon – Fri', hourly: 1500, block: 1250 },
      weekend: { label: 'Weekends', days: 'Sat – Sun', hourly: 1750, block: 1500 },
    },
    included: INCLUDED,
    extraNote: 'Extra furniture and equipment are available at extra cost.',
  },

  offers: {
    eyebrow: 'Packages & offers',
    heading: 'Celebration *packages.*',
    items: [],
  },

  steps: {
    eyebrow: 'How booking works',
    heading: 'Four steps to *your event.*',
    items: [
      { title: 'Share your plan', text: 'Tell us what your event is and about any food arrangements.' },
      { title: 'Pay the advance', text: 'Your booking is confirmed once we receive the agreed advance.' },
      { title: 'Host your event', text: 'Set up, host and pack up within your booked time.' },
      { title: 'Hand over', text: 'Leave the space tidy. We inspect it after every booking.' },
    ],
  },

  rules: {
    eyebrow: 'Policies & guidelines',
    heading: 'Cancellations & *house rules.*',
    refunds: [
      { percent: 100, text: 'refund when you cancel 48 hours or more before your booking' },
      { percent: 50, text: 'refund when you cancel less than 48 hours before your booking' },
    ],
    reschedule: 'You can reschedule if we approve it and the date is free.',
    groups: [
      {
        title: 'Planning your day',
        items: [
          { title: 'Confirmation', text: 'Your booking is confirmed once we receive the advance payment.' },
          { title: 'Event details', text: 'Tell us what your event is when you book. Ask us first if the event type changes.' },
          { title: 'Food and catering', text: 'Tell us about any food or catering and get our okay first.' },
          { title: 'Furniture', text: 'Basic furniture is included. Extra furniture or equipment costs extra.' },
          { title: 'Parking', text: 'Parking is for two cars only. If you need valet, you arrange and pay for it.' },
          { title: 'Time and overtime', text: 'Setup, decoration, the event and packing must all finish within your booked time. Extra time is charged at the hourly rate, if the space is free.' },
          { title: 'Your guests', text: 'You are responsible for your guests, vendors and event team.' },
        ],
      },
      {
        title: 'Leave it as you found it',
        items: [
          { title: 'Walls and property', text: 'Please keep the walls clear of nails, pins, stickers, tape and hooks, and avoid writing on walls, doors or furniture.' },
          { title: 'Fixtures', text: 'Need to move heavy furniture or fixtures? Just ask us first.' },
          { title: 'Vanity', text: 'Please keep the basin and countertop dry. A quick wipe after use helps.' },
          { title: 'Washroom', text: 'Please use the bins for tissues, napkins and sanitary items, and turn off the taps when done.' },
          { title: 'Clean handover', text: 'Please take your things, decor and packaging with you and leave the space tidy.' },
          { title: 'Inspection and damage', text: 'We check the space after every booking. Any damage or extra cleaning is charged to the booker.' },
        ],
      },
    ],
    prohibited: 'Not permitted on the premises: smoking, liquor and any illegal activity.',
  },

  testimonials: { eyebrow: 'Kind words', heading: 'What our *guests say.*', items: [] },

  contactSection: {
    eyebrow: 'Enquire',
    heading: 'Tell us about *your event.*',
    note: 'Send your details and we will get back to you to confirm the date.',
  },

  // Answers come from the rates, rules and contact details above; `answers` adds the venue's own
  chat: {
    enabled: true,
    greeting: 'Hi! Ask me about prices, dates, what is included or the house rules.',
    answers: [], // { id, words: 'pets, dog', answer: '…' }
  },

  footer: { heading: 'Come see it *in person.*' },
}
