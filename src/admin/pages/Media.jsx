import { useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import { ACCEPT, CropDialog, DropZone, MediaThumb, UploadQueue, uploadToLibrary, useUploader, validateFile } from '../media.jsx'
import { navigate, useRoute } from '../router.js'
import { findUsage, replaceUrl, usageLabel, useAuth, useDraft, useMedia } from '../store.jsx'
import { Badge, Drawer, Empty, Icon, Progress, Select, Spinner, Text, fmtDate, useConfirm, useToast } from '../ui.jsx'

const kb = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`)

export default function Media() {
  const media = useMedia()
  const { content, update } = useDraft()
  const { parts, query } = useRoute()
  const uploader = useUploader()
  const confirm = useConfirm()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [kind, setKind] = useState('')
  const [venue, setVenue] = useState('')
  const [eventType, setEventType] = useState('')
  const [usage, setUsage] = useState('') // '' | used | unused
  const [selected, setSelected] = useState([])
  const [meta, setMeta] = useState({ venue_id: '', event_type: '' })
  const dropRef = useRef(null)
  const venues = content.venues.items
  const eventTypes = [...new Set([...content.services.items.map((s) => s.title), ...media.items.map((m) => m.event_type).filter(Boolean)])]

  useEffect(() => {
    if (query.upload) dropRef.current?.querySelector('button')?.focus()
  }, [query.upload])

  const usedSet = useMemo(() => new Set(media.items.filter((m) => findUsage(content, m.url).length).map((m) => m.id)), [media.items, content])
  const list = useMemo(() => media.items.filter((m) =>
    (!kind || m.kind === kind) && (!venue || m.venue_id === venue) && (!eventType || m.event_type === eventType) &&
    (!usage || (usage === 'used') === usedSet.has(m.id)) &&
    (!q || `${m.title} ${m.alt}`.toLowerCase().includes(q.toLowerCase())),
  ), [media.items, kind, venue, eventType, usage, q, usedSet])

  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const open = parts[1] ? media.items.find((m) => m.id === parts[1]) : null

  async function bulkAssign(patch) {
    try {
      const rows = await Promise.all(selected.map((id) => api.updateMedia(id, patch)))
      rows.forEach(media.replace)
      toast(`Updated ${rows.length} file${rows.length > 1 ? 's' : ''}`)
    } catch (err) { toast(err.message, 'error') }
  }

  async function bulkDelete() {
    const items = media.items.filter((m) => selected.includes(m.id))
    const used = items.filter((m) => usedSet.has(m.id))
    const ok = await confirm({
      title: `Delete ${items.length} file${items.length > 1 ? 's' : ''}?`,
      body: used.length
        ? `${used.length} of them ${used.length > 1 ? 'are' : 'is'} used on the website. They will be removed from the draft, and from the live site when you publish. Files are deleted permanently.`
        : 'Files are deleted permanently from cloud storage.',
      confirmLabel: 'Delete permanently',
      danger: true,
    })
    if (!ok) return
    let done = 0
    for (const m of items) {
      try {
        await api.deleteMedia(m)
        media.remove(m.id)
        update([], (c) => replaceUrl(c, m.url, ''))
        done++
      } catch (err) { toast(`${m.title}: ${err.message}`, 'error') }
    }
    setSelected([])
    if (done) toast(`Deleted ${done} file${done > 1 ? 's' : ''}`)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Media library</h1>
          <p>All photos and videos, stored in the cloud. Organise them by venue and event type, then use them anywhere on the site.</p>
        </div>
      </div>

      <div className="upload-panel" ref={dropRef}>
        <DropZone onFiles={(files) => uploader.upload(files, meta)} />
        <div className="upload-meta">
          <span className="muted small">Tag new uploads with:</span>
          {venues.length > 0 && (
            <select value={meta.venue_id} onChange={(e) => setMeta((m) => ({ ...m, venue_id: e.target.value }))} aria-label="Venue for new uploads">
              <option value="">No venue</option>{venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          )}
          <select value={meta.event_type} onChange={(e) => setMeta((m) => ({ ...m, event_type: e.target.value }))} aria-label="Event type for new uploads">
            <option value="">No event type</option>{eventTypes.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <UploadQueue queue={uploader.queue} />
      </div>

      <div className="toolbar">
        <label className="search-inline"><Icon name="search" size={16} /><input type="search" placeholder="Search titles" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Type"><option value="">Photos & videos</option><option value="image">Photos</option><option value="video">Videos</option></select>
        {venues.length > 0 && <select value={venue} onChange={(e) => setVenue(e.target.value)} aria-label="Venue"><option value="">All venues</option>{venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select>}
        <select value={eventType} onChange={(e) => setEventType(e.target.value)} aria-label="Event type"><option value="">All event types</option>{eventTypes.map((t) => <option key={t}>{t}</option>)}</select>
        <select value={usage} onChange={(e) => setUsage(e.target.value)} aria-label="Usage"><option value="">Used & unused</option><option value="used">Used on the site</option><option value="unused">Not used</option></select>
      </div>

      {selected.length > 0 && (
        <div className="bulk">
          <b>{selected.length} selected</b>
          {venues.length > 0 && (
            <select defaultValue="" onChange={(e) => { if (e.target.value !== '') bulkAssign({ venue_id: e.target.value === '-' ? null : e.target.value }); e.target.value = '' }} aria-label="Set venue">
              <option value="" disabled>Set venue…</option><option value="-">No venue</option>{venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          )}
          <select defaultValue="" onChange={(e) => { if (e.target.value !== '') bulkAssign({ event_type: e.target.value === '-' ? null : e.target.value }); e.target.value = '' }} aria-label="Set event type">
            <option value="" disabled>Set event type…</option><option value="-">No event type</option>{eventTypes.map((t) => <option key={t}>{t}</option>)}
          </select>
          <button type="button" className="b b-soft is-danger" onClick={bulkDelete}><Icon name="trash" size={15} /> Delete</button>
          <button type="button" className="b b-ghost" onClick={() => setSelected([])}>Clear</button>
        </div>
      )}

      {media.loading ? <Spinner /> : media.error ? <Empty icon="alert" title="Couldn't load the library">{media.error}</Empty> : list.length === 0 ? (
        <Empty title={media.items.length ? 'No files match these filters' : 'No files yet'}>{media.items.length ? 'Try clearing a filter.' : 'Upload photos and videos above.'}</Empty>
      ) : (
        <div className="media-grid">
          {list.map((m) => (
            <div key={m.id} className={`media-tile ${selected.includes(m.id) ? 'is-sel' : ''}`}>
              <button type="button" className="media-open" onClick={() => navigate(`/media/${m.id}`)} aria-label={`Open ${m.title || 'file'}`}>
                <MediaThumb item={m} />
              </button>
              <label className="media-check" title="Select">
                <input type="checkbox" checked={selected.includes(m.id)} onChange={() => toggle(m.id)} aria-label={`Select ${m.title || 'file'}`} />
              </label>
              <div className="media-meta">
                <b>{m.title || 'Untitled'}</b>
                <small>{usedSet.has(m.id) ? <Badge tone="ok">In use</Badge> : null} {m.event_type || (venues.find((v) => v.id === m.venue_id)?.name ?? '')}</small>
              </div>
            </div>
          ))}
        </div>
      )}
      <MediaDrawer item={open} onClose={() => navigate('/media')} />
    </>
  )
}

function MediaDrawer({ item, onClose }) {
  const media = useMedia()
  const draft = useDraft()
  const { user } = useAuth()
  const toast = useToast()
  const confirm = useConfirm()
  const [form, setForm] = useState(null)
  const [cropping, setCropping] = useState(false)
  const [replacing, setReplacing] = useState(0)
  const fileRef = useRef(null)
  const venues = draft.content.venues.items
  const eventTypes = [...new Set([...draft.content.services.items.map((s) => s.title), ...media.items.map((m) => m.event_type).filter(Boolean)])]

  useEffect(() => { if (item) setForm({ title: item.title ?? '', alt: item.alt ?? '', venue_id: item.venue_id ?? '', event_type: item.event_type ?? '' }) }, [item])
  if (!item) return <Drawer open={false} onClose={onClose} />

  const inDraft = findUsage(draft.content, item.url)
  const live = draft.publishedContent ? findUsage(draft.publishedContent, item.url) : []
  const changed = form && (form.title !== (item.title ?? '') || form.alt !== (item.alt ?? '') || form.venue_id !== (item.venue_id ?? '') || form.event_type !== (item.event_type ?? ''))

  async function save() {
    try {
      const row = await api.updateMedia(item.id, { ...form, venue_id: form.venue_id || null, event_type: form.event_type || null })
      media.replace(row)
      // Keep alt text in step wherever the gallery uses this file
      if (form.alt !== (item.alt ?? '')) {
        draft.update(['gallery', 'items'], (list) => list.map((g) => (g.url === item.url && !g.alt ? { ...g, alt: form.alt } : g)))
      }
      toast('Saved')
    } catch (err) { toast(err.message, 'error') }
  }

  async function replaceFile(file) {
    const err = validateFile(file)
    if (err) { toast(err, 'error'); return }
    if ((file.type.startsWith('video/') ? 'video' : 'image') !== item.kind) { toast(`Choose a ${item.kind === 'video' ? 'video' : 'photo'} to replace this ${item.kind}`, 'error'); return }
    setReplacing(0.01)
    try {
      const fresh = await uploadToLibrary(file, { user, meta: { ...form }, onProgress: (p) => setReplacing(Math.max(0.01, p)) })
      // Point every use in the draft at the new file; keep the old file so the live site works until you publish
      draft.update([], (c) => replaceUrl(c, item.url, fresh.url))
      media.add(fresh)
      toast(inDraft.length ? `Replaced in ${inDraft.length} place${inDraft.length > 1 ? 's' : ''}. Publish to update the live site.` : 'New file uploaded')
      navigate(`/media/${fresh.id}`)
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setReplacing(0)
    }
  }

  async function remove() {
    const ok = await confirm({
      title: 'Delete this file permanently?',
      body: (
        <>
          {live.length > 0 && <p className="warn-text"><Icon name="alert" size={15} /> It is on the live website ({[...new Set(live.map(usageLabel))].join(', ')}). It will disappear from there immediately, and from the draft too.</p>}
          {live.length === 0 && inDraft.length > 0 && <p>It is used in the draft ({[...new Set(inDraft.map(usageLabel))].join(', ')}) and will be removed from there.</p>}
          <p>This cannot be undone.</p>
        </>
      ),
      confirmLabel: 'Delete permanently',
      danger: true,
    })
    if (!ok) return
    try {
      await api.deleteMedia(item)
      media.remove(item.id)
      if (inDraft.length) draft.update([], (c) => replaceUrl(c, item.url, ''))
      toast(live.length ? 'Deleted. Publish now so the live site updates.' : 'Deleted')
      onClose()
    } catch (err) { toast(err.message, 'error') }
  }

  return (
    <Drawer open onClose={onClose} title={item.title || 'File'}
      footer={<>
        <button type="button" className="b b-soft is-danger" onClick={remove}><Icon name="trash" size={15} /> Delete</button>
        <button type="button" className="b b-primary" disabled={!changed} onClick={save}>Save details</button>
      </>}>
      <div className="stack">
        <div className="media-preview">
          {item.kind === 'video' ? <video src={item.url} controls playsInline /> : <img src={item.url} alt={item.alt ?? ''} />}
        </div>
        <div className="media-actions">
          <button type="button" className="b b-soft" onClick={() => fileRef.current.click()} disabled={replacing > 0}><Icon name="replace" size={15} /> Replace file</button>
          {item.kind === 'image' && <button type="button" className="b b-soft" onClick={() => setCropping(true)}><Icon name="crop" size={15} /> Crop</button>}
          <a className="b b-soft" href={item.url} target="_blank" rel="noopener"><Icon name="external" size={15} /> Open</a>
          <button type="button" className="b b-soft" onClick={() => navigator.clipboard.writeText(item.url).then(() => toast('Link copied'))}>Copy link</button>
          <input ref={fileRef} type="file" accept={ACCEPT} hidden onChange={(e) => { if (e.target.files[0]) replaceFile(e.target.files[0]); e.target.value = '' }} />
        </div>
        {replacing > 0 && <Progress value={replacing} />}
        <p className="muted small">
          {item.kind === 'video' ? 'Video' : 'Photo'}{item.width ? ` · ${item.width} × ${item.height}` : ''}{item.size ? ` · ${kb(item.size)}` : ''} · added {fmtDate(item.created_at)}
        </p>
        <p className="small">
          {inDraft.length ? <>Used in: <b>{[...new Set(inDraft.map(usageLabel))].join(', ')}</b>{live.length ? ' (live)' : ' (draft only)'}</> : 'Not used on the website.'}
        </p>
        {form && (
          <>
            <Text label="Title" value={form.title} onChange={(v) => setForm((f) => ({ ...f, title: v }))} />
            <Text label="Description for screen readers (alt text)" multiline rows={2} value={form.alt} onChange={(v) => setForm((f) => ({ ...f, alt: v }))} />
            {venues.length > 0 && <Select label="Venue" value={form.venue_id} options={[['', 'No venue'], ...venues.map((v) => [v.id, v.name])]} onChange={(v) => setForm((f) => ({ ...f, venue_id: v }))} />}
            <Select label="Event type" value={form.event_type} options={[['', 'No event type'], ...eventTypes]} onChange={(v) => setForm((f) => ({ ...f, event_type: v }))} />
          </>
        )}
      </div>
      {cropping && <CropDialog src={item.url} onClose={() => setCropping(false)} onDone={(row) => navigate(`/media/${row.id}`)} />}
    </Drawer>
  )
}
