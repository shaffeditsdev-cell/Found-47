// Hand-drawn, gently moving pictures for the event cards: a strip along the top and a scene in the
// corner. Each picture is one image sheet, cut into pieces that move on their own.
import { useRef } from 'react'
import { useInView } from 'framer-motion'
import ART from './eventArt.data.js'
import './EventArt.css'

const files = import.meta.glob('../assets/events/*.webp', { eager: true, query: '?url', import: 'default' })

// The picture follows the card's title, so it still fits when events are renamed or reordered
const MATCH = [
  ['celebrations', /celebrat|annivers|wedding|engage|shower/i],
  ['private', /private|birthday|part(y|ies)|dinner/i],
  ['corporate', /corporate|office|conference|team|business|talk/i],
  ['workshops', /workshop|class|training|course|craft/i],
  ['shoots', /shoot|photo|video|film/i],
  ['meetups', /meet|launch|community|network/i],
]
const pick = (title, index) => (MATCH.find(([, words]) => words.test(title ?? '')) ?? MATCH[index % MATCH.length])[0]

function Piece({ piece: [[left, top, width, height, sw, sh, sx, sy], motion, pivot, delay, time, amount] }) {
  const style = {
    left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%`,
    backgroundSize: `${sw}% ${sh}%`, backgroundPosition: `${sx}% ${sy}%`,
  }
  if (motion) {
    Object.assign(style, {
      transformOrigin: `${pivot[0]}% ${pivot[1]}%`,
      animationName: `art-${motion}`, animationDelay: `${delay}s`, animationDuration: `${time}s`, '--a': amount,
    })
  }
  return <i className={motion ? 'is-moving' : undefined} style={style} />
}

export default function EventArt({ title, index }) {
  const ref = useRef(null)
  const near = useInView(ref, { once: true, margin: '700px 0px' }) // load just before it is needed
  const visible = useInView(ref) // move only while it can be seen
  const name = pick(title, index)
  return (
    <span ref={ref} className={`event-art${visible ? ' is-live' : ''}`} aria-hidden="true">
      {near && ['top', 'scene'].map((part) => (
        <span key={part} className={`event-art-${part}`} style={{ '--sheet': `url("${files[`../assets/events/${name}-${part}.webp`]}")` }}>
          {ART[name][part].map((piece, i) => <Piece key={i} piece={piece} />)}
        </span>
      ))}
    </span>
  )
}
