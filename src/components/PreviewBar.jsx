import { useSite } from '../site/SiteContext.jsx'

// Shown to staff viewing unpublished content
export default function PreviewBar() {
  const { mode, label } = useSite()
  const failed = mode === 'preview-error'
  return (
    <div className={`preview-bar ${failed ? 'is-error' : ''}`} role="status">
      <span className="preview-dot" aria-hidden="true" />
      <span>{failed ? `Preview unavailable: ${label}. Showing the live site.` : `Preview: ${label || 'Draft'} (not live)`}</span>
      <a href="/admin/">Back to dashboard</a>
      <a href="/">View live site</a>
    </div>
  )
}
