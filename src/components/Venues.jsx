import { useState } from 'react'
import { motion } from 'framer-motion'
import { rich } from '../content/Rich.jsx'
import { inr } from '../pricing.js'
import { fadeUp } from '../lib/motion.js'
import { useContent } from '../site/SiteContext.jsx'
import Lightbox from './Lightbox.jsx'
import Button from './ui/Button.jsx'
import Icon from './ui/Icon.jsx'
import { Reveal, Stagger, Title } from './ui/Reveal.jsx'

const UNIT = { hour: '/ hour', day: '/ day', event: '/ event' }

function VenueCard({ venue, onEnquire, onPhotos }) {
  const media = [
    ...(venue.photos ?? []).map((url, i) => ({ id: `p${i}`, url, alt: `${venue.name} photo ${i + 1}`, kind: 'image' })),
    ...(venue.videos ?? []).map((url, i) => ({ id: `v${i}`, url, alt: `${venue.name} video ${i + 1}`, kind: 'video' })),
  ]
  const cover = venue.cover || venue.photos?.[0]
  const unavailable = venue.available === false
  const capacity = [
    venue.capacitySeated && `${venue.capacitySeated} seated`,
    venue.capacityStanding && `${venue.capacityStanding} standing`,
  ].filter(Boolean).join(' · ')

  return (
    <motion.article variants={fadeUp} className={`venue ${venue.featured ? 'is-featured' : ''} ${unavailable ? 'is-off' : ''}`}>
      <div className="venue-media">
        {cover ? (
          <button type="button" onClick={() => media.length && onPhotos(media)} data-cursor="View" disabled={!media.length}>
            <img src={cover} alt={`${venue.name}`} loading="lazy" decoding="async" width={800} height={600} />
            {media.length > 1 && <span className="venue-count">{media.length} photos{venue.videos?.length ? ' & videos' : ''}</span>}
          </button>
        ) : <span className="venue-blank" aria-hidden="true" />}
        <div className="venue-badges">
          {venue.featured && <span className="vbadge">Featured</span>}
          {unavailable && <span className="vbadge is-off">Currently unavailable</span>}
        </div>
      </div>
      <div className="venue-body">
        <h3>{venue.name}</h3>
        {venue.location && <p className="venue-loc"><Icon name="pin" size={15} /> {venue.location}</p>}
        {venue.description && <p className="venue-desc">{venue.description}</p>}
        {(venue.area || capacity) && (
          <ul className="venue-facts">
            {venue.area && <li><Icon name="area" size={15} /> {venue.area}</li>}
            {capacity && <li><Icon name="users" size={15} /> {capacity}</li>}
          </ul>
        )}
        {venue.amenities?.length > 0 && (
          <ul className="venue-amenities">
            {venue.amenities.map((a) => <li key={a}>{a}</li>)}
          </ul>
        )}
        {venue.packages?.length > 0 && (
          <ul className="venue-packages">
            {venue.packages.map((p) => (
              <li key={p.id ?? p.name}>
                <div><b>{p.name}</b>{p.details && <small>{p.details}</small>}</div>
                {p.price > 0 && <strong>{inr(p.price)}</strong>}
              </li>
            ))}
          </ul>
        )}
        <div className="venue-foot">
          {venue.priceFrom > 0 && (
            <p className="venue-price"><small>From</small> {inr(venue.priceFrom)} <small>{UNIT[venue.priceUnit] ?? ''}</small></p>
          )}
          {!unavailable && (
            <Button type="button" variant="solid" onClick={() => onEnquire({ venueId: venue.id, message: `I'd like to enquire about ${venue.name}.` })}>
              Enquire
            </Button>
          )}
        </div>
      </div>
    </motion.article>
  )
}

export default function Venues({ onEnquire }) {
  const { venues } = useContent()
  const [viewer, setViewer] = useState({ items: [], index: null })
  const items = [...venues.items].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))

  return (
    <section id="venues" className="section venues" tabIndex={-1}>
      <div className="wrap">
        <div className="section-head split">
          <div>
            {venues.eyebrow && <Reveal as="p" className="eyebrow">{venues.eyebrow}</Reveal>}
            <Title>{rich(venues.heading)}</Title>
          </div>
          {venues.note && <Reveal as="p" className="section-note" delay={0.2}>{venues.note}</Reveal>}
        </div>
        <Stagger className={`venue-grid ${items.length === 1 ? 'is-single' : ''}`} gap={0.1}>
          {items.map((v) => (
            <VenueCard key={v.id} venue={v} onEnquire={onEnquire} onPhotos={(media) => setViewer({ items: media, index: 0 })} />
          ))}
        </Stagger>
      </div>
      <Lightbox
        photos={viewer.items}
        index={viewer.index}
        setIndex={(next) => setViewer((v) => ({ ...v, index: typeof next === 'function' ? next(v.index) : next }))}
      />
    </section>
  )
}
