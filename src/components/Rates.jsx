import { motion } from 'framer-motion'
import { rich } from '../content/Rich.jsx'
import { hourlyRate, inr } from '../pricing.js'
import { fadeUp, pop } from '../lib/motion.js'
import { useContent } from '../site/SiteContext.jsx'
import Calculator from './Calculator.jsx'
import Counter from './ui/Counter.jsx'
import Icon from './ui/Icon.jsx'
import { Reveal, Stagger, Title } from './ui/Reveal.jsx'

const rupees = (n) => inr(Math.round(n))

export default function Rates({ eventType, setEventType }) {
  const { rates } = useContent()
  const block = rates.blockFrom
  const plans = [
    ['1 hour', 'Short sessions', 1],
    ['Half day', `${block} hours`, block],
    ['Full day', `${block * 2} hours`, block * 2],
  ]

  return (
    <section id="rates" className="section rates" tabIndex={-1}>
      <div className="rates-bg" aria-hidden="true">
        <span className="orb orb-a" />
        <span className="orb orb-b" />
      </div>
      <div className="wrap">
        <div className="section-head split">
          <div>
            {rates.eyebrow && <Reveal as="p" className="eyebrow">{rates.eyebrow}</Reveal>}
            <Title>{rich(rates.heading)}</Title>
          </div>
          {rates.note && <Reveal as="p" className="section-note" delay={0.2}>{rates.note}</Reveal>}
        </div>

        <Stagger className="tariffs" gap={0.12}>
          {Object.entries(rates.tiers).map(([tier, { label, days }]) => (
            <motion.article
              variants={fadeUp}
              whileHover={{ y: -6 }}
              className={`tariff glass ${tier === 'weekend' ? 'is-weekend' : ''}`}
              key={tier}
            >
              <header>
                <h3>{label}</h3>
                {days && <span className="pill">{days}</span>}
              </header>
              {plans.map(([name, note, hours]) => (
                <div className="row" key={name}>
                  <div><b>{name}</b><small>{note}</small></div>
                  <strong>
                    <Counter value={hourlyRate(rates, tier, hours) * hours} format={rupees} duration={1.8} />
                    {hours > 1 && <small>{inr(hourlyRate(rates, tier, hours))} / hour</small>}
                  </strong>
                </div>
              ))}
            </motion.article>
          ))}
        </Stagger>

        <Calculator type={eventType} setType={setEventType} />

        {rates.included?.length > 0 && (
          <div className="included">
            <Reveal as="p" className="eyebrow">Included in every booking</Reveal>
            <Stagger as="ul" className="inc" gap={0.05}>
              {rates.included.map((item) => (
                <motion.li variants={pop} key={item}>
                  <Icon name="check" size={14} strokeWidth={2.4} />
                  {item}
                </motion.li>
              ))}
            </Stagger>
            {rates.extraNote && <Reveal as="p" className="muted">{rates.extraNote}</Reveal>}
          </div>
        )}
      </div>
    </section>
  )
}
