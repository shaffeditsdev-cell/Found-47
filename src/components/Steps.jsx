import { useRef, useState } from 'react'
import { motion, useMotionValueEvent, useScroll, useSpring } from 'framer-motion'
import { rich } from '../content/Rich.jsx'
import { useContent } from '../site/SiteContext.jsx'
import { fadeUp } from '../lib/motion.js'
import { Reveal, Stagger, Title } from './ui/Reveal.jsx'

// A timeline that draws itself as you scroll; each step lights up as the line reaches it
export default function Steps() {
  const { steps } = useContent()
  const STEPS = steps.items
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 70%', 'end 75%'] })
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 26, restDelta: 0.001 })
  const [reached, setReached] = useState(-1)

  useMotionValueEvent(progress, 'change', (v) => {
    const step = v < 0.02 ? -1 : Math.min(STEPS.length - 1, Math.floor(v * STEPS.length + 0.15))
    setReached((r) => (r === step ? r : step))
  })

  return (
    <section className="section steps" ref={ref}>
      <div className="wrap">
        <div className="section-head">
          {steps.eyebrow && <Reveal as="p" className="eyebrow">{steps.eyebrow}</Reveal>}
          <Title>{rich(steps.heading)}</Title>
        </div>
        <motion.div className="timeline" style={{ '--p': progress }}>
          <span className="timeline-line" aria-hidden="true"><span className="timeline-fill" /></span>
          <Stagger as="ol" gap={0.12} style={{ '--n': Math.min(STEPS.length, 4) }}>
            {STEPS.map(({ title, text }, i) => (
              <motion.li variants={fadeUp} key={i} className={`step ${i <= reached ? 'is-on' : ''}`}>
                <i className="step-dot">{String(i + 1).padStart(2, '0')}</i>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </motion.li>
            ))}
          </Stagger>
        </motion.div>
      </div>
    </section>
  )
}
