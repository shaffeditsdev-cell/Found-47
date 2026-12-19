import { motion } from 'framer-motion'
import { rich } from '../content/Rich.jsx'
import { liveOffers } from '../content/utils.js'
import { inr } from '../pricing.js'
import { fadeUp } from '../lib/motion.js'
import { useContent } from '../site/SiteContext.jsx'
import Button from './ui/Button.jsx'
import Icon from './ui/Icon.jsx'
import { Reveal, Stagger, Title } from './ui/Reveal.jsx'

const fmt = (iso) => new Date(iso + 'T12:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export default function Offers({ onEnquire }) {
  const { offers } = useContent()
  const items = liveOffers(offers.items)
  return (
    <section id="offers" className="section offers" tabIndex={-1}>
      <div className="wrap">
        <div className="section-head">
          {offers.eyebrow && <Reveal as="p" className="eyebrow">{offers.eyebrow}</Reveal>}
          <Title>{rich(offers.heading)}</Title>
        </div>
        <Stagger className="offer-grid" gap={0.1}>
          {items.map((o) => (
            <motion.article variants={fadeUp} className="offer" key={o.id}>
              {o.image && <img className="offer-img" src={o.image} alt="" loading="lazy" decoding="async" width={800} height={500} />}
              <div className="offer-body">
                {o.badge && <span className="vbadge"><Icon name="tag" size={13} /> {o.badge}</span>}
                <h3>{o.title}</h3>
                {o.description && <p>{o.description}</p>}
                {o.inclusions?.length > 0 && (
                  <ul className="offer-inc">
                    {o.inclusions.map((x) => <li key={x}><Icon name="check" size={14} strokeWidth={2.4} />{x}</li>)}
                  </ul>
                )}
                <div className="offer-foot">
                  {o.price > 0 && (
                    <p className="offer-price">
                      {o.originalPrice > o.price && <s>{inr(o.originalPrice)}</s>}
                      {inr(o.price)}
                    </p>
                  )}
                  {o.validTo && <small>Valid until {fmt(o.validTo)}</small>}
                </div>
                <Button type="button" variant="solid" onClick={() => onEnquire({ message: `I'm interested in the "${o.title}" offer.`, offerId: o.id })}>
                  Ask about this
                </Button>
              </div>
            </motion.article>
          ))}
        </Stagger>
      </div>
    </section>
  )
}
