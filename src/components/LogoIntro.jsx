import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { EASE } from '../lib/motion.js'
import { useContent } from '../site/SiteContext.jsx'

// A short, simple opening: the logo fades up, then the curtain lifts.
export default function LogoIntro({ onExit }) {
  const { brand } = useContent()
  const [show, setShow] = useState(true)

  useEffect(() => {
    const t = setTimeout(() => setShow(false), 2200)
    return () => clearTimeout(t)
  }, [])

  return (
    <AnimatePresence onExitComplete={onExit}>
      {show && (
        <motion.div
          className="logo-intro"
          initial={{ opacity: 1 }}
          exit={{ y: '-100%', transition: { duration: 0.9, ease: [0.76, 0, 0.24, 1] } }}
          onClick={() => setShow(false)}
        >
          <motion.img
            src={brand.logoFull || brand.logo}
            alt={brand.name}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1.1, ease: EASE, delay: 0.15 }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  )
}
