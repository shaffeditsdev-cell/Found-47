import { useState } from 'react'
import { DEFAULT_CONTENT } from '../../content/defaults.js'
import { digits, newId } from '../../content/utils.js'
import { FONT_OPTIONS } from '../../site/applyBrand.js'
import * as api from '../api.js'
import { MediaField } from '../media.jsx'
import { useRoute } from '../router.js'
import { useAuth, useDraft } from '../store.jsx'
import { Card, Field, Icon, ListEditor, Select, Text, Toggle, useToast } from '../ui.jsx'

const TABS = [['contact', 'Contact & social'], ['chat', 'Chat box'], ['branding', 'Branding'], ['seo', 'Page title & SEO'], ['account', 'My account']]
const COLOR_LABELS = { ink: 'Dark sections', navy: 'Main brand colour', sage: 'Sage accent', cream: 'Light background', rose: 'Rose accent' }

export default function Settings() {
  const { parts } = useRoute()
  const { guest } = useAuth()
  const tabs = guest ? TABS.filter(([id]) => id !== 'account') : TABS
  const tab = tabs.some(([id]) => id === parts[1]) ? parts[1] : 'contact'
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p>Contact details, branding and search settings. Website settings are part of the draft: publish to make them live.</p>
        </div>
      </div>
      <div className="tabs" role="tablist">
        {tabs.map(([id, label]) => <a key={id} role="tab" href={`#/settings/${id}`} aria-selected={tab === id} className={tab === id ? 'is-on' : ''}>{label}</a>)}
      </div>
      {tab === 'contact' && <ContactSettings />}
      {tab === 'chat' && <ChatSettings />}
      {tab === 'branding' && <Branding />}
      {tab === 'seo' && <Seo />}
      {tab === 'account' && <Account />}
    </>
  )
}

function ContactSettings() {
  const { content, update } = useDraft()
  const c = content.contact
  const set = (k) => (v) => update(['contact', k], v)
  const waOk = !c.whatsapp || digits(c.whatsapp).length >= 10
  return (
    <>
      <Card title="Phone & WhatsApp">
        <div className="grid2">
          <Text label="Phone number (as shown)" value={c.phone} onChange={set('phone')} placeholder="+91 96777 96832" />
          <Text label="WhatsApp number" hint={waOk ? 'With country code, digits only, e.g. 919677796832. Leave empty to hide WhatsApp buttons.' : 'Add the country code, e.g. 91 for India.'}
            value={c.whatsapp} onChange={(v) => set('whatsapp')(digits(v))} inputMode="numeric" aria-invalid={!waOk} />
          {c.whatsapp && <p className="inline-note"><a href={`https://wa.me/${digits(c.whatsapp)}`} target="_blank" rel="noopener"><Icon name="chat" size={15} /> Test this WhatsApp link</a></p>}
        </div>
      </Card>
      <Card title="Email & address">
        <div className="grid2">
          <Text label="Email" type="email" value={c.email} onChange={set('email')} />
          <Text label="Address" multiline rows={2} value={c.address} onChange={set('address')} />
          <Text label="Google Maps link" type="url" value={c.mapUrl} onChange={set('mapUrl')} placeholder="https://maps.app.goo.gl/…" />
        </div>
      </Card>
      <Card title="Social media">
        <div className="grid2">
          <Text label="Instagram handle" value={c.instagram} onChange={(v) => set('instagram')(v.replace(/^@|https?:\/\/(www\.)?instagram\.com\//g, '').replace(/\/$/, ''))} placeholder="found47.in" />
          <Text label="Facebook page link" type="url" value={c.facebook} onChange={set('facebook')} />
          <Text label="YouTube link" type="url" value={c.youtube} onChange={set('youtube')} />
        </div>
      </Card>
    </>
  )
}

function ChatSettings() {
  const { content, update } = useDraft()
  const c = content.chat
  return (
    <>
      <Card title="Chat box">
        <p className="card-note">Answers visitors instantly using your rates, rules, inclusions and contact details. Anything it does not know is sent to your WhatsApp.</p>
        <Toggle label="Show the chat box on the website" checked={c.enabled} onChange={(v) => update(['chat', 'enabled'], v)} />
        {c.enabled && <Text label="First message" value={c.greeting} onChange={(v) => update(['chat', 'greeting'], v)} />}
      </Card>
      {c.enabled && (
        <Card title="Your own answers">
          <p className="card-note">Used first, whenever a visitor’s question contains one of the words.</p>
          <ListEditor items={c.answers} onChange={(v) => update(['chat', 'answers'], v)}
            newItem={() => ({ id: newId(), words: '', answer: '' })} addLabel="Add an answer" itemLabel={(a) => a.words}
            render={(a, set) => (
              <div className="grid2">
                <Text label="Words to look for" hint="Separate with commas, e.g. pets, dog, cat" value={a.words} onChange={(v) => set({ words: v })} />
                <Text label="Answer" multiline rows={2} value={a.answer} onChange={(v) => set({ answer: v })} />
              </div>
            )} />
        </Card>
      )}
    </>
  )
}

function Branding() {
  const { content, update } = useDraft()
  const b = content.brand
  const intro = content.intro
  return (
    <>
      <Card title="Name & logo">
        <div className="grid2">
          <Text label="Business name" value={b.name} onChange={(v) => update(['brand', 'name'], v)} />
          <Text label="Tagline" value={b.tagline} onChange={(v) => update(['brand', 'tagline'], v)} />
          <MediaField label="Logo (light, for dark backgrounds)" hint="Used in the menu bar. A PNG with a transparent background works best." value={b.logo} allowRemove={false} onChange={(v) => update(['brand', 'logo'], v)} />
          <MediaField label="Footer logo (with tagline)" value={b.logoFull} onChange={(v) => update(['brand', 'logoFull'], v)} />
        </div>
      </Card>
      <Card title="Colours" actions={<button type="button" className="b b-ghost" onClick={() => update(['brand', 'colors'], DEFAULT_CONTENT.brand.colors)}>Reset to Found47 colours</button>}>
        <div className="colors">
          {Object.entries(COLOR_LABELS).map(([key, label]) => (
            <label key={key} className="color">
              <input type="color" value={b.colors[key]} onChange={(e) => update(['brand', 'colors', key], e.target.value)} />
              <span><b>{label}</b><small>{b.colors[key]}</small></span>
            </label>
          ))}
        </div>
      </Card>
      <Card title="Fonts">
        <div className="grid2">
          <Select label="Headings" value={b.fonts.heading} options={FONT_OPTIONS.heading} onChange={(v) => update(['brand', 'fonts', 'heading'], v)} />
          <Select label="Italic accent words" value={b.fonts.accent} options={FONT_OPTIONS.accent} onChange={(v) => update(['brand', 'fonts', 'accent'], v)} />
          <Select label="Body text" value={b.fonts.body} options={FONT_OPTIONS.body} onChange={(v) => update(['brand', 'fonts', 'body'], v)} />
          <Field label="Sample">
            <p className="font-sample" style={{ fontFamily: `'${b.fonts.heading}'` }}>A space made for <em style={{ fontFamily: `'${b.fonts.accent}'` }}>ideas</em></p>
          </Field>
        </div>
      </Card>
      <Card title="Opening animation">
        <Toggle label="Play an opening animation" hint="Visitors who prefer reduced motion never see it." checked={intro.enabled} onChange={(v) => update(['intro', 'enabled'], v)} />
        {intro.enabled && (
          <>
            <Select label="Style" value={intro.style} options={[['signature', 'Light sweep (about 4 seconds)'], ['doors', 'Light sweep with opening doors (about 5 seconds)'], ['classic', 'Letter by letter (about 2 seconds)'], ['logo', 'Quick logo reveal (about 2 seconds)']]} onChange={(v) => update(['intro', 'style'], v)} />
            {intro.style === 'signature' && <Text label="Words under the logo" value={intro.tagline} onChange={(v) => update(['intro', 'tagline'], v)} />}
            <Toggle label="Only once per visit" hint="Skip it when the visitor returns to the page in the same session." checked={intro.oncePerSession} onChange={(v) => update(['intro', 'oncePerSession'], v)} />
            {intro.style !== 'logo' && <Toggle label="Show a Skip button" checked={intro.showSkip} onChange={(v) => update(['intro', 'showSkip'], v)} />}
          </>
        )}
      </Card>
    </>
  )
}

function Seo() {
  const { content, update } = useDraft()
  const s = content.seo
  return (
    <Card title="How the site appears in Google and when shared">
      <div className="grid2">
        <Text label="Page title" hint={`${s.title.length} characters (aim for under 60)`} wide value={s.title} onChange={(v) => update(['seo', 'title'], v)} />
        <Text label="Description" hint={`${s.description.length} characters (aim for 120 to 160)`} wide multiline rows={3} value={s.description} onChange={(v) => update(['seo', 'description'], v)} />
        <MediaField label="Share image" hint="Shown when the link is shared on WhatsApp, Facebook and others." value={s.image} onChange={(v) => update(['seo', 'image'], v)} aspect={1.91} />
      </div>
      <div className="serp">
        <small>Preview</small>
        <b>{s.title}</b>
        <span>{window.location.host}</span>
        <p>{s.description}</p>
      </div>
    </Card>
  )
}

function Account() {
  const { user, profile, setProfile } = useAuth()
  const toast = useToast()
  const [name, setName] = useState(profile.full_name ?? '')
  const [pw, setPw] = useState('')
  async function saveName(e) {
    e.preventDefault()
    try {
      await api.updateMyName(name)
      setProfile({ ...profile, full_name: name })
      toast('Name updated')
    } catch (err) { toast(err.message, 'error') }
  }
  async function savePw(e) {
    e.preventDefault()
    const { error } = await (await api.client()).auth.updateUser({ password: pw })
    if (error) toast(error.message, 'error')
    else { setPw(''); toast('Password changed') }
  }
  return (
    <div className="grid2 cards2">
      <Card title="Profile">
        <form onSubmit={saveName} className="stack">
          <Text label="Email" value={user.email} onChange={() => {}} disabled />
          <Text label="Your name" value={name} onChange={setName} />
          <p className="muted small">Role: <b>{profile.role}</b></p>
          <button className="b b-primary">Save name</button>
        </form>
      </Card>
      <Card title="Change password">
        <form onSubmit={savePw} className="stack">
          <Text label="New password" type="password" minLength={8} required autoComplete="new-password" value={pw} onChange={setPw} hint="At least 8 characters." />
          <button className="b b-primary">Change password</button>
        </form>
      </Card>
    </div>
  )
}
