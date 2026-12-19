import { Fragment } from 'react'

// Turns "A space made for *ideas*, celebrations" into text with <em> for the
// starred words. Punctuation right after an emphasis is kept on the same line.
export function rich(text) {
  const parts = String(text ?? '').split(/\*([^*]+)\*/g)
  const out = []
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    if (i % 2 === 1) {
      const next = parts[i + 1] ?? ''
      const punct = next.match(/^[,.;:!?)]+/)?.[0]
      if (punct) {
        out.push(<span className="nowrap" key={i}><em>{part}</em>{punct}</span>)
        parts[i + 1] = next.slice(punct.length)
      } else {
        out.push(<em key={i}>{part}</em>)
      }
    } else if (part) {
      out.push(<Fragment key={i}>{part}</Fragment>)
    }
  }
  return out
}
