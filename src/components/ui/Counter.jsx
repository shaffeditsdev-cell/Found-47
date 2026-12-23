import { useEffect, useRef } from 'react'
import { animate, useInView, useReducedMotion } from 'framer-motion'
import { EASE } from '../../lib/motion.js'

const defaultFormat = (n) => Math.round(n).toLocaleString('en-IN')

// Counts up when first seen, then tweens from the shown value whenever `value` changes.
// Writes to the DOM directly so a running count never re-renders React.
export default function Counter({ value, from = 0, duration = 1.6, format = defaultFormat, play = true, margin = '0px 0px -8% 0px', className }) {
  const ref = useRef(null)
  const shown = useRef(from)
  const inView = useInView(ref, { once: true, margin })
  const reduce = useReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el || !inView || !play) return
    if (reduce) {
      shown.current = value
      el.textContent = format(value)
      return
    }
    const controls = animate(shown.current, value, {
      duration,
      ease: EASE,
      onUpdate: (v) => {
        shown.current = v
        el.textContent = format(v)
      },
    })
    return () => controls.stop()
    // format is a display helper; a new function identity should not restart the count
  }, [inView, play, value, reduce, duration])

  return (
    <span ref={ref} className={className}>
      {format(reduce ? value : from)}
    </span>
  )
}
