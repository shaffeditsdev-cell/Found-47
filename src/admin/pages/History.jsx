import { useEffect, useState } from 'react'
import * as api from '../api.js'
import { can } from '../api.js'
import { useAuth, useDraft } from '../store.jsx'
import { Badge, Card, Empty, Icon, Spinner, ago, fmtDateTime, useConfirm, useToast } from '../ui.jsx'

export default function History() {
  const { role } = useAuth()
  const draft = useDraft()
  const toast = useToast()
  const confirm = useConfirm()
  const [versions, setVersions] = useState(null)
  const isAdmin = can(role, 'admin')

  useEffect(() => { api.listVersions().then(setVersions).catch((e) => toast(e.message, 'error')) }, [toast, draft.published?.id])

  async function restore(v) {
    const ok = await confirm({
      title: `Restore version ${v.id}?`,
      body: (
        <>
          <p>Version {v.id} is copied into the draft{draft.dirty || draft.unpublished ? ', replacing the current draft changes' : ''}. The live website does not change until you publish.</p>
          {draft.dirty && <p className="warn-text"><Icon name="alert" size={15} /> You have unsaved changes that will be lost.</p>}
        </>
      ),
      confirmLabel: 'Restore into draft',
    })
    if (!ok) return
    try {
      await api.restoreVersion(v.id)
      await draft.reload()
      toast(`Version ${v.id} restored into the draft. Preview it, then publish to make it live.`)
    } catch (err) { toast(err.message, 'error') }
  }

  async function discard() {
    const ok = await confirm({ title: 'Discard all draft changes?', body: 'The draft goes back to exactly what is live now. This cannot be undone.', confirmLabel: 'Discard changes', danger: true })
    if (!ok) return
    try {
      await api.restoreVersion(draft.published.id)
      await draft.reload()
      toast('Draft reset to the live version')
    } catch (err) { toast(err.message, 'error') }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Versions</h1>
          <p>Every publish is kept. Preview any version, or restore it into the draft and publish it again.</p>
        </div>
        {isAdmin && draft.published && (draft.unpublished || draft.dirty) && (
          <button type="button" className="b b-soft is-danger" onClick={discard}>Discard draft changes</button>
        )}
      </div>
      <Card>
        {!versions ? <Spinner /> : versions.length === 0 ? <Empty icon="history" title="Nothing published yet" /> : (
          <ol className="versions">
            {versions.map((v, i) => (
              <li key={v.id}>
                <span className="v-dot" />
                <div className="v-main">
                  <b>Version {v.id} {i === 0 && <Badge tone="ok">Live</Badge>}</b>
                  <p>{v.note || <span className="muted">No description</span>}</p>
                  <small>{fmtDateTime(v.published_at)} ({ago(v.published_at)}) · {v.published_by_email ?? 'unknown'}</small>
                </div>
                <div className="v-actions">
                  <a className="b b-soft" href={`/?preview=${v.id}`} target="_blank" rel="noopener"><Icon name="eye" size={15} /> Preview</a>
                  {isAdmin && i > 0 && <button type="button" className="b b-soft" onClick={() => restore(v)}><Icon name="history" size={15} /> Restore</button>}
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </>
  )
}
