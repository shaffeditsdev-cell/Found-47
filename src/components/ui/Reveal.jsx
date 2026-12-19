import { Children, cloneElement, isValidElement } from 'react'
import { motion } from 'framer-motion'
import { EASE, VIEWPORT, stagger } from '../../lib/motion.js'

const wordIn = {
  hidden: { y: '118%' },
  show: { y: '0%', transition: { duration: 1.05, ease: EASE } },
}

// Wraps every word in a mask so it can slide up into place. Nested elements such
// as <em> are kept and their words split too.
function splitWords(children) {
  let key = 0
  const walk = (nodes) =>
    Children.toArray(nodes).flatMap((node) => {
      if (typeof node === 'string' || typeof node === 'number') {
        return String(node)
          .split(/(\s+)/)
          .filter(Boolean)
          .map((token) =>
            /^\s+$/.test(token) ? ' ' : (
              <span className="word" key={`w${key++}`}>
                <motion.span className="word-in" variants={wordIn}>{token}</motion.span>
              </span>
            ),
          )
      }
      if (isValidElement(node)) return [cloneElement(node, { key: `e${key++}` }, walk(node.props.children))]
      return [node]
    })
  return walk(children)
}

// Headline with a word-by-word reveal. Plays when scrolled into view, or when `play`
// turns true if it is given (used by the hero to wait for the preloader).
export function Title({ as = 'h2', children, className, delay = 0, play }) {
  const Tag = motion[as]
  const trigger = play === undefined
    ? { whileInView: 'show', viewport: VIEWPORT }
    : { animate: play ? 'show' : 'hidden' }
  return (
    <Tag className={className} initial="hidden" variants={stagger(0.055, delay)} {...trigger}>
      {splitWords(children)}
    </Tag>
  )
}

// Fade and rise into view
export function Reveal({ as = 'div', children, delay = 0, y = 32, ...rest }) {
  const Tag = motion[as]
  return (
    <Tag
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT}
      transition={{ duration: 0.9, ease: EASE, delay }}
      {...rest}
    >
      {children}
    </Tag>
  )
}

// Parent for staggered children; give each child `variants={fadeUp}` (or pop)
export function Stagger({ as = 'div', children, gap = 0.08, delay = 0, ...rest }) {
  const Tag = motion[as]
  return (
    <Tag initial="hidden" whileInView="show" viewport={VIEWPORT} variants={stagger(gap, delay)} {...rest}>
      {children}
    </Tag>
  )
}
