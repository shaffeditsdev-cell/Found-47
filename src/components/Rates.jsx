import { motion } from 'framer-motion'
import { INCLUDED, RATES } from '../data.js'
import { hourlyRate, inr } from '../pricing.js'
import { fadeUp, pop } from '../lib/motion.js'
import Calculator from './Calculator.jsx'
import Counter from './ui/Counter.jsx'
import Icon from './ui/Icon.jsx'
import { Reveal, Stagger, Title } from './ui/Reveal.jsx'

const PLANS = [['1 hour', 'Short sessions', 1], ['Half day', '4 hours', 4], ['Full day', '8 hours', 8]]
const DAYS = { weekday: 'Mon – Fri', weekend: 'Sat – Sun' }
const rupees = (n) => inr(Math.round(n))

export default function Rates({ eventType, setEventType }) {
  return (
    <section id="rates" className="section rates" tabIndex={-1}>
      <div className="rates-bg" aria-hidden="true">
        <span className="orb orb-a" />
        <span className="orb orb-b" />
      </div>
      <div className="wrap">
        <div className="section-head split">
          <div>
            <Reveal as="p" className="eyebrow">Tariff &amp; inclusions</Reveal>
            <Title>Simple, <em>transparent</em> rates.</Title>
          </div>
          <Reveal as="p" className="section-note" delay={0.2}>Rental fees for the venue, per booking.</Reveal>
        </div>

        <Stagger className="tariffs" gap={0.12}>
          {Object.entries(RATES).map(([tier, { label }]) => (
            <motion.article
              variants={fadeUp}
              whileHover={{ y: -6 }}
              className={`tariff glass ${tier === 'weekend' ? 'is-weekend' : ''}`}
              key={tier}
            >
              <header>
                <h3>{label}</h3>
                <span className="pill">{DAYS[tier]}</span>
              </header>
              {PLANS.map(([name, note, hours]) => (
                <div className="row" key={name}>
                  <div><b>{name}</b><small>{note}</small></div>
                  <strong>
                    <Counter value={hourlyRate(tier, hours) * hours} format={rupees} duration={1.8} />
                    {hours > 1 && <small>{inr(hourlyRate(tier, hours))} / hour</small>}
                  </strong>
                </div>
              ))}
            </motion.article>
          ))}
        </Stagger>

        <Calculator type={eventType} setType={setEventType} />

        <div className="included">
          <Reveal as="p" className="eyebrow">Included in every booking</Reveal>
          <Stagger as="ul" className="inc" gap={0.05}>
            {INCLUDED.map((item) => (
              <motion.li variants={pop} key={item}>
                <Icon name="check" size={14} strokeWidth={2.4} />
                {item}
              </motion.li>
            ))}
          </Stagger>
          <Reveal as="p" className="muted">Extra furniture and equipment are available at extra cost.</Reveal>
        </div>
      </div>
    </section>
  )
}
