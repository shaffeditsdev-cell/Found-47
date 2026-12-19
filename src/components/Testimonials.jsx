import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion'
import { rich } from '../content/Rich.jsx'
import { useContent } from '../site/SiteContext.jsx'
import { EASE } from '../lib/motion.js'
import Icon from './ui/Icon.jsx'
import { Reveal, Title } from './ui/Reveal.jsx'

const AUTOPLAY_MS = 6500

function Slider({ items }) {
  const [index, setIndex] = useState(0)
  const [dir, setDir] = useState(1)
  const [paused, setPaused] = useState(false)
  const reduce = useReducedMotion()
  const ref = useRef(null)
  const inView = useInView(ref, { amount: 0.4 })
  const count = items.length

  const go = (i, d) => {
    setDir(d)
    setIndex((i + count) % count)
  }

  // Auto-advance only while on screen, and not when hovered, focused, reduced motion or a single quote
  useEffect(() => {
    if (!inView || paused || reduce || count < 2) return
    const t = setTimeout(() => go(index + 1, 1), AUTOPLAY_MS)
    return () => clearTimeout(t)
  }, [index, inView, paused, reduce, count])

  const { quote, name, event } = items[index]

  return (
    <div
      ref={ref}
      className="quotes"
      role="region"
      aria-roledescription="carousel"
      aria-label="What guests say"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="quotes-stage" aria-live={paused ? 'polite' : 'off'}>
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.figure
            key={index}
            custom={dir}
            initial={{ opacity: 0, x: dir * 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -60 }}
            transition={{ duration: 0.6, ease: EASE }}
            drag={count > 1 ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.4}
            onDragEnd={(e, { offset }) => {
              if (offset.x < -60) go(index + 1, 1)
              else if (offset.x > 60) go(index - 1, -1)
            }}
          >
            <blockquote>“{quote}”</blockquote>
            <figcaption><b>{name}</b>{event && <span>{event}</span>}</figcaption>
          </motion.figure>
        </AnimatePresence>
      </div>
      {count > 1 && (
        <div className="quotes-nav">
          <button type="button" className="lb-btn" onClick={() => go(index - 1, -1)} aria-label="Previous quote">
            <Icon name="prev" />
          </button>
          <div className="quotes-dots">
            {items.map((_, i) => (
              <button
                type="button"
                key={i}
                aria-label={`Quote ${i + 1} of ${count}`}
                aria-current={i === index ? 'true' : undefined}
                onClick={() => go(i, i > index ? 1 : -1)}
              />
            ))}
          </div>
          <button type="button" className="lb-btn" onClick={() => go(index + 1, 1)} aria-label="Next quote">
            <Icon name="next" />
          </button>
        </div>
      )}
    </div>
  )
}

// Real guest quotes only, added in the admin dashboard. Hidden while the list is empty.
export default function Testimonials() {
  const { testimonials } = useContent()
  if (!testimonials.items.length) return null
  return (
    <section className="section testimonials">
      <div className="wrap">
        <div className="section-head">
          {testimonials.eyebrow && <Reveal as="p" className="eyebrow">{testimonials.eyebrow}</Reveal>}
          <Title>{rich(testimonials.heading)}</Title>
        </div>
        <Slider items={testimonials.items} />
      </div>
    </section>
  )
}
