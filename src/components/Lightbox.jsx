import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { EASE } from '../lib/motion.js'
import { lockScroll } from '../lib/scroll.js'
import Icon from './ui/Icon.jsx'

const slide = {
  enter: (dir) => ({ x: dir > 0 ? '22%' : '-22%', opacity: 0, scale: 0.96 }),
  center: { x: 0, opacity: 1, scale: 1, transition: { duration: 0.7, ease: EASE } },
  exit: (dir) => ({ x: dir > 0 ? '-22%' : '22%', opacity: 0, scale: 0.96, transition: { duration: 0.5, ease: EASE } }),
}

// items: [{ url, caption, alt, kind: 'image' | 'video', poster }]
// Full-screen photo viewer on the native <dialog>, which brings focus trapping,
// Escape to close and focus return. Arrow keys, swipe and thumbnails move between photos.
export default function Lightbox({ photos, index, setIndex }) {
  const dialog = useRef(null)
  const dir = useRef(1)
  const isOpen = index !== null
  const count = photos.length

  useEffect(() => {
    const el = dialog.current
    if (isOpen && !el.open) {
      el.showModal()
      lockScroll(true)
    }
    if (!isOpen && el.open) el.close()
  }, [isOpen])

  const go = (i, d) => {
    dir.current = d
    setIndex((i + count) % count)
  }
  const step = (d) => go(index + d, d)
  const close = () => setIndex(null)

  return (
    <dialog
      ref={dialog}
      className="lightbox"
      aria-label="Photo viewer"
      data-lenis-prevent
      onClose={() => {
        lockScroll(false)
        close()
      }}
      onClick={(e) => (e.target === dialog.current || e.target.hasAttribute('data-close')) && close()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') step(-1)
        if (e.key === 'ArrowRight') step(1)
      }}
    >
      {isOpen && (
        <>
          <div className="lb-top">
            <span className="lb-count">
              <b>{String(index + 1).padStart(2, '0')}</b> / {String(count).padStart(2, '0')}
            </span>
            <button type="button" className="lb-btn" onClick={close} aria-label="Close">
              <Icon name="close" />
            </button>
          </div>

          <div className="lb-stage" data-close>
            <AnimatePresence initial={false} custom={dir.current}>
              <motion.figure
                key={index}
                className="lb-figure"
                custom={dir.current}
                variants={slide}
                initial="enter"
                animate="center"
                exit="exit"
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.5}
                onDragEnd={(e, { offset, velocity }) => {
                  if (offset.x < -70 || velocity.x < -500) step(1)
                  else if (offset.x > 70 || velocity.x > 500) step(-1)
                }}
              >
                {photos[index].kind === 'video' ? (
                  <video src={photos[index].url} poster={photos[index].poster || undefined} controls playsInline autoPlay aria-label={photos[index].alt || photos[index].caption} />
                ) : (
                  <img src={photos[index].url} alt={photos[index].alt ?? ''} draggable={false} width={528} height={630} />
                )}
                {photos[index].caption && <figcaption>{photos[index].caption}</figcaption>}
              </motion.figure>
            </AnimatePresence>
            <button type="button" className="lb-btn lb-prev" onClick={() => step(-1)} aria-label="Previous photo">
              <Icon name="prev" />
            </button>
            <button type="button" className="lb-btn lb-next" onClick={() => step(1)} aria-label="Next photo">
              <Icon name="next" />
            </button>
          </div>

          <div className="lb-thumbs">
            {photos.map((p, i) => (
              <button
                type="button"
                key={p.id ?? i}
                aria-label={`Photo ${i + 1}${p.caption ? ': ' + p.caption : ''}`}
                aria-current={i === index ? 'true' : undefined}
                onClick={() => go(i, i > index ? 1 : -1)}
              >
                <Thumb item={p} />
              </button>
            ))}
          </div>
        </>
      )}
    </dialog>
  )
}

export function Thumb({ item, ...rest }) {
  if (item.kind === 'video' && !item.poster) {
    return <video src={item.url + '#t=0.1'} muted playsInline preload="metadata" {...rest} />
  }
  return <img src={item.kind === 'video' ? item.poster : item.url} alt="" width={528} height={630} loading="lazy" decoding="async" {...rest} />
}
