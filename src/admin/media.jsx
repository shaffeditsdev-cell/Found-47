// Media helpers: upload with progress, library picker, image field and cropper
import { useCallback, useMemo, useRef, useState } from 'react'
import Cropper from 'react-easy-crop'
import * as api from './api.js'
import { useAuth, useDraft, useMedia } from './store.jsx'
import { Empty, Icon, Modal, Progress, useToast } from './ui.jsx'

export const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime'
const MAX_BYTES = 50 * 1024 * 1024
const MAX_SIDE = 2400

const baseName = (name) => String(name).replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim()

// Large photos are scaled down in the browser before upload (faster site, smaller files)
async function prepareImage(file) {
  if (file.type === 'image/gif' || file.type === 'image/avif') return { blob: file }
  const bmp = await createImageBitmap(file)
  const { width, height } = bmp
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height))
  if (scale === 1 && file.size < 1.5 * 1024 * 1024) {
    bmp.close()
    return { blob: file, width, height }
  }
  const w = Math.round(width * scale)
  const h = Math.round(height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d').drawImage(bmp, 0, 0, w, h)
  bmp.close()
  const type = file.type === 'image/png' ? 'image/webp' : 'image/jpeg'
  const blob = await new Promise((res) => canvas.toBlob(res, type, 0.86))
  return { blob: blob ?? file, width: w, height: h }
}

function videoSize(file) {
  return new Promise((resolve) => {
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.onloadedmetadata = () => { resolve({ width: v.videoWidth, height: v.videoHeight }); URL.revokeObjectURL(v.src) }
    v.onerror = () => resolve({})
    v.src = URL.createObjectURL(file)
  })
}

export function validateFile(file) {
  if (!ACCEPT.split(',').includes(file.type)) return `${file.name}: only JPG, PNG, WebP, GIF, AVIF, MP4, WebM or MOV files`
  if (file.size > MAX_BYTES) return `${file.name}: larger than 50 MB`
  return null
}

// Upload one file and add it to the media library. Returns the media row.
export async function uploadToLibrary(file, { user, meta = {}, onProgress, folder } = {}) {
  const isVideo = file.type.startsWith('video/')
  const prepared = isVideo ? { blob: file, ...(await videoSize(file)) } : await prepareImage(file)
  const up = await api.uploadFile(prepared.blob, { name: file.name, folder, onProgress })
  return api.createMediaRow({
    path: up.path,
    url: up.url,
    kind: isVideo ? 'video' : 'image',
    mime: up.type,
    size: up.size,
    width: prepared.width ?? null,
    height: prepared.height ?? null,
    title: meta.title ?? baseName(file.name),
    alt: meta.alt ?? '',
    venue_id: meta.venue_id || null,
    event_type: meta.event_type || null,
    created_by: user.id,
  })
}

// Upload queue with per-file progress
export function useUploader() {
  const { user } = useAuth()
  const media = useMedia()
  const toast = useToast()
  const [queue, setQueue] = useState([])

  const upload = useCallback(async (fileList, meta) => {
    const files = [...fileList]
    const errors = files.map(validateFile).filter(Boolean)
    errors.forEach((e) => toast(e, 'error'))
    const ok = files.filter((f) => !validateFile(f))
    const entries = ok.map((f) => ({ id: Math.random().toString(36).slice(2), name: f.name, progress: 0, status: 'waiting' }))
    setQueue((q) => [...q, ...entries])
    const set = (id, patch) => setQueue((q) => q.map((e) => (e.id === id ? { ...e, ...patch } : e)))
    const done = []
    // Two at a time keeps things quick without saturating a phone connection
    let next = 0
    async function worker() {
      while (next < ok.length) {
        const i = next++
        const entry = entries[i]
        set(entry.id, { status: 'uploading' })
        try {
          const row = await uploadToLibrary(ok[i], { user, meta, onProgress: (p) => set(entry.id, { progress: p }) })
          media.add(row)
          done[i] = row
          set(entry.id, { status: 'done', progress: 1 })
        } catch (err) {
          set(entry.id, { status: 'error', error: err.message })
          toast(`${ok[i].name}: ${err.message}`, 'error')
        }
      }
    }
    await Promise.all([worker(), worker()])
    const rows = done.filter(Boolean)
    if (rows.length) toast(`${rows.length} file${rows.length > 1 ? 's' : ''} uploaded`)
    setTimeout(() => setQueue((q) => q.filter((e) => e.status !== 'done')), 2500)
    return rows
  }, [user, media, toast])

  return { queue, upload, busy: queue.some((e) => e.status === 'uploading' || e.status === 'waiting') }
}

export function UploadQueue({ queue }) {
  if (!queue.length) return null
  return (
    <ul className="upq">
      {queue.map((e) => (
        <li key={e.id} className={`is-${e.status}`}>
          <span className="upq-name">{e.name}</span>
          {e.status === 'error' ? <small className="upq-err">{e.error}</small> : <Progress value={e.progress} />}
          <small>{e.status === 'done' ? 'Done' : e.status === 'error' ? 'Failed' : `${Math.round(e.progress * 100)}%`}</small>
        </li>
      ))}
    </ul>
  )
}

export function DropZone({ onFiles, disabled, compact, label = 'Drop photos or videos here, or click to choose' }) {
  const input = useRef(null)
  const [over, setOver] = useState(false)
  return (
    <div className={`drop ${over ? 'is-over' : ''} ${compact ? 'is-compact' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (!disabled && e.dataTransfer.files.length) onFiles(e.dataTransfer.files) }}>
      <button type="button" onClick={() => input.current.click()} disabled={disabled}>
        <Icon name="upload" size={22} />
        <span>{label}</span>
        <small>JPG, PNG, WebP, GIF, MP4 or WebM, up to 50 MB each. Large photos are resized automatically.</small>
      </button>
      <input ref={input} type="file" multiple accept={ACCEPT} hidden onChange={(e) => { if (e.target.files.length) onFiles(e.target.files); e.target.value = '' }} />
    </div>
  )
}

export function MediaThumb({ item, url, className = '' }) {
  const src = item?.url ?? url
  const kind = item?.kind ?? (/\.(mp4|webm|mov)(\?|$)/i.test(src ?? '') ? 'video' : 'image')
  if (!src) return <span className={`thumb is-empty ${className}`}><Icon name="image" /></span>
  return (
    <span className={`thumb ${className}`}>
      {kind === 'video' ? <video src={`${src}#t=0.1`} muted playsInline preload="metadata" /> : <img src={src} alt="" loading="lazy" decoding="async" />}
      {kind === 'video' && <i className="thumb-play"><Icon name="play" size={14} /></i>}
    </span>
  )
}

// Choose one or more files from the library (or upload new ones)
export function MediaPicker({ open, onClose, onPick, multiple = false, kind = 'image', title }) {
  const media = useMedia()
  const draft = useDraft()
  const uploader = useUploader()
  const [selected, setSelected] = useState([])
  const [q, setQ] = useState('')
  const [venue, setVenue] = useState('')
  const venues = draft.content?.venues.items ?? []

  const list = useMemo(() => media.items.filter((m) =>
    (kind === 'any' || m.kind === kind) &&
    (!venue || m.venue_id === venue) &&
    (!q || `${m.title} ${m.alt} ${m.event_type}`.toLowerCase().includes(q.toLowerCase())),
  ), [media.items, kind, venue, q])

  const toggle = (m) => {
    if (!multiple) { setSelected([m]); return }
    setSelected((s) => (s.some((x) => x.id === m.id) ? s.filter((x) => x.id !== m.id) : [...s, m]))
  }
  const close = () => { setSelected([]); onClose() }
  const pick = (items) => { onPick(items); close() }

  async function onFiles(files) {
    const rows = await uploader.upload(files, { venue_id: venue || null })
    const usable = rows.filter((r) => kind === 'any' || r.kind === kind)
    if (!usable.length) return
    if (multiple) setSelected((s) => [...s, ...usable])
    else pick([usable[0]])
  }

  return (
    <Modal open={open} onClose={close} title={title ?? (multiple ? 'Choose files' : 'Choose a file')} wide>
      <DropZone onFiles={onFiles} compact />
      <UploadQueue queue={uploader.queue} />
      <div className="picker-tools">
        <label className="search-inline"><Icon name="search" size={16} /><input type="search" placeholder="Search by title" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        {venues.length > 1 && (
          <select value={venue} onChange={(e) => setVenue(e.target.value)} aria-label="Filter by venue">
            <option value="">All venues</option>
            {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        )}
      </div>
      {list.length === 0 ? (
        <Empty title={media.items.length ? 'No matching files' : 'Your library is empty'}>Upload files above to use them here.</Empty>
      ) : (
        <div className="picker-grid">
          {list.map((m) => {
            const on = selected.some((x) => x.id === m.id)
            return (
              <button type="button" key={m.id} className={`picker-item ${on ? 'is-on' : ''}`} onClick={() => toggle(m)} onDoubleClick={() => !multiple && pick([m])}
                aria-pressed={on} title={m.title}>
                <MediaThumb item={m} />
                {on && <span className="picker-check"><Icon name="check" size={14} stroke={2.6} /></span>}
                <small>{m.title || 'Untitled'}</small>
              </button>
            )
          })}
        </div>
      )}
      <div className="modal-actions sticky">
        <span className="muted">{selected.length ? `${selected.length} selected` : multiple ? 'Select one or more' : 'Select a file'}</span>
        <button type="button" className="b b-ghost" onClick={close}>Cancel</button>
        <button type="button" className="b b-primary" disabled={!selected.length} onClick={() => pick(selected)}>Use {multiple && selected.length > 1 ? `${selected.length} files` : 'file'}</button>
      </div>
    </Modal>
  )
}

// A single image/video slot in a form: preview, choose, crop, remove
export function MediaField({ label, hint, value, onChange, kind = 'image', aspect, allowRemove = true }) {
  const [picking, setPicking] = useState(false)
  const [cropping, setCropping] = useState(false)
  const isVideo = kind === 'video' || /\.(mp4|webm|mov)(\?|$)/i.test(value ?? '')
  return (
    <div className="f is-wide media-field">
      <span>{label}</span>
      <div className="mf-row">
        <MediaThumb url={value} className="mf-thumb" />
        <div className="mf-actions">
          <button type="button" className="b b-soft" onClick={() => setPicking(true)}><Icon name={value ? 'replace' : 'plus'} size={15} /> {value ? 'Replace' : 'Choose'}</button>
          {value && !isVideo && <button type="button" className="b b-soft" onClick={() => setCropping(true)}><Icon name="crop" size={15} /> Crop</button>}
          {value && allowRemove && <button type="button" className="b b-soft is-danger" onClick={() => onChange('')}><Icon name="trash" size={15} /> Remove</button>}
        </div>
      </div>
      {hint && <small>{hint}</small>}
      <MediaPicker open={picking} onClose={() => setPicking(false)} kind={kind} onPick={([m]) => onChange(m.url)} />
      {cropping && <CropDialog src={value} aspect={aspect} onClose={() => setCropping(false)} onDone={(row) => onChange(row.url)} />}
    </div>
  )
}

const ASPECTS = [['Original', null], ['Square 1:1', 1], ['Landscape 4:3', 4 / 3], ['Wide 16:9', 16 / 9], ['Portrait 3:4', 3 / 4], ['Tour frame', 528 / 700], ['Hero arch', 528 / 630]]

// Crops an image and saves the result as a new file in the library (the original is kept)
export function CropDialog({ src, aspect: initialAspect, onClose, onDone }) {
  const { user } = useAuth()
  const media = useMedia()
  const toast = useToast()
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [natural, setNatural] = useState(null)
  const [aspect, setAspect] = useState(initialAspect ?? null)
  const [area, setArea] = useState(null)
  const [saving, setSaving] = useState(0)
  const original = media.items.find((m) => m.url === src)

  async function save() {
    if (!area) return
    setSaving(0.01)
    try {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.src = src
      await img.decode()
      const canvas = document.createElement('canvas')
      const scale = Math.min(1, MAX_SIDE / Math.max(area.width, area.height))
      canvas.width = Math.round(area.width * scale)
      canvas.height = Math.round(area.height * scale)
      canvas.getContext('2d').drawImage(img, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Could not crop this image'))), 'image/jpeg', 0.9))
      const file = new File([blob], `${original?.title || 'cropped'}-crop.jpg`, { type: 'image/jpeg' })
      const row = await uploadToLibrary(file, {
        user,
        meta: { title: `${original?.title || 'Photo'} (cropped)`, alt: original?.alt, venue_id: original?.venue_id, event_type: original?.event_type },
        onProgress: (p) => setSaving(Math.max(0.01, p)),
      })
      media.add(row)
      toast('Cropped copy saved to the library')
      onDone(row)
      onClose()
    } catch (err) {
      toast(err.message, 'error')
      setSaving(0)
    }
  }

  return (
    <Modal open onClose={onClose} title="Crop image" wide>
      <div className="crop-area">
        <Cropper image={src} crop={crop} zoom={zoom} aspect={aspect ?? (natural ? natural : 4 / 3)}
          onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, px) => setArea(px)}
          onMediaLoaded={(m) => setNatural(m.naturalWidth / m.naturalHeight)} />
      </div>
      <div className="crop-tools">
        <div className="seg">
          {ASPECTS.map(([l, a]) => (
            <button type="button" key={l} className={aspect === a ? 'is-on' : ''} onClick={() => setAspect(a)}>{l}</button>
          ))}
        </div>
        <label className="zoom"><span>Zoom</span><input type="range" min={1} max={4} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} /></label>
      </div>
      {saving > 0 && <Progress value={saving} />}
      <div className="modal-actions">
        <span className="muted">Saves a cropped copy; the original stays in the library.</span>
        <button type="button" className="b b-ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="b b-primary" onClick={save} disabled={!area || saving > 0}>{saving > 0 ? 'Saving…' : 'Save crop'}</button>
      </div>
    </Modal>
  )
}

// A reorderable strip of images/videos (venue photos, gallery)
export function MediaList({ label, hint, value = [], onChange, kind = 'image', cover, onCover }) {
  const [picking, setPicking] = useState(false)
  const [drag, setDrag] = useState(null)
  const moveTo = (from, to) => {
    const next = [...value]
    const [x] = next.splice(from, 1)
    next.splice(to, 0, x)
    onChange(next)
  }
  return (
    <div className="f is-wide">
      <span>{label}</span>
      <div className="mlist">
        {value.map((url, i) => (
          <div key={url + i} className={`mlist-item ${drag === i ? 'is-dragging' : ''} ${cover === url ? 'is-cover' : ''}`} draggable
            onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDragEnd={() => setDrag(null)}
            onDrop={(e) => { e.preventDefault(); if (drag !== null && drag !== i) moveTo(drag, i); setDrag(null) }}>
            <MediaThumb url={url} />
            {cover === url && <span className="mlist-badge">Cover</span>}
            <div className="mlist-tools">
              <button type="button" disabled={i === 0} onClick={() => moveTo(i, i - 1)} aria-label="Move left"><Icon name="left" size={14} /></button>
              {onCover && kind === 'image' && cover !== url && <button type="button" onClick={() => onCover(url)} aria-label="Set as cover" title="Set as cover"><Icon name="star" size={14} /></button>}
              <button type="button" disabled={i === value.length - 1} onClick={() => moveTo(i, i + 1)} aria-label="Move right"><Icon name="right" size={14} /></button>
              <button type="button" className="is-danger" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Remove"><Icon name="trash" size={14} /></button>
            </div>
          </div>
        ))}
        <button type="button" className="mlist-add" onClick={() => setPicking(true)}><Icon name="plus" /> Add {kind === 'video' ? 'videos' : 'photos'}</button>
      </div>
      {hint && <small>{hint}</small>}
      <MediaPicker open={picking} onClose={() => setPicking(false)} kind={kind} multiple
        onPick={(items) => onChange([...value, ...items.map((m) => m.url).filter((u) => !value.includes(u))])} />
    </div>
  )
}
