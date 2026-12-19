import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/montserrat/latin-300.css'
import '@fontsource/montserrat/latin-ext-300.css'
import '@fontsource/montserrat/latin-400.css'
import '@fontsource/montserrat/latin-ext-400.css'
import '@fontsource/montserrat/latin-500.css'
import '@fontsource/montserrat/latin-ext-500.css'
import '@fontsource/montserrat/latin-600.css'
import '@fontsource/montserrat/latin-ext-600.css'
import '@fontsource/caveat/latin-600.css'
import '@fontsource/caveat/latin-ext-600.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import '@fontsource/instrument-serif/latin-ext-400-italic.css'
import './index.css'
import App from './App.jsx'
import { loadPreview, loadPublished, previewRequest, readCache } from './site/loadSite.js'

const root = createRoot(document.getElementById('root'))
const render = (site) => root.render(<StrictMode><App site={site} /></StrictMode>)

async function start() {
  const preview = previewRequest()
  if (preview) {
    try {
      render({ content: await loadPreview(preview), mode: 'preview', label: preview.label })
    } catch (err) {
      const { content } = await loadPublished()
      render({ content, mode: 'preview-error', label: err.message })
    }
    return
  }

  // Repeat visitors see the last published version instantly, then any update
  const cached = readCache()
  if (cached) {
    render({ content: cached, mode: 'live' })
    loadPublished().then((r) => r.source === 'live' && render({ content: r.content, mode: 'live' }))
    return
  }
  const { content, source } = await loadPublished()
  render({ content, mode: source === 'live' ? 'live' : 'fallback' })
}

start()
