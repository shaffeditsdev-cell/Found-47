import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import logo from '../assets/logo-tagline.png'
import { INSTAGRAM, WHATSAPP, WHATSAPP_LABEL } from '../data.js'
import Button from './ui/Button.jsx'
import Icon from './ui/Icon.jsx'
import { Title } from './ui/Reveal.jsx'

const LINKS = [['#host', 'Events'], ['#tour', 'Tour'], ['#rates', 'Rates'], ['#rules', 'House rules']]

export default function Footer() {
  const ref = useRef(null)
  // Content rises out of the dark as the footer arrives
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-18%', '0%'])

  return (
    <footer className="footer" ref={ref}>
      <span className="orb footer-orb" aria-hidden="true" />
      <motion.div className="wrap footer-inner" style={{ y }}>
        <Title className="footer-title">Come see it <em>in person.</em></Title>
        <div className="footer-actions">
          <Button href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener" variant="light" icon="chat">
            {`WhatsApp ${WHATSAPP_LABEL}`}
          </Button>
          <Button href={`https://instagram.com/${INSTAGRAM}`} target="_blank" rel="noopener" variant="ghost-light" icon="instagram">
            {`@${INSTAGRAM}`}
          </Button>
        </div>
        <img className="footer-logo" src={logo} alt="Found47. Create. Connect. Curate." width={900} height={246} loading="lazy" decoding="async" />
        <div className="footer-bar">
          <nav aria-label="Footer">
            {LINKS.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
          </nav>
          <span>© {new Date().getFullYear()} Found47</span>
          <a href="#top" className="to-top">
            Back to top <Icon name="arrowUp" size={16} />
          </a>
        </div>
      </motion.div>
    </footer>
  )
}
