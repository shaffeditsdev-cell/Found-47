import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { EASE } from '../lib/motion.js'
import Icon from './ui/Icon.jsx'

// Phones and tablets only (CSS hides it on desktop). It appears once the hero has
// scrolled away and steps aside while the rates section or the footer is on screen.
export default function FloatingCta() {
  const [pastHero, setPastHero] = useState(false)
  const [covered, setCovered] = useState(false)

  useEffect(() => {
    const hero = document.getElementById('top')
    const blockers = [document.getElementById('rates'), document.querySelector('.footer')].filter(Boolean)
    const seen = new Map()

    const heroIo = new IntersectionObserver(([e]) => setPastHero(!e.isIntersecting))
    const blockIo = new IntersectionObserver((entries) => {
      entries.forEach((e) => seen.set(e.target, e.isIntersecting))
      setCovered([...seen.values()].some(Boolean))
    }, { rootMargin: '-20% 0px -20% 0px' })
    if (hero) heroIo.observe(hero)
    blockers.forEach((el) => blockIo.observe(el))
    return () => {
      heroIo.disconnect()
      blockIo.disconnect()
    }
  }, [])

  return (
    <AnimatePresence>
      {pastHero && !covered && (
        <motion.a
          className="float"
          href="#calc"
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          Check price and date
          <span className="btn-icon is-arrow"><Icon name="arrow" size={15} strokeWidth={2} /></span>
        </motion.a>
      )}
    </AnimatePresence>
  )
}
