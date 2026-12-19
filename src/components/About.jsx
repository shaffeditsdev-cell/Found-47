import { rich } from '../content/Rich.jsx'
import { useContent } from '../site/SiteContext.jsx'
import { Reveal, Title } from './ui/Reveal.jsx'

export default function About() {
  const { about } = useContent()
  const paragraphs = String(about.body ?? '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
  return (
    <section id="about" className="section about" tabIndex={-1}>
      <div className={`wrap about-grid ${about.image ? '' : 'no-image'}`}>
        <div>
          {about.eyebrow && <Reveal as="p" className="eyebrow">{about.eyebrow}</Reveal>}
          {about.heading && <Title>{rich(about.heading)}</Title>}
          {paragraphs.map((p, i) => (
            <Reveal as="p" className="about-text" key={i} delay={0.1 + i * 0.05}>{p}</Reveal>
          ))}
        </div>
        {about.image && (
          <Reveal className="about-photo shape-arch" delay={0.15}>
            <img src={about.image} alt={about.imageAlt ?? ''} loading="lazy" decoding="async" width={528} height={630} />
          </Reveal>
        )}
      </div>
    </section>
  )
}
