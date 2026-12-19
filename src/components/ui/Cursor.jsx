import { useEffect, useState } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import { useMedia } from '../../lib/useMedia.js'

const INTERACTIVE = '[data-cursor], a, button, select, input, label, summary'

// A soft ring that trails the pointer and grows over interactive elements.
// Elements with data-cursor="View" show that label inside the ring.
// Mouse and trackpad only; the native cursor stays visible.
export default function Cursor() {
  const finePointer = useMedia('(hover: hover) and (pointer: fine)')
  const reduce = useReducedMotion()
  const enabled = finePointer && !reduce

  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const sx = useSpring(x, { stiffness: 520, damping: 42, mass: 0.6 })
  const sy = useSpring(y, { stiffness: 520, damping: 42, mass: 0.6 })
  const [state, setState] = useState({ mode: 'hidden', label: '' })

  useEffect(() => {
    if (!enabled) return
    const set = (mode, label = '') =>
      setState((s) => (s.mode === mode && s.label === label ? s : { mode, label }))

    const onMove = (e) => {
      x.set(e.clientX)
      y.set(e.clientY)
    }
    const onOver = (e) => {
      const hit = e.target.closest?.(INTERACTIVE)
      const label = hit?.getAttribute('data-cursor') || ''
      set(hit ? (label ? 'label' : 'hover') : 'idle', label)
    }
    const onLeave = () => set('hidden')

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerover', onOver)
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerover', onOver)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [enabled, x, y])

  if (!enabled) return null
  return (
    <motion.div className={`cursor is-${state.mode}`} style={{ x: sx, y: sy }} aria-hidden="true">
      <span className="cursor-ring">
        <span className="cursor-label">{state.label}</span>
      </span>
    </motion.div>
  )
}
