// Small UI kit for the admin dashboard
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

// ---------- Icons ----------
const PATHS = {
  dashboard: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
  website: 'M3.5 5.5h17v13h-17zM3.5 9h17M7 7.2h.01M9.5 7.2h.01',
  venue: 'M4 20V9l8-5 8 5v11M9 20v-6h6v6',
  bookings: 'M5 4.5h14v15H5zM8.5 9h7M8.5 12.5h7M8.5 16h4',
  calendar: 'M4.5 6h15v14h-15zM4.5 10h15M8.5 3.5v4M15.5 3.5v4',
  media: 'M4 5h16v14H4zM4 15l4.5-4.5 4 4 2.5-2.5L20 17M15.5 9.5h.01',
  offers: 'M3.5 12.2V4.5h7.7l8.3 8.3-7.7 7.7zM8 8h.01',
  settings: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 13.5l1.6 1.2-2 3.4-1.9-.7a7 7 0 0 1-1.7 1l-.3 2h-4l-.3-2a7 7 0 0 1-1.7-1l-1.9.7-2-3.4 1.6-1.2a7 7 0 0 1 0-3L3 9.3l2-3.4 1.9.7a7 7 0 0 1 1.7-1l.3-2h4l.3 2a7 7 0 0 1 1.7 1l1.9-.7 2 3.4-1.6 1.2a7 7 0 0 1 0 3z',
  team: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.5 3.2-5.5 6.5-5.5s5.9 2 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.7.8 2.7 2.6 3 5.2',
  history: 'M4 12a8 8 0 1 0 2.4-5.7L4 8.6M4 4v4.6h4.6M12 8v4.5l3 2',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  trash: 'M4.5 7h15M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4.5h6V7',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  up: 'm6 14 6-6 6 6',
  down: 'm6 10 6 6 6-6',
  left: 'm15 6-6 6 6 6',
  right: 'm9 6 6 6-6 6',
  drag: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  upload: 'M12 16V4M7 9l5-5 5 5M4.5 15v4.5h15V15',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  external: 'M14 4h6v6M20 4l-9 9M18 14v5.5H4.5V6H10',
  menu: 'M4 7h16M4 12h16M4 17h16',
  collapse: 'M15 6l-6 6 6 6M20 4v16',
  logout: 'M15 4h4.5v16H15M10 8l-4 4 4 4M6 12h10',
  star: 'm12 4 2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z',
  crop: 'M7 3v14h14M3 7h14v14',
  replace: 'M4 12a8 8 0 0 1 13.7-5.7L20 8.6M20 4v4.6h-4.6M20 12a8 8 0 0 1-13.7 5.7L4 15.4M4 20v-4.6h4.6',
  phone: 'M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z',
  mail: 'M3.5 5.5h17v13h-17zM4 7l8 6 8-6',
  chat: 'M20.5 11.6a8.4 8.4 0 0 1-12.4 7.4L3.5 20.5l1.6-4.4A8.4 8.4 0 1 1 20.5 11.6z',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5h4',
  ban: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM6 6l12 12',
  download: 'M12 4v12M7 11l5 5 5-5M4.5 19.5h15',
  image: 'M4 5h16v14H4zM4 15l4.5-4.5 4 4 2.5-2.5L20 17',
  video: 'M3.5 6.5h12v11h-12zM15.5 10.5l5-3v9l-5-3',
  play: 'M8 5.5v13l10.5-6.5z',
  alert: 'M12 4 2.5 20h19zM12 10v4.5M12 17.2h.01',
}

export function Icon({ name, size = 18, stroke = 1.8, className }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  )
}

// ---------- Toasts ----------
const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)

// ---------- Confirm dialog ----------
const ConfirmCtx = createContext(async () => false)
export const useConfirm = () => useContext(ConfirmCtx)

export function UIProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const [dialog, setDialog] = useState(null)

  const toast = useCallback((text, kind = 'ok') => {
    const id = Math.random()
    setToasts((t) => [...t, { id, text, kind }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 7000 : 3800)
  }, [])

  // confirm({ title, body, confirmLabel, danger, input }) → resolves true/false (or the typed text)
  const confirm = useCallback((opts) => new Promise((resolve) => setDialog({ ...opts, resolve })), [])
  const close = (value) => {
    dialog?.resolve(value)
    setDialog(null)
  }

  return (
    <ToastCtx.Provider value={toast}>
      <ConfirmCtx.Provider value={confirm}>
        {children}
        <div className="toasts" aria-live="polite">
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div key={t.id} className={`toast is-${t.kind}`} layout
                initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 40 }}>
                <Icon name={t.kind === 'error' ? 'alert' : 'check'} size={16} stroke={2.2} />
                <span>{t.text}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <ConfirmDialog dialog={dialog} onClose={close} />
      </ConfirmCtx.Provider>
    </ToastCtx.Provider>
  )
}

function ConfirmDialog({ dialog, onClose }) {
  const [text, setText] = useState('')
  useEffect(() => setText(dialog?.input?.value ?? ''), [dialog])
  return (
    <Modal open={Boolean(dialog)} onClose={() => onClose(false)} title={dialog?.title} small>
      {dialog && (
        <form onSubmit={(e) => { e.preventDefault(); onClose(dialog.input ? text : true) }}>
          {dialog.body && <div className="confirm-body">{dialog.body}</div>}
          {dialog.input && (
            <label className="f">
              <span>{dialog.input.label}</span>
              <input autoFocus value={text} placeholder={dialog.input.placeholder} onChange={(e) => setText(e.target.value)} />
            </label>
          )}
          <div className="modal-actions">
            <button type="button" className="b b-ghost" onClick={() => onClose(false)}>Cancel</button>
            <button type="submit" className={`b ${dialog.danger ? 'b-danger' : 'b-primary'}`} autoFocus={!dialog.input}>
              {dialog.confirmLabel ?? 'Confirm'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}

// ---------- Modal & drawer ----------
export function Modal({ open, onClose, title, children, small, wide }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])
  return (
    <dialog ref={ref} className={`modal ${small ? 'is-small' : ''} ${wide ? 'is-wide' : ''}`}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => e.target === ref.current && onClose()}>
      {open && (
        <div className="modal-inner">
          <header className="modal-head">
            <h2>{title}</h2>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
          </header>
          <div className="modal-body">{children}</div>
        </div>
      )}
    </dialog>
  )
}

export function Drawer({ open, onClose, title, children, footer }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])
  return (
    <dialog ref={ref} className="drawer" onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => e.target === ref.current && onClose()}>
      {open && (
        <div className="drawer-inner">
          <header className="modal-head">
            <h2>{title}</h2>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
          </header>
          <div className="drawer-body">{children}</div>
          {footer && <footer className="drawer-foot">{footer}</footer>}
        </div>
      )}
    </dialog>
  )
}

// ---------- Form fields ----------
export function Field({ label, hint, children, wide }) {
  return (
    <label className={`f ${wide ? 'is-wide' : ''}`}>
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  )
}

export function Text({ label, hint, value, onChange, wide, multiline, rows = 3, ...rest }) {
  return (
    <Field label={label} hint={hint} wide={wide}>
      {multiline
        ? <textarea rows={rows} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} />
        : <input value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} />}
    </Field>
  )
}

export function NumberField({ label, hint, value, onChange, wide, ...rest }) {
  return (
    <Field label={label} hint={hint} wide={wide}>
      <input type="number" inputMode="decimal" value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} {...rest} />
    </Field>
  )
}

export function Select({ label, hint, value, onChange, options, wide }) {
  return (
    <Field label={label} hint={hint} wide={wide}>
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => {
          const [v, l] = Array.isArray(o) ? o : [o, o]
          return <option key={v} value={v}>{l}</option>
        })}
      </select>
    </Field>
  )
}

export function Toggle({ label, hint, checked, onChange, disabled }) {
  const id = useId()
  return (
    <div className={`toggle-row ${disabled ? 'is-disabled' : ''}`}>
      <div>
        <label htmlFor={id}>{label}</label>
        {hint && <small>{hint}</small>}
      </div>
      <button id={id} type="button" role="switch" aria-checked={Boolean(checked)} disabled={disabled}
        className={`switch ${checked ? 'is-on' : ''}`} onClick={() => onChange(!checked)}>
        <span />
      </button>
    </div>
  )
}

// Comma/Enter separated tags (amenities, inclusions)
export function Tags({ label, hint, value = [], onChange, placeholder = 'Type and press Enter' }) {
  const [text, setText] = useState('')
  const add = () => {
    const parts = text.split(',').map((t) => t.trim()).filter(Boolean).filter((t) => !value.includes(t))
    if (parts.length) onChange([...value, ...parts])
    setText('')
  }
  return (
    <Field label={label} hint={hint} wide>
      <div className="tags">
        {value.map((t, i) => (
          <span className="tag" key={t}>
            {t}
            <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((_, j) => j !== i))}><Icon name="close" size={12} /></button>
          </span>
        ))}
        <input value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add() }
            if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1))
          }}
          onBlur={add} />
      </div>
    </Field>
  )
}

// ---------- Lists that can be reordered ----------
export const move = (arr, from, to) => {
  const next = [...arr]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

// items: array; render(item, update, index) → fields; newItem() → blank item
export function ListEditor({ items = [], onChange, render, newItem, addLabel = 'Add item', title, itemLabel, confirmDelete = true }) {
  const confirm = useConfirm()
  const [dragFrom, setDragFrom] = useState(null)
  const update = (i) => (patch) => onChange(items.map((it, j) => (j === i ? (typeof patch === 'function' ? patch(it) : { ...it, ...patch }) : it)))
  async function remove(i) {
    if (confirmDelete) {
      const ok = await confirm({ title: 'Remove this item?', body: `“${itemLabel?.(items[i]) || 'This item'}” will be removed from the draft.`, confirmLabel: 'Remove', danger: true })
      if (!ok) return
    }
    onChange(items.filter((_, j) => j !== i))
  }
  return (
    <div className="list-editor">
      {title && <h3 className="le-title">{title}</h3>}
      {items.map((item, i) => (
        <div key={item?.id ?? i} className={`le-item ${dragFrom === i ? 'is-dragging' : ''}`}
          draggable onDragStart={(e) => { if (!e.target.closest?.('input,textarea,select,button')) { setDragFrom(i); e.dataTransfer.effectAllowed = 'move' } else e.preventDefault() }}
          onDragOver={(e) => { e.preventDefault() }}
          onDrop={(e) => { e.preventDefault(); if (dragFrom !== null && dragFrom !== i) onChange(move(items, dragFrom, i)); setDragFrom(null) }}
          onDragEnd={() => setDragFrom(null)}>
          <div className="le-bar">
            <span className="le-handle" title="Drag to reorder"><Icon name="drag" size={16} /></span>
            <span className="le-num">{i + 1}</span>
            <span className="le-label">{itemLabel?.(item) || `Item ${i + 1}`}</span>
            <div className="le-tools">
              <button type="button" className="icon-btn" disabled={i === 0} onClick={() => onChange(move(items, i, i - 1))} aria-label="Move up"><Icon name="up" size={16} /></button>
              <button type="button" className="icon-btn" disabled={i === items.length - 1} onClick={() => onChange(move(items, i, i + 1))} aria-label="Move down"><Icon name="down" size={16} /></button>
              <button type="button" className="icon-btn is-danger" onClick={() => remove(i)} aria-label="Remove"><Icon name="trash" size={16} /></button>
            </div>
          </div>
          <div className="le-body">{render(item, update(i), i)}</div>
        </div>
      ))}
      {newItem && (
        <button type="button" className="b b-soft le-add" onClick={() => onChange([...items, newItem()])}>
          <Icon name="plus" size={16} /> {addLabel}
        </button>
      )}
    </div>
  )
}

// ---------- Misc ----------
export function Empty({ icon = 'image', title, children, action }) {
  return (
    <div className="empty">
      <span className="empty-icon"><Icon name={icon} size={26} /></span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}

export function Spinner({ label = 'Loading…' }) {
  return <div className="spinner" role="status"><span />{label}</div>
}

export function Badge({ tone = 'neutral', children }) {
  return <span className={`badge is-${tone}`}>{children}</span>
}

export function Card({ title, actions, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="card-head">
          {title && <h2>{title}</h2>}
          {actions && <div className="card-actions">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  )
}

export function Progress({ value }) {
  return <div className="progress" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${value * 100}%` }} /></div>
}

export const fmtDate = (iso, opts = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  iso ? new Date(iso.length === 10 ? iso + 'T12:00' : iso).toLocaleDateString('en-IN', opts) : ''
export const fmtDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''
export const ago = (iso) => {
  const s = (Date.now() - new Date(iso)) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`
  return fmtDate(iso)
}
