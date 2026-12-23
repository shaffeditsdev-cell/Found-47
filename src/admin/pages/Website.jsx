import { useState } from 'react'
import { newId } from '../../content/utils.js'
import { MediaField, MediaPicker, MediaThumb } from '../media.jsx'
import { useRoute } from '../router.js'
import { useDraft } from '../store.jsx'
import { Card, Icon, ListEditor, NumberField, Select, Tags, Text, Toggle } from '../ui.jsx'

const TABS = [
  ['hero', 'Hero'],
  ['sections', 'Show / hide sections'],
  ['about', 'About'],
  ['services', 'Event types'],
  ['gallery', 'Gallery'],
  ['rates', 'Pricing'],
  ['steps', 'Booking steps'],
  ['rules', 'Policies & rules'],
  ['testimonials', 'Testimonials'],
  ['contact', 'Contact & footer'],
]

export const HEADING_HINT = 'Put *asterisks* around words to show them in the italic accent font.'

// Eyebrow / heading / note for a section
export function SectionText({ path, note = true }) {
  const { content, update } = useDraft()
  const s = content[path]
  return (
    <div className="grid2">
      <Text label="Small label above the heading" value={s.eyebrow} onChange={(v) => update([path, 'eyebrow'], v)} />
      <Text label="Heading" hint={HEADING_HINT} value={s.heading} onChange={(v) => update([path, 'heading'], v)} />
      {note && 'note' in s && <Text label="Short note" wide value={s.note} onChange={(v) => update([path, 'note'], v)} />}
    </div>
  )
}

export default function Website() {
  const { parts } = useRoute()
  const tab = TABS.some(([id]) => id === parts[1]) ? parts[1] : 'hero'
  const Panel = PANELS[tab]
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Website content</h1>
          <p>Edit any part of the public website. Changes are saved as a draft: preview them, then publish.</p>
        </div>
      </div>
      <div className="tabs" role="tablist">
        {TABS.map(([id, label]) => (
          <a key={id} role="tab" href={`#/website/${id}`} aria-selected={tab === id} className={tab === id ? 'is-on' : ''}>{label}</a>
        ))}
      </div>
      <Panel />
    </>
  )
}

function HeroPanel() {
  const { content, update } = useDraft()
  const h = content.hero
  const bg = h.background ?? { type: 'none', url: '', opacity: 0.35 }
  return (
    <>
      <Card title="Text">
        <div className="grid2">
          <Text label="Small label above the heading" value={h.eyebrow} onChange={(v) => update(['hero', 'eyebrow'], v)} />
          <Text label="Main heading" hint={HEADING_HINT} value={h.heading} onChange={(v) => update(['hero', 'heading'], v)} multiline rows={2} />
          <Text label="Description" wide multiline rows={3} value={h.description} onChange={(v) => update(['hero', 'description'], v)} />
        </div>
      </Card>
      <Card title="Words over the scroll film">
        {[['chapters', 'Chapter'], ['windows', 'Break between sections']].map(([group, name]) => content.film[group].map((c, i) => (
          <div className="grid2" key={group + i}>
            <Text label={`${name} ${i + 1}: small label`} value={c.eyebrow} onChange={(v) => update(['film', group, i, 'eyebrow'], v)} />
            <Text label={`${name} ${i + 1}: heading`} hint={HEADING_HINT} value={c.heading} onChange={(v) => update(['film', group, i, 'heading'], v)} />
            {'text' in c && <Text label={`${name} ${i + 1}: text`} wide value={c.text} onChange={(v) => update(['film', group, i, 'text'], v)} />}
          </div>
        )))}
      </Card>
      <Card title="Main picture or video">
        <div className="grid2">
          <Select label="Type" value={h.media.type} options={[['image', 'Photo'], ['video', 'Video']]} onChange={(v) => update(['hero', 'media'], { ...h.media, type: v, url: '' })} />
          <Text label="Description for screen readers" value={h.media.alt} onChange={(v) => update(['hero', 'media', 'alt'], v)} />
          <MediaField label={h.media.type === 'video' ? 'Video' : 'Photo'} kind={h.media.type} aspect={528 / 630} value={h.media.url} allowRemove={false}
            hint="Shown in the arch on the right. Portrait photos work best." onChange={(v) => update(['hero', 'media', 'url'], v)} />
          {h.media.type === 'video' && (
            <MediaField label="Poster image (shown while the video loads)" value={h.media.poster} onChange={(v) => update(['hero', 'media', 'poster'], v)} />
          )}
          <MediaField label="Small round accent photo" value={h.accentImage} onChange={(v) => update(['hero', 'accentImage'], v)} aspect={1} />
        </div>
      </Card>
      <Card title="Background">
        <div className="grid2">
          <Select label="Background" value={bg.type} options={[['none', 'Pattern only (default)'], ['image', 'Photo'], ['video', 'Video']]}
            onChange={(v) => update(['hero', 'background'], { ...bg, type: v, url: v === bg.type ? bg.url : '' })} />
          {bg.type !== 'none' && (
            <NumberField label="Strength (0 to 1)" min={0} max={1} step={0.05} value={bg.opacity ?? 0.35} onChange={(v) => update(['hero', 'background', 'opacity'], v ?? 0.35)} />
          )}
          {bg.type !== 'none' && (
            <MediaField label={bg.type === 'video' ? 'Background video' : 'Background photo'} kind={bg.type} value={bg.url} onChange={(v) => update(['hero', 'background', 'url'], v)} />
          )}
        </div>
      </Card>
      <Card title="Highlights under the text">
        <ListEditor items={h.stats} onChange={(v) => update(['hero', 'stats'], v)} newItem={() => ({ value: '', label: '' })} addLabel="Add highlight"
          itemLabel={(s) => [s.value, s.label].filter(Boolean).join(' ')}
          render={(s, set) => (
            <div className="grid2">
              <Text label="Value" hint="Numbers count up, e.g. 1,300 or 1 to 8" value={s.value} onChange={(v) => set({ value: v })} />
              <Text label="Label" value={s.label} onChange={(v) => set({ label: v })} />
            </div>
          )} />
      </Card>
    </>
  )
}

const SECTION_LABELS = [
  ['film', 'Scroll film', 'The 3D walkthrough behind the page. Off shows the classic hero with the arch photo.'],
  ['marquee', 'Scrolling event names band', 'Uses the event types.'],
  ['about', 'About', 'Needs a heading or text in the About tab.'],
  ['services', 'Event types', ''],
  ['venues', 'Venues', ''],
  ['gallery', 'Gallery / tour', ''],
  ['rates', 'Pricing and calculator', ''],
  ['offers', 'Offers & packages', 'Only shows while at least one offer is published and valid.'],
  ['steps', 'Booking steps', ''],
  ['rules', 'Policies & rules', ''],
  ['testimonials', 'Testimonials', 'Only shows once you add real guest quotes.'],
  ['contact', 'Enquiry form', ''],
]

function SectionsPanel() {
  const { content, update } = useDraft()
  return (
    <Card title="Sections on the home page">
      <p className="card-note">Turn sections off to hide them from the website without deleting their content. Sections with nothing to show stay hidden automatically.</p>
      {SECTION_LABELS.map(([key, label, hint]) => (
        <Toggle key={key} label={label} hint={hint} checked={content.sections[key]} onChange={(v) => update(['sections', key], v)} />
      ))}
    </Card>
  )
}

function AboutPanel() {
  const { content, update } = useDraft()
  const a = content.about
  return (
    <Card title="About section">
      <div className="grid2">
        <Text label="Small label" value={a.eyebrow} onChange={(v) => update(['about', 'eyebrow'], v)} />
        <Text label="Heading" hint={HEADING_HINT} value={a.heading} onChange={(v) => update(['about', 'heading'], v)} />
        <Text label="Text" hint="Leave a blank line between paragraphs." wide multiline rows={7} value={a.body} onChange={(v) => update(['about', 'body'], v)} />
        <MediaField label="Photo" value={a.image} onChange={(v) => update(['about', 'image'], v)} aspect={528 / 630} />
        <Text label="Photo description (for screen readers)" value={a.imageAlt} onChange={(v) => update(['about', 'imageAlt'], v)} />
      </div>
      {!content.sections.about && (
        <p className="inline-note"><Icon name="eye" size={15} /> This section is switched off. <a href="#/website/sections">Turn it on</a> to show it.</p>
      )}
    </Card>
  )
}

function ServicesPanel() {
  const { content, update } = useDraft()
  return (
    <>
      <Card title="Section text"><SectionText path="services" /></Card>
      <Card title="Event types">
        <p className="card-note">Each card prefills the price calculator. Cards are numbered in this order and get a soft pastel colour automatically.</p>
        <ListEditor items={content.services.items} onChange={(v) => update(['services', 'items'], v)}
          newItem={() => ({ id: newId(), title: '', text: '', image: '' })} addLabel="Add event type" itemLabel={(s) => s.title}
          render={(s, set) => (
            <div className="grid2">
              <Text label="Name" value={s.title} onChange={(v) => set({ title: v })} />
              <Text label="Short description" value={s.text} onChange={(v) => set({ text: v })} />
            </div>
          )} />
      </Card>
    </>
  )
}

function GalleryPanel() {
  const { content, update } = useDraft()
  const [picking, setPicking] = useState(false)
  const items = content.gallery.items
  const add = (media) => update(['gallery', 'items'], [
    ...items,
    ...media.filter((m) => !items.some((g) => g.url === m.url)).map((m) => ({ id: newId(), url: m.url, caption: m.title ?? '', alt: m.alt ?? '', kind: m.kind })),
  ])
  return (
    <>
      <Card title="Section text"><SectionText path="gallery" /></Card>
      <Card title={`Photos & videos (${items.length})`} actions={<button type="button" className="b b-primary" onClick={() => setPicking(true)}><Icon name="plus" size={16} /> Add from library</button>}>
        <p className="card-note">Drag to reorder. The first photo is the cover of the tour. Every photo is shown in the same tall frame.</p>
        <ListEditor items={items} onChange={(v) => update(['gallery', 'items'], v)} itemLabel={(g) => g.caption || 'Untitled'}
          render={(g, set, i) => (
            <div className="gal-row">
              <MediaThumb url={g.url} className="gal-thumb" />
              <div className="grid2">
                <Text label="Caption" value={g.caption} onChange={(v) => set({ caption: v })} />
                <Text label="Description for screen readers" value={g.alt} onChange={(v) => set({ alt: v })} />
                <MediaField label="File" kind={g.kind === 'video' ? 'video' : 'image'} aspect={528 / 700} value={g.url} allowRemove={false} onChange={(v) => set({ url: v })} />
                {i > 0 && (
                  <button type="button" className="b b-soft" onClick={() => update(['gallery', 'items'], [g, ...items.filter((_, j) => j !== i)])}>
                    <Icon name="star" size={15} /> Make cover (move to first)
                  </button>
                )}
              </div>
            </div>
          )} />
      </Card>
      <MediaPicker open={picking} onClose={() => setPicking(false)} multiple kind="any" onPick={add} title="Add to the gallery" />
    </>
  )
}

function RatesPanel() {
  const { content, update } = useDraft()
  const r = content.rates
  const tier = (key, label) => (
    <Card title={label}>
      <div className="grid2">
        <Text label="Name" value={r.tiers[key].label} onChange={(v) => update(['rates', 'tiers', key, 'label'], v)} />
        <Text label="Days" value={r.tiers[key].days} onChange={(v) => update(['rates', 'tiers', key, 'days'], v)} />
        <NumberField label="Hourly rate (₹), short bookings" min={0} value={r.tiers[key].hourly} onChange={(v) => update(['rates', 'tiers', key, 'hourly'], v ?? 0)} />
        <NumberField label={`Hourly rate (₹), ${r.blockFrom}+ hours`} min={0} value={r.tiers[key].block} onChange={(v) => update(['rates', 'tiers', key, 'block'], v ?? 0)} />
      </div>
    </Card>
  )
  return (
    <>
      <Card title="Section text"><SectionText path="rates" /></Card>
      <Card title="Rules">
        <div className="grid2">
          <NumberField label="Lower rate starts at (hours)" hint="Bookings this long or longer use the lower hourly rate. Half day = this many hours, full day = double." min={1} max={12}
            value={r.blockFrom} onChange={(v) => update(['rates', 'blockFrom'], Math.max(1, v ?? 4))} />
        </div>
      </Card>
      <div className="grid2 cards2">
        {tier('weekday', 'Weekdays (Mon to Fri)')}
        {tier('weekend', 'Weekends (Sat and Sun)')}
      </div>
      <Card title="Included in every booking">
        <Tags label="Inclusions" value={r.included} onChange={(v) => update(['rates', 'included'], v)} />
        <Text label="Note under the inclusions" wide value={r.extraNote} onChange={(v) => update(['rates', 'extraNote'], v)} />
      </Card>
      <p className="inline-note"><Icon name="offers" size={15} /> Packages per venue are edited in <a href="#/venues">Venues</a>; special deals in <a href="#/offers">Offers</a>.</p>
    </>
  )
}

function StepsPanel() {
  const { content, update } = useDraft()
  return (
    <>
      <Card title="Section text"><SectionText path="steps" note={false} /></Card>
      <Card title="Steps">
        <ListEditor items={content.steps.items} onChange={(v) => update(['steps', 'items'], v)} newItem={() => ({ title: '', text: '' })} addLabel="Add step"
          itemLabel={(s) => s.title} render={(s, set) => (
            <div className="grid2">
              <Text label="Title" value={s.title} onChange={(v) => set({ title: v })} />
              <Text label="Text" value={s.text} onChange={(v) => set({ text: v })} />
            </div>
          )} />
      </Card>
    </>
  )
}

function RulesPanel() {
  const { content, update } = useDraft()
  const r = content.rules
  return (
    <>
      <Card title="Section text"><SectionText path="rules" note={false} /></Card>
      <Card title="Cancellation refunds">
        <ListEditor items={r.refunds} onChange={(v) => update(['rules', 'refunds'], v)} newItem={() => ({ percent: 0, text: '' })} addLabel="Add refund rule"
          itemLabel={(x) => `${x.percent}% ${x.text}`} render={(x, set) => (
            <div className="grid2">
              <NumberField label="Refund %" min={0} max={100} value={x.percent} onChange={(v) => set({ percent: v ?? 0 })} />
              <Text label="When" value={x.text} onChange={(v) => set({ text: v })} />
            </div>
          )} />
        <Text label="Rescheduling" wide value={r.reschedule} onChange={(v) => update(['rules', 'reschedule'], v)} />
      </Card>
      <Card title="Rule groups">
        <ListEditor items={r.groups} onChange={(v) => update(['rules', 'groups'], v)} newItem={() => ({ title: '', items: [] })} addLabel="Add group"
          itemLabel={(g) => g.title} render={(g, set) => (
            <>
              <Text label="Group title" value={g.title} onChange={(v) => set({ title: v })} />
              <ListEditor items={g.items} onChange={(v) => set({ items: v })} newItem={() => ({ title: '', text: '' })} addLabel="Add rule"
                itemLabel={(x) => x.title} render={(x, setItem) => (
                  <div className="grid2">
                    <Text label="Rule" value={x.title} onChange={(v) => setItem({ title: v })} />
                    <Text label="Details" multiline rows={2} value={x.text} onChange={(v) => setItem({ text: v })} />
                  </div>
                )} />
            </>
          )} />
      </Card>
      <Card title="Not permitted">
        <Text label="Banner text" wide value={r.prohibited} onChange={(v) => update(['rules', 'prohibited'], v)} />
      </Card>
    </>
  )
}

function TestimonialsPanel() {
  const { content, update } = useDraft()
  return (
    <>
      <Card title="Section text"><SectionText path="testimonials" note={false} /></Card>
      <Card title="Guest quotes">
        <p className="card-note">Add real quotes from guests only. The section stays hidden while this list is empty.</p>
        <ListEditor items={content.testimonials.items} onChange={(v) => update(['testimonials', 'items'], v)}
          newItem={() => ({ id: newId(), quote: '', name: '', event: '' })} addLabel="Add quote" itemLabel={(t) => t.name || t.quote?.slice(0, 40)}
          render={(t, set) => (
            <div className="grid2">
              <Text label="Quote" wide multiline rows={3} value={t.quote} onChange={(v) => set({ quote: v })} />
              <Text label="Guest name" value={t.name} onChange={(v) => set({ name: v })} />
              <Text label="Event (optional)" value={t.event} onChange={(v) => set({ event: v })} />
            </div>
          )} />
      </Card>
    </>
  )
}

function ContactPanel() {
  const { content, update } = useDraft()
  return (
    <>
      <Card title="Enquiry section"><SectionText path="contactSection" /></Card>
      <Card title="Footer">
        <Text label="Big footer heading" hint={HEADING_HINT} wide value={content.footer.heading} onChange={(v) => update(['footer', 'heading'], v)} />
      </Card>
      <p className="inline-note"><Icon name="phone" size={15} /> Phone numbers, WhatsApp, email, address and social links are in <a href="#/settings/contact">Settings → Contact</a>.</p>
    </>
  )
}

const PANELS = {
  hero: HeroPanel,
  sections: SectionsPanel,
  about: AboutPanel,
  services: ServicesPanel,
  gallery: GalleryPanel,
  rates: RatesPanel,
  steps: StepsPanel,
  rules: RulesPanel,
  testimonials: TestimonialsPanel,
  contact: ContactPanel,
}

