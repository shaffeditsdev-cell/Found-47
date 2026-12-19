import { useEffect, useRef } from 'react'
import { newId } from '../../content/utils.js'
import { inr } from '../../pricing.js'
import { MediaList, MediaThumb } from '../media.jsx'
import { navigate, useRoute } from '../router.js'
import { useDraft } from '../store.jsx'
import { Badge, Card, Empty, Icon, ListEditor, NumberField, Select, Tags, Text, Toggle, move, useConfirm, useToast } from '../ui.jsx'
import { SectionText } from './Website.jsx'

export const blankVenue = () => ({
  id: newId(), name: 'New venue', description: '', location: '', area: '', capacitySeated: null, capacityStanding: null,
  amenities: [], photos: [], cover: '', videos: [], priceFrom: null, priceUnit: 'hour', packages: [], featured: false, available: true,
})

export default function Venues() {
  const { parts } = useRoute()
  const { content, update } = useDraft()
  const venues = content.venues.items

  // #/venues/new creates a venue and opens it (once, even when effects run twice)
  const creating = useRef(false)
  useEffect(() => {
    if (parts[1] !== 'new') { creating.current = false; return }
    if (creating.current) return
    creating.current = true
    const v = blankVenue()
    update(['venues', 'items'], (list) => [...list, v])
    navigate(`/venues/${v.id}`)
  }, [parts, update])

  if (parts[1] && parts[1] !== 'new') {
    const venue = venues.find((v) => v.id === parts[1])
    return venue ? <VenueEditor venue={venue} /> : <Empty icon="venue" title="Venue not found" action={<a className="b b-primary" href="#/venues">Back to venues</a>} />
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Venues</h1>
          <p>Your spaces, with photos, capacity, amenities, prices and packages.</p>
        </div>
        <a className="b b-primary" href="#/venues/new"><Icon name="plus" size={16} /> Add venue</a>
      </div>
      {venues.length === 0 ? (
        <Empty icon="venue" title="No venues yet" action={<a className="b b-primary" href="#/venues/new">Add your first venue</a>}>The Venues section on the website stays hidden until you add one.</Empty>
      ) : (
        <div className="venue-cards">
          {venues.map((v, i) => (
            <article key={v.id} className="vcard">
              <a href={`#/venues/${v.id}`} className="vcard-media"><MediaThumb url={v.cover || v.photos[0]} /></a>
              <div className="vcard-body">
                <div className="vcard-badges">
                  {v.featured && <Badge tone="gold">Featured</Badge>}
                  <Badge tone={v.available ? 'ok' : 'muted'}>{v.available ? 'Available' : 'Unavailable'}</Badge>
                </div>
                <h3><a href={`#/venues/${v.id}`}>{v.name}</a></h3>
                <p className="muted">{[v.location, v.area, v.capacitySeated && `${v.capacitySeated} seated`].filter(Boolean).join(' · ') || 'No details yet'}</p>
                {v.priceFrom > 0 && <p><b>From {inr(v.priceFrom)}</b> / {v.priceUnit}</p>}
              </div>
              <div className="vcard-tools">
                <button type="button" className="icon-btn" disabled={i === 0} onClick={() => update(['venues', 'items'], move(venues, i, i - 1))} aria-label="Move up"><Icon name="up" size={16} /></button>
                <button type="button" className="icon-btn" disabled={i === venues.length - 1} onClick={() => update(['venues', 'items'], move(venues, i, i + 1))} aria-label="Move down"><Icon name="down" size={16} /></button>
                <a className="b b-soft" href={`#/venues/${v.id}`}><Icon name="edit" size={15} /> Edit</a>
              </div>
            </article>
          ))}
        </div>
      )}
      <Card title="Section text on the website"><SectionText path="venues" /></Card>
    </>
  )
}

function VenueEditor({ venue }) {
  const { content, update } = useDraft()
  const confirm = useConfirm()
  const toast = useToast()
  const index = content.venues.items.findIndex((v) => v.id === venue.id)
  const set = (patch) => update(['venues', 'items', index], (v) => ({ ...v, ...patch }))

  async function remove() {
    const ok = await confirm({
      title: `Delete ${venue.name}?`,
      body: 'The venue is removed from the draft. Bookings that mention it are kept. The live website changes when you publish.',
      confirmLabel: 'Delete venue',
      danger: true,
    })
    if (!ok) return
    update(['venues', 'items'], (list) => list.filter((v) => v.id !== venue.id))
    toast('Venue deleted from the draft')
    navigate('/venues')
  }

  return (
    <>
      <div className="page-head">
        <div>
          <a href="#/venues" className="back"><Icon name="left" size={16} /> All venues</a>
          <h1>{venue.name || 'Untitled venue'}</h1>
        </div>
        <button type="button" className="b b-soft is-danger" onClick={remove}><Icon name="trash" size={16} /> Delete venue</button>
      </div>

      <Card title="Status">
        <Toggle label="Featured" hint="Featured venues are shown first and larger." checked={venue.featured} onChange={(v) => set({ featured: v })} />
        <Toggle label="Available for booking" hint="Unavailable venues stay on the website, marked “Currently unavailable”, and can't be enquired about." checked={venue.available} onChange={(v) => set({ available: v })} />
      </Card>

      <Card title="Details">
        <div className="grid2">
          <Text label="Name" value={venue.name} onChange={(v) => set({ name: v })} />
          <Text label="Location" value={venue.location} onChange={(v) => set({ location: v })} placeholder="e.g. Anna Nagar, Chennai" />
          <Text label="Description" wide multiline rows={4} value={venue.description} onChange={(v) => set({ description: v })} />
          <Text label="Size" value={venue.area} onChange={(v) => set({ area: v })} placeholder="e.g. 1,300 sq ft" />
          <div className="grid2 tight">
            <NumberField label="Seated guests" min={0} value={venue.capacitySeated} onChange={(v) => set({ capacitySeated: v })} />
            <NumberField label="Standing guests" min={0} value={venue.capacityStanding} onChange={(v) => set({ capacityStanding: v })} />
          </div>
          <Tags label="Amenities" value={venue.amenities} onChange={(v) => set({ amenities: v })} placeholder="e.g. Air conditioning, then Enter" />
        </div>
      </Card>

      <Card title="Photos & videos">
        <MediaList label="Photos" hint="Drag to reorder. Use the star to choose the cover photo." value={venue.photos} cover={venue.cover || venue.photos[0]}
          onCover={(url) => set({ cover: url })} onChange={(photos) => set({ photos, cover: photos.includes(venue.cover) ? venue.cover : '' })} />
        <MediaList label="Videos" kind="video" value={venue.videos} onChange={(videos) => set({ videos })} />
      </Card>

      <Card title="Price">
        <div className="grid2">
          <NumberField label="Starting price (₹)" min={0} value={venue.priceFrom} onChange={(v) => set({ priceFrom: v })} />
          <Select label="Per" value={venue.priceUnit} options={[['hour', 'Hour'], ['day', 'Day'], ['event', 'Event']]} onChange={(v) => set({ priceUnit: v })} />
        </div>
      </Card>

      <Card title="Packages">
        <ListEditor items={venue.packages} onChange={(packages) => set({ packages })} newItem={() => ({ id: newId(), name: '', price: null, details: '' })}
          addLabel="Add package" itemLabel={(p) => [p.name, p.price ? inr(p.price) : ''].filter(Boolean).join(' · ')}
          render={(p, setP) => (
            <div className="grid2">
              <Text label="Name" value={p.name} onChange={(v) => setP({ name: v })} placeholder="e.g. Half day" />
              <NumberField label="Price (₹)" min={0} value={p.price} onChange={(v) => setP({ price: v })} />
              <Text label="What's included" wide value={p.details} onChange={(v) => setP({ details: v })} />
            </div>
          )} />
      </Card>
      <p className="inline-note"><Icon name="calendar" size={15} /> Block dates for this venue in the <a href="#/calendar">Calendar</a>.</p>
    </>
  )
}
