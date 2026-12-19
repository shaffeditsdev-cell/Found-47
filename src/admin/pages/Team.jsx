import { useEffect, useState } from 'react'
import * as api from '../api.js'
import { useAuth } from '../store.jsx'
import { Badge, Card, Empty, Spinner, fmtDate, useConfirm, useToast } from '../ui.jsx'

const ROLES = [['', 'No access'], ['editor', 'Editor'], ['admin', 'Admin'], ['owner', 'Owner']]
const ROLE_HELP = {
  editor: 'Edits website content, venues, offers and media. Cannot publish or see customer details.',
  admin: 'Everything an editor can do, plus publishing, bookings, enquiries and the calendar.',
  owner: 'Everything, plus approving team members and changing roles.',
}

export default function Team() {
  const { user } = useAuth()
  const toast = useToast()
  const confirm = useConfirm()
  const [team, setTeam] = useState(null)
  useEffect(() => { api.listTeam().then(setTeam).catch((e) => toast(e.message, 'error')) }, [toast])

  async function change(member, role) {
    const label = ROLES.find(([r]) => r === role)[1]
    const ok = await confirm({
      title: role ? `Make ${member.full_name || member.email} ${label.toLowerCase()}?` : `Remove ${member.full_name || member.email}'s access?`,
      body: role ? ROLE_HELP[role] : 'They lose access to the dashboard straight away. You can give it back later.',
      confirmLabel: role ? 'Change role' : 'Remove access',
      danger: !role || role === 'owner',
    })
    if (!ok) return
    try {
      await api.setRole(member.id, role)
      setTeam((t) => t.map((m) => (m.id === member.id ? { ...m, role: role || null } : m)))
      toast('Role updated')
    } catch (err) { toast(err.message, 'error') }
  }

  if (!team) return <Spinner />
  const pending = team.filter((m) => !m.role)
  const active = team.filter((m) => m.role)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Team</h1>
          <p>New team members open <b>{window.location.origin}/admin/</b>, choose “Request access” and confirm their email. They appear here for you to approve.</p>
        </div>
      </div>
      <Card title={`Waiting for approval (${pending.length})`}>
        {pending.length === 0 ? <p className="muted small">No requests right now.</p> : (
          <ul className="team">
            {pending.map((m) => (
              <li key={m.id}>
                <span className="avatar">{(m.full_name || m.email)[0].toUpperCase()}</span>
                <div><b>{m.full_name || 'No name'}</b><small>{m.email} · requested {fmtDate(m.created_at)}</small></div>
                <button type="button" className="b b-soft" onClick={() => change(m, 'editor')}>Approve as editor</button>
                <button type="button" className="b b-primary" onClick={() => change(m, 'admin')}>Approve as admin</button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Team members">
        {active.length === 0 ? <Empty icon="team" title="No members" /> : (
          <ul className="team">
            {active.map((m) => (
              <li key={m.id}>
                <span className="avatar">{(m.full_name || m.email)[0].toUpperCase()}</span>
                <div><b>{m.full_name || m.email}</b><small>{m.email}</small></div>
                {m.id === user.id ? <Badge tone="gold">{m.role} (you)</Badge> : (
                  <select value={m.role ?? ''} onChange={(e) => change(m, e.target.value)} aria-label={`Role for ${m.email}`}>
                    {ROLES.map(([r, l]) => <option key={r} value={r}>{l}</option>)}
                  </select>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="What each role can do">
        <dl className="roles">
          {Object.entries(ROLE_HELP).map(([r, text]) => <div key={r}><dt>{r}</dt><dd>{text}</dd></div>)}
        </dl>
      </Card>
    </>
  )
}
