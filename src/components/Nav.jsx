import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from 'framer-motion'
import logo from '../assets/logo.png'
import { INSTAGRAM, WHATSAPP, WHATSAPP_LABEL } from '../data.js'
import { EASE, EASE_IN_OUT } from '../lib/motion.js'
import { lockScroll, scrollToHash } from '../lib/scroll.js'
import Button from './ui/Button.jsx'
import Icon from './ui/Icon.jsx'

const LINKS = [
  ['#host', 'Events'],
  ['#tour', 'Tour'],
  ['#rates', 'Rates'],
  ['#rules', 'House rules'],
]

export default function Nav({ ready }) {
  const { scrollY, scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 })
  const [scrolled, setScrolled] = useState(() => window.scrollY > 40)
  const [hidden, setHidden] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(null)
  const [hover, setHover] = useState(null)
  const toggleRef = useRef(null)
  const menuRef = useRef(null)
  const pendingHash = useRef(null)

  // Glass bar once scrolled; tuck away on the way down, return on the way up
  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0
    setScrolled(y > 40)
    setHidden(y > prev && y > 520)
  })

  // Highlight the section in the middle of the screen
  useEffect(() => {
    const ids = ['#top', ...LINKS.map(([href]) => href)]
    const els = ids.map((id) => document.querySelector(id)).filter(Boolean)
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id === 'top' ? null : `#${e.target.id}`)),
      { rootMargin: '-45% 0px -50% 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  // Mobile menu: lock scroll, close on Escape, manage focus
  useEffect(() => {
    if (!open) return
    lockScroll(true)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    requestAnimationFrame(() => menuRef.current?.querySelector('a')?.focus())
    return () => {
      window.removeEventListener('keydown', onKey)
      lockScroll(false)
      if (pendingHash.current) {
        scrollToHash(pendingHash.current)
        pendingHash.current = null
      } else {
        toggleRef.current?.focus()
      }
    }
  }, [open])

  // Menu links close the menu first, then scroll once the page is unlocked
  function onMenuLink(e) {
    e.preventDefault()
    pendingHash.current = e.currentTarget.getAttribute('href')
    setOpen(false)
  }

  const highlighted = hover ?? active

  return (
    <>
      <motion.div className="progress" style={{ scaleX: progress }} aria-hidden="true" />

      <motion.div
        className={`nav ${scrolled ? 'is-scrolled' : ''} ${open ? 'is-open' : ''}`}
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: hidden && !open ? '-140%' : 0, opacity: ready ? 1 : 0 }}
        transition={{ duration: 0.7, ease: EASE }}
      >
        <div className="nav-inner">
          <a href="#top" className="nav-logo" aria-label="Found47 home">
            <img src={logo} alt="" width={420} height={115} />
          </a>

          <nav aria-label="Main" className="nav-main">
            <ul className="nav-links" onPointerLeave={() => setHover(null)}>
              {LINKS.map(([href, label]) => (
                <li key={href}>
                  <a
                    href={href}
                    aria-current={active === href ? 'true' : undefined}
                    onPointerEnter={() => setHover(href)}
                    onFocus={() => setHover(href)}
                    onBlur={() => setHover(null)}
                  >
                    {highlighted === href && (
                      <motion.span
                        layoutId="nav-pill"
                        className="nav-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                      />
                    )}
                    <span>{label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="nav-end">
            <Button href="#calc" variant="light" className="nav-cta">Check price</Button>
            <button
              ref={toggleRef}
              type="button"
              className="nav-toggle"
              aria-expanded={open}
              aria-controls="menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpen((o) => !o)}
            >
              <span />
              <span />
            </button>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="menu"
            ref={menuRef}
            className="menu"
            data-lenis-prevent
            initial={{ clipPath: 'circle(0% at 92% 6%)' }}
            animate={{ clipPath: 'circle(150% at 92% 6%)' }}
            exit={{ clipPath: 'circle(0% at 92% 6%)' }}
            transition={{ duration: 0.85, ease: EASE_IN_OUT }}
          >
            <span className="orb menu-orb" aria-hidden="true" />
            <nav aria-label="Menu">
              <ul className="menu-links">
                {[...LINKS, ['#calc', 'Check price']].map(([href, label], i) => (
                  <li key={href}>
                    <motion.a
                      href={href}
                      onClick={onMenuLink}
                      initial={{ y: '110%' }}
                      animate={{ y: 0 }}
                      exit={{ y: '110%', transition: { duration: 0.3 } }}
                      transition={{ duration: 0.8, ease: EASE, delay: 0.25 + i * 0.06 }}
                    >
                      <i>0{i + 1}</i>
                      {label}
                      <Icon name="arrowUpRight" size={26} strokeWidth={1.4} />
                    </motion.a>
                  </li>
                ))}
              </ul>
            </nav>
            <motion.div
              className="menu-foot"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
            >
              <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener">
                <Icon name="chat" /> {WHATSAPP_LABEL}
              </a>
              <a href={`https://instagram.com/${INSTAGRAM}`} target="_blank" rel="noopener">
                <Icon name="instagram" /> @{INSTAGRAM}
              </a>
              <p>Create. Connect. Curate.</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
