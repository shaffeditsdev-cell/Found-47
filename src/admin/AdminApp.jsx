import { useEffect, useState } from 'react'
import { isConfigured } from '../lib/supabase.js'
import logo from '../assets/logo.png'
import * as api from './api.js'
import Shell from './Shell.jsx'
import { AuthProvider } from './store.jsx'
import { Icon, Spinner, UIProvider } from './ui.jsx'

// Sign-in gate: no session → login; signed in without a role → waiting for approval
export default function AdminApp() {
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(undefined)
  const [recovery, setRecovery] = useState(false)
  const [open, setOpen] = useState(undefined) // no-login mode switched on in the database?

  useEffect(() => {
    if (!isConfigured) return
    let sub
    api.client().then((sb) => {
      sb.auth.getSession().then(({ data }) => setSession(data.session))
      sub = sb.auth.onAuthStateChange((event, s) => {
        if (event === 'PASSWORD_RECOVERY') setRecovery(true)
        setSession(s)
      }).data.subscription
    })
    return () => sub?.unsubscribe()
  }, [])

  const userId = session?.user?.id
  const signedOut = session === null
  useEffect(() => {
    if (signedOut) api.isOpenDashboard().then(setOpen).catch(() => setOpen(false))
  }, [signedOut])
  // Keyed on the user id only: token refreshes must not reload (and unmount) the dashboard
  useEffect(() => {
    if (!userId) { setProfile(signedOut ? null : undefined); return }
    setProfile(undefined)
    api.myProfile(userId).then(setProfile).catch(() => setProfile(null))
  }, [userId, signedOut])

  if (!isConfigured) {
    return (
      <AuthScreen title="Connect the database">
        <p>Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> to <code>.env</code>, then restart the site. See README.</p>
      </AuthScreen>
    )
  }
  if (session === undefined || (session && profile === undefined) || (!session && open === undefined)) return <div className="boot"><Spinner /></div>

  // No-login mode: straight into the dashboard
  if (!session && open) {
    return (
      <UIProvider>
        <AuthProvider value={{ user: { id: null, email: null }, profile: api.GUEST_PROFILE, role: 'admin', guest: true, setProfile: () => {} }}>
          <Shell />
        </AuthProvider>
      </UIProvider>
    )
  }

  return (
    <UIProvider>
      {recovery && session ? (
        <SetPassword onDone={() => setRecovery(false)} />
      ) : !session ? (
        <Login />
      ) : !profile?.role ? (
        <Pending email={session.user.email} />
      ) : (
        <AuthProvider value={{ user: session.user, profile, role: profile.role, setProfile }}>
          <Shell />
        </AuthProvider>
      )}
    </UIProvider>
  )
}

function AuthScreen({ title, children }) {
  return (
    <div className="auth">
      <div className="auth-card">
        <img src={logo} alt="Found47" className="auth-logo" width={420} height={115} />
        <h1>{title}</h1>
        {children}
      </div>
      <p className="auth-foot"><a href="/">← Back to the website</a></p>
    </div>
  )
}

function Login() {
  const [mode, setMode] = useState('signin') // signin | signup | reset
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const redirect = `${window.location.origin}/admin/`

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    try {
      const sb = await api.client()
      if (mode === 'signin') {
        const { error } = await sb.auth.signInWithPassword({ email: form.email.trim(), password: form.password })
        if (error) throw error
      } else if (mode === 'signup') {
        const { data, error } = await sb.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: { data: { full_name: form.name.trim() }, emailRedirectTo: redirect },
        })
        if (error) throw error
        setMsg({ kind: 'ok', text: data.session ? 'Account created.' : 'Check your email to confirm your address. After that, the owner approves your access.' })
      } else {
        const { error } = await sb.auth.resetPasswordForEmail(form.email.trim(), { redirectTo: redirect })
        if (error) throw error
        setMsg({ kind: 'ok', text: 'If that email has an account, a reset link is on its way.' })
      }
    } catch (err) {
      setMsg({ kind: 'error', text: err.message === 'Invalid login credentials' ? 'Wrong email or password.' : err.message })
    } finally {
      setBusy(false)
    }
  }

  const titles = { signin: 'Sign in to the dashboard', signup: 'Request access', reset: 'Reset your password' }
  return (
    <AuthScreen title={titles[mode]}>
      <form className="auth-form" onSubmit={submit}>
        {mode === 'signup' && (
          <label className="f"><span>Your name</span><input required autoComplete="name" value={form.name} onChange={set('name')} /></label>
        )}
        <label className="f"><span>Email</span><input type="email" required autoComplete="email" value={form.email} onChange={set('email')} /></label>
        {mode !== 'reset' && (
          <label className="f">
            <span>Password</span>
            <input type="password" required minLength={mode === 'signup' ? 8 : 1} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={form.password} onChange={set('password')} />
            {mode === 'signup' && <small>At least 8 characters.</small>}
          </label>
        )}
        {msg && <p className={`auth-msg is-${msg.kind}`} role="status">{msg.text}</p>}
        <button className="b b-primary b-block" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Request access' : 'Send reset link'}
        </button>
      </form>
      <div className="auth-links">
        {mode !== 'signin' && <button type="button" onClick={() => { setMode('signin'); setMsg(null) }}>Back to sign in</button>}
        {mode === 'signin' && <button type="button" onClick={() => { setMode('reset'); setMsg(null) }}>Forgot password?</button>}
        {mode === 'signin' && <button type="button" onClick={() => { setMode('signup'); setMsg(null) }}>New team member? Request access</button>}
      </div>
    </AuthScreen>
  )
}

function SetPassword({ onDone }) {
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState(null)
  async function submit(e) {
    e.preventDefault()
    const sb = await api.client()
    const { error } = await sb.auth.updateUser({ password: pw })
    if (error) setMsg(error.message)
    else onDone()
  }
  return (
    <AuthScreen title="Choose a new password">
      <form className="auth-form" onSubmit={submit}>
        <label className="f"><span>New password</span><input type="password" minLength={8} required autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
        {msg && <p className="auth-msg is-error">{msg}</p>}
        <button className="b b-primary b-block">Save password</button>
      </form>
    </AuthScreen>
  )
}

function Pending({ email }) {
  return (
    <AuthScreen title="Waiting for approval">
      <p className="auth-text"><Icon name="bell" /> You are signed in as <b>{email}</b>. The owner needs to approve your access before you can use the dashboard.</p>
      <div className="auth-links">
        <button type="button" onClick={() => window.location.reload()}>Check again</button>
        <button type="button" onClick={async () => (await api.client()).auth.signOut()}>Sign out</button>
      </div>
    </AuthScreen>
  )
}
