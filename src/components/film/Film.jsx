import { useEffect, useRef, useState } from 'react'
import { useMotionValueEvent, useScroll } from 'framer-motion'
import { rich } from '../../content/Rich.jsx'
import { plainText } from '../../content/utils.js'
import { useContent } from '../../site/SiteContext.jsx'
import { StatValue } from '../Hero.jsx'
import Button from '../ui/Button.jsx'
import { Reveal, Title } from '../ui/Reveal.jsx'
import { createPlayer } from './player.js'
import { cueAt } from './timeline.js'
import './film.css'

// The fixed canvas behind the page. Sections marked data-film are windows onto it.
export function FilmBackdrop({ onFail }) {
  const ref = useRef(null)
  useEffect(() => {
    document.documentElement.classList.add('has-film')
    const destroy = createPlayer(ref.current, { onFail })
    return () => {
      destroy()
      document.documentElement.classList.remove('has-film')
    }
  }, [onFail])
  return <canvas ref={ref} className="film-canvas" aria-hidden="true" />
}

function PriceButton({ sections, children = 'Check your date' }) {
  if (sections.rates) return <Button href="#calc" variant="light">{children}</Button>
  return sections.contact ? <Button href="#contact" variant="light">Enquire now</Button> : null
}

// Opening sequence: the hero copy, then short chapters, over the scrubbed film
export function FilmHero({ ready }) {
  const { hero, film, sections } = useContent()
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const [cue, setCue] = useState(0)
  useMotionValueEvent(scrollYProgress, 'change', (p) => setCue(cueAt(p)))

  const state = (n) => ({
    className: `film-text film-text-${n} ${ready && cue === n ? 'is-on' : ''}`,
    inert: cue !== n,
  })

  return (
    <header className="film" id="top" tabIndex={-1} ref={ref} data-film="main">
      <div className="film-stage">
        <div className={`film-scrim ${cue < 0 ? '' : `is-${cue}`}`} aria-hidden="true" />

        {/* Title card: the logo, one line, and an invitation to scroll */}
        <div {...state(0)}>
          <div className="wrap">
            {hero.eyebrow && <p className="film-label">{hero.eyebrow}</p>}
            <div className="film-name" aria-hidden="true" />{/* the nav logo starts here: useLogoFlight.js */}
            <h1 className="film-label film-line">{plainText(hero.heading)}</h1>
            <p className="film-label film-enter" aria-hidden="true">Scroll to enter</p>
          </div>
        </div>

        {film.chapters.slice(0, 3).map((c, i) => (
          <div key={i} {...state(i + 1)}>
            <div className="wrap">
              {c.eyebrow && <p className="film-label">{c.eyebrow}</p>}
              <Title play={cue === i + 1}>{rich(c.heading)}</Title>
              {c.text && <p className="film-lead">{c.text}</p>}
              {i === 0 && hero.stats?.length > 0 && (
                <div className="stats">
                  {hero.stats.map((st, k) => (
                    <div key={k}><b><StatValue value={st.value} play={cue === 1} margin="0px" /></b><span>{st.label}</span></div>
                  ))}
                </div>
              )}
              {i === 2 && <div className="actions"><PriceButton sections={sections} /></div>}
            </div>
          </div>
        ))}
      </div>
    </header>
  )
}

// A full-screen opening between two sections where the film carries on
export function FilmWindow({ clip, text }) {
  if (!text) return null
  return (
    <section className="film-window" data-film={clip}>
      <div className="film-window-text wrap">
        {text.eyebrow && <Reveal as="p" className="film-label">{text.eyebrow}</Reveal>}
        {text.heading && <Title>{rich(text.heading)}</Title>}
      </div>
    </section>
  )
}
