import { motion, useScroll, useSpring, useTransform, useVelocity } from 'framer-motion'
import { useContent } from '../site/SiteContext.jsx'

// Decorative ticker band; it leans with the speed of the scroll.
// Hidden from screen readers because the same event list follows right after.
export default function Marquee() {
  const { services, brand } = useContent()
  const ITEMS = [...new Set([...services.items.map((s) => s.title), brand.tagline].filter(Boolean))]
  const { scrollY } = useScroll()
  const velocity = useVelocity(scrollY)
  const skewX = useSpring(useTransform(velocity, [-2500, 0, 2500], [8, 0, -8], { clamp: true }), {
    stiffness: 200,
    damping: 40,
  })

  const group = (
    <div className="marquee-group">
      {ITEMS.map((item, i) => (
        <span className="marquee-item" key={item}>
          {i % 2 ? <em>{item}</em> : item}
          <i>✦</i>
        </span>
      ))}
    </div>
  )

  return (
    <div className="marquee-wrap" aria-hidden="true">
      <motion.div className="marquee" style={{ skewX }}>
        <div className="marquee-track">
          {group}
          {group}
        </div>
      </motion.div>
    </div>
  )
}
