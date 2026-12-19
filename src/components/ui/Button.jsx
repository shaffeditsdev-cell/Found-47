import { useRef } from 'react'
import { motion, useSpring } from 'framer-motion'
import { SPRING } from '../../lib/motion.js'
import Icon from './Icon.jsx'

// Pill button with a magnetic pull (mouse only), a rolling label and a curved fill on hover.
// Renders <a> when given href, otherwise <button>. Children must be plain text.
export default function Button({
  href,
  children,
  variant = 'solid',
  icon = 'arrow',
  magnetic = true,
  className = '',
  ...rest
}) {
  const ref = useRef(null)
  const x = useSpring(0, SPRING)
  const y = useSpring(0, SPRING)
  const Tag = href ? motion.a : motion.button

  function onPointerMove(e) {
    if (!magnetic || e.pointerType !== 'mouse') return
    const r = ref.current.getBoundingClientRect()
    x.set((e.clientX - (r.left + r.width / 2)) * 0.25)
    y.set((e.clientY - (r.top + r.height / 2)) * 0.35)
  }
  function onPointerLeave() {
    x.set(0)
    y.set(0)
  }

  return (
    <Tag
      ref={ref}
      href={href}
      className={`btn btn-${variant} ${className}`}
      style={{ x, y }}
      whileTap={{ scale: 0.96 }}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      {...rest}
    >
      <span className="btn-label">
        <span>{children}</span>
        <span aria-hidden="true">{children}</span>
      </span>
      {icon && (
        <span className={`btn-icon ${icon.startsWith('arrow') ? 'is-arrow' : ''}`}>
          <Icon name={icon} size={15} strokeWidth={2} />
        </span>
      )}
    </Tag>
  )
}
