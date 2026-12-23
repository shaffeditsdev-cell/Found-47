// Chat box in the corner: instant answers from the site's own content, with WhatsApp for the rest.
// Nothing typed here leaves the visitor's browser unless they press a WhatsApp button.
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { whatsappLink } from '../../content/utils.js'
import { EASE } from '../../lib/motion.js'
import { useUnavailableDates } from '../../site/availability.js'
import { useContent } from '../../site/SiteContext.jsx'
import Icon from '../ui/Icon.jsx'
import { STARTERS, reply } from './answers.js'
import './ChatBox.css'

// *bold* in answers
const bold = (text) => text.split(/\*([^*]+)\*/).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))

function Actions({ message, contact, brand, show, onLeave }) {
  const links = (message.actions ?? []).flatMap((a) => {
    if (a.whatsapp) {
      const text = `Hi ${brand.name}, ${message.question ? `I have a question: ${message.question}` : 'I have a question about booking the space.'}`
      return contact.whatsapp ? [{ label: a.label, url: whatsappLink(contact, text), icon: 'chat' }] : show.contact ? [{ label: 'Send an enquiry', href: '#contact' }] : []
    }
    if (a.href === '#calc' && !show.rates) return []
    if (a.href === '#tour' && !show.gallery) return []
    return [a]
  })
  if (!links.length) return null
  return (
    <div className="chat-actions">
      {links.map((a) => (a.url
        ? <a key={a.label} href={a.url} target="_blank" rel="noopener">{a.icon && <Icon name={a.icon} size={15} />}{a.label}</a>
        : <a key={a.label} href={a.href} onClick={onLeave}>{a.label}<Icon name="arrow" size={14} /></a>))}
    </div>
  )
}

export default function ChatBox({ show }) {
  const content = useContent()
  const { chat, brand, contact } = content
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState(() => [{ id: 0, from: 'us', text: chat.greeting, chips: STARTERS }])
  const [typing, setTyping] = useState(false)
  const [draft, setDraft] = useState('')
  const isTaken = useUnavailableDates()
  const memory = useRef({})
  const timer = useRef()
  const log = useRef(null)
  const input = useRef(null)
  const launcher = useRef(null)
  const last = messages.at(-1)

  useEffect(() => () => clearTimeout(timer.current), [])

  // Show the newest message, starting from the question when the answer is long
  useEffect(() => {
    const el = log.current
    if (!open || !el) return
    const asked = [...el.querySelectorAll('.is-you')].at(-1)
    el.scrollTop = asked && !typing ? Math.min(asked.offsetTop - 12, el.scrollHeight) : el.scrollHeight
  }, [messages, typing, open])

  useEffect(() => {
    if (!open) return
    // On touch screens, focusing would throw the keyboard over the chat
    if (window.matchMedia('(hover: hover)').matches) input.current?.focus({ preventScroll: true })
    const onKey = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  function close() {
    setOpen(false)
    requestAnimationFrame(() => launcher.current?.focus({ preventScroll: true }))
  }
  // Links into the page: clear the way on small screens, stay open where there is room
  const onLeave = () => { if (window.matchMedia('(max-width: 860px)').matches) setOpen(false) }

  function ask(text) {
    const question = text.trim()
    if (!question || typing) return
    setDraft('')
    setMessages((m) => [...m, { id: m.length, from: 'you', text: question }])
    setTyping(true)
    timer.current = setTimeout(() => {
      const { memory: next, ...answer } = reply(question, content, { isTaken, memory: memory.current })
      memory.current = next
      setTyping(false)
      setMessages((m) => [...m, { id: m.length, from: 'us', question, ...answer }])
    }, 450)
  }

  return (
    <div className={`chat${open ? ' is-open' : ''}`}>
      <AnimatePresence>
        {open && (
          <motion.section
            className="chat-panel" id="chat-panel" role="dialog" aria-label={`Chat with ${brand.name}`} data-lenis-prevent
            initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            <header className="chat-head">
              <div>
                <h2>Ask {brand.name}</h2>
                <p>Instant automatic answers</p>
              </div>
              <button type="button" onClick={close} aria-label="Close chat"><Icon name="close" size={20} /></button>
            </header>
            <div className="chat-log" ref={log} role="log" aria-live="polite" tabIndex={0} aria-label="Messages">
              {messages.map((m) => (
                <div key={m.id} className={`chat-msg is-${m.from}`}>
                  <p>{m.from === 'us' ? bold(m.text) : m.text}</p>
                  {m.from === 'us' && <Actions message={m} contact={contact} brand={brand} show={show} onLeave={onLeave} />}
                </div>
              ))}
              {typing && <div className="chat-msg is-us"><p className="chat-typing" aria-label="Typing"><i /><i /><i /></p></div>}
              {!typing && last.chips && (
                <div className="chat-chips">
                  {last.chips.map((c) => <button key={c} type="button" onClick={() => ask(c)}>{c}</button>)}
                </div>
              )}
            </div>
            <form className="chat-form" onSubmit={(e) => { e.preventDefault(); ask(draft) }}>
              <input ref={input} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Type your question" aria-label="Your question" maxLength={300} autoComplete="off" enterKeyHint="send" />
              <button type="submit" disabled={!draft.trim() || typing} aria-label="Send"><Icon name="arrowUp" size={18} strokeWidth={2} /></button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
      <button ref={launcher} type="button" className="chat-launch" aria-expanded={open} aria-controls="chat-panel" aria-label={open ? 'Close chat' : 'Open chat'} onClick={() => (open ? close() : setOpen(true))}>
        <Icon name={open ? 'close' : 'chat'} size={24} strokeWidth={1.7} />
      </button>
    </div>
  )
}
