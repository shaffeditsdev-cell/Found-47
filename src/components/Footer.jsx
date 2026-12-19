import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { rich } from '../content/Rich.jsx'
import { instagramLink, whatsappLink } from '../content/utils.js'
import { useContent } from '../site/SiteContext.jsx'
import Button from './ui/Button.jsx'
import Icon from './ui/Icon.jsx'
import { Title } from './ui/Reveal.jsx'

const LINKS = [
  ['#host', 'Events', 'services'],
  ['#venues', 'Venues', 'venues'],
  ['#tour', 'Tour', 'gallery'],
  ['#rates', 'Rates', 'rates'],
  ['#rules', 'House rules', 'rules'],
  ['#contact', 'Contact', 'contact'],
]

export default function Footer({ show }) {
  const { brand, contact, footer } = useContent()
  const ref = useRef(null)
  // Content rises out of the dark as the footer arrives
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-18%', '0%'])
  const handle = contact.instagram?.replace(/^@/, '')
  const details = [
    contact.phone && { icon: 'phone', href: `tel:${contact.phone.replace(/[^\d+]/g, '')}`, label: contact.phone },
    contact.email && { icon: 'mail', href: `mailto:${contact.email}`, label: contact.email },
    contact.address && { icon: 'pin', href: contact.mapUrl || undefined, label: contact.address },
    contact.facebook && { icon: 'facebook', href: contact.facebook, label: 'Facebook' },
    contact.youtube && { icon: 'youtube', href: contact.youtube, label: 'YouTube' },
  ].filter(Boolean)

  return (
    <footer className="footer" ref={ref}>
      <span className="orb footer-orb" aria-hidden="true" />
      <motion.div className="wrap footer-inner" style={{ y }}>
        {footer.heading && <Title className="footer-title">{rich(footer.heading)}</Title>}
        <div className="footer-actions">
          {contact.whatsapp && (
            <Button href={whatsappLink(contact)} target="_blank" rel="noopener" variant="light" icon="chat">
              {`WhatsApp ${contact.phone || contact.whatsapp}`}
            </Button>
          )}
          {handle && (
            <Button href={instagramLink(handle)} target="_blank" rel="noopener" variant="ghost-light" icon="instagram">
              {`@${handle}`}
            </Button>
          )}
        </div>
        {details.length > 0 && (
          <ul className="footer-details">
            {details.map((d) => (
              <li key={d.label}>
                {d.href ? (
                  <a href={d.href} {...(d.href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {})}>
                    <Icon name={d.icon} size={16} /> {d.label}
                  </a>
                ) : (
                  <span><Icon name={d.icon} size={16} /> {d.label}</span>
                )}
              </li>
            ))}
          </ul>
        )}
        {brand.logoFull && (
          <img
            className="footer-logo"
            src={brand.logoFull}
            alt={[brand.name, brand.tagline].filter(Boolean).join('. ')}
            width={900}
            height={246}
            loading="lazy"
            decoding="async"
          />
        )}
        <div className="footer-bar">
          <nav aria-label="Footer">
            {LINKS.filter(([, , key]) => show[key]).map(([href, label]) => <a key={href} href={href}>{label}</a>)}
          </nav>
          <span>© {new Date().getFullYear()} {brand.name}</span>
          <a href="#top" className="to-top">
            Back to top <Icon name="arrowUp" size={16} />
          </a>
        </div>
      </motion.div>
    </footer>
  )
}
