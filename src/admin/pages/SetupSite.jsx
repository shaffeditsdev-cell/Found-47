import { useState } from 'react'
import { DEFAULT_CONTENT } from '../../content/defaults.js'
import * as api from '../api.js'
import { can } from '../api.js'
import { replaceUrl, useAuth, useDraft, useMedia } from '../store.jsx'
import { Icon, Progress, useToast } from '../ui.jsx'

// Strings in the document that point at images bundled with the site's code
const isBundled = (s) => typeof s === 'string' && (s.startsWith('/src/assets/') || s.startsWith('/assets/') || s.startsWith('data:image/'))
function bundledUrls(value, out = new Set()) {
  if (isBundled(value)) out.add(value)
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => bundledUrls(v, out))
  return out
}

// Captions and alt text for each photo, so the library starts organised
function describe(url) {
  const g = DEFAULT_CONTENT.gallery.items.find((p) => p.url === url)
  if (g) return { title: g.caption, alt: g.alt }
  if (url === DEFAULT_CONTENT.brand.logo) return { title: 'Logo (light)', alt: 'Found47 logo' }
  if (url === DEFAULT_CONTENT.brand.logoFull) return { title: 'Logo with tagline', alt: 'Found47. Create. Connect. Curate.' }
  const name = url.split('/').pop().split('?')[0].replace(/-[A-Za-z0-9_]{8}(?=\.)/, '').replace(/\.[^.]+$/, '')
  return { title: name.replace(/[-_]/g, ' '), alt: '' }
}

// First run: copy the current website (text and photos) into the database and
// cloud storage, so everything becomes editable here.
export default function SetupSite() {
  const { user, role } = useAuth()
  const draft = useDraft()
  const media = useMedia()
  const toast = useToast()
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState('')
  const isAdmin = can(role, 'admin')

  async function start() {
    setError('')
    try {
      let doc = structuredClone(DEFAULT_CONTENT)
      const urls = [...bundledUrls(doc)]
      for (let i = 0; i < urls.length; i++) {
        setProgress({ step: `Uploading photo ${i + 1} of ${urls.length}`, value: i / (urls.length + 1) })
        const res = await fetch(urls[i])
        if (!res.ok) throw new Error(`Could not read ${urls[i]}`)
        const blob = await res.blob()
        const info = describe(urls[i])
        const bmp = await createImageBitmap(blob).catch(() => null)
        const up = await api.uploadFile(blob, { name: info.title, folder: 'site' })
        const row = await api.createMediaRow({
          path: up.path, url: up.url, kind: 'image', mime: up.type, size: up.size,
          width: bmp?.width ?? null, height: bmp?.height ?? null, title: info.title, alt: info.alt,
          venue_id: DEFAULT_CONTENT.venues.items[0]?.id ?? null, created_by: user.id,
        })
        bmp?.close()
        media.add(row)
        doc = replaceUrl(doc, urls[i], up.url)
      }
      setProgress({ step: 'Saving your website content', value: urls.length / (urls.length + 1) })
      await api.saveDraft(doc, null)
      if (isAdmin) {
        setProgress({ step: 'Publishing', value: 0.97 })
        await api.publishSite('Imported the existing website')
      }
      await draft.reload()
      toast(isAdmin ? 'Website imported and published. Everything is editable now.' : 'Website imported as a draft.')
    } catch (err) {
      setError(err.message)
      setProgress(null)
    }
  }

  return (
    <div className="setup">
      <span className="empty-icon"><Icon name="website" size={28} /></span>
      <h1>Set up your website content</h1>
      <p>
        This copies everything on your current website (text, prices, rules, event types and all {bundledUrls(DEFAULT_CONTENT).size} photos)
        into the database and cloud storage. After that, every part of the site can be edited here, and nothing on the live site changes until you publish.
      </p>
      {progress ? (
        <div className="setup-progress"><Progress value={progress.value} /><small>{progress.step}…</small></div>
      ) : (
        <button type="button" className="b b-primary b-lg" onClick={start}>
          <Icon name="upload" size={17} /> Import current website
        </button>
      )}
      {error && <p className="auth-msg is-error">{error}</p>}
    </div>
  )
}
