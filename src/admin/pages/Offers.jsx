import { useEffect, useState } from 'react'
import { newId } from '../../content/utils.js'
import { inr } from '../../pricing.js'
import { MediaField, MediaThumb } from '../media.jsx'
import { navigate, useRoute } from '../router.js'
import { useDraft } from '../store.jsx'
import { Badge, Card, Drawer, Empty, Icon, NumberField, Tags, Text, Toggle, fmtDate, useConfirm, useToast } from '../ui.jsx'
import { SectionText } from './Website.jsx'

const today = () => new Date().toISOString().slice(0, 10)

export function offerStatus(o, now = today()) {
  if (!o.published) return ['muted', 'Unpublished']
  if (o.validFrom && o.validFrom > now) return ['info', `Starts ${fmtDate(o.validFrom)}`]
  if (o.validTo && o.validTo < now) return ['warn', 'Expired']
  return ['ok', 'Live']
}

export default function Offers() {
  const { content, update } = useDraft()
  const { parts } = useRoute()
  const [filter, setFilter] = useState('all')
  const items = content.offers.items
  const editing = parts[1] ? items.find((o) => o.id === parts[1]) : null

  function add() {
    const o = { id: newId(), title: 'New offer', badge: '', description: '', inclusions: [], price: null, originalPrice: null, validFrom: '', validTo: '', image: '', published: false }
    update(['offers', 'items'], (list) => [o, ...list])
    navigate(`/offers/${o.id}`)
  }

  const shown = items.filter((o) => filter === 'all' || offerStatus(o)[1].toLowerCase().startsWith(filter))

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Offers & packages</h1>
          <p>Special packages and seasonal deals. They show on the website only while published and within their dates.</p>
        </div>
        <button type="button" className="b b-primary" onClick={add}><Icon name="plus" size={16} /> New offer</button>
      </div>
      <div className="filters">
        {[['all', 'All'], ['live', 'Live'], ['starts', 'Scheduled'], ['expired', 'Expired'], ['unpublished', 'Unpublished']].map(([id, label]) => (
          <button type="button" key={id} className={`chip ${filter === id ? 'is-on' : ''}`} onClick={() => setFilter(id)}>{label}</button>
        ))}
      </div>
      {shown.length === 0 ? (
        <Empty icon="offers" title={items.length ? 'Nothing in this filter' : 'No offers yet'} action={!items.length && <button type="button" className="b b-primary" onClick={add}>Create an offer</button>}>
          The Offers section on the website stays hidden while there are no live offers.
        </Empty>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Offer</th><th>Price</th><th>Valid</th><th>Status</th><th aria-label="Actions" /></tr></thead>
            <tbody>
              {shown.map((o) => {
                const [tone, label] = offerStatus(o)
                return (
                  <tr key={o.id} onClick={() => navigate(`/offers/${o.id}`)} className="is-click">
                    <td><div className="cell-media"><MediaThumb url={o.image} /><b>{o.title}</b></div></td>
                    <td>{o.price ? inr(o.price) : '—'}</td>
                    <td>{o.validFrom || o.validTo ? `${o.validFrom ? fmtDate(o.validFrom) : 'Now'} – ${o.validTo ? fmtDate(o.validTo) : 'No end'}` : 'Always'}</td>
                    <td><Badge tone={tone}>{label}</Badge></td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <Toggle label={<span className="sr-only">Published</span>} checked={o.published}
                        onChange={(v) => update(['offers', 'items'], (list) => list.map((x) => (x.id === o.id ? { ...x, published: v } : x)))} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <Card title="Section text on the website"><SectionText path="offers" note={false} /></Card>
      <OfferDrawer offer={editing} />
    </>
  )
}

function OfferDrawer({ offer }) {
  const { update } = useDraft()
  const confirm = useConfirm()
  const toast = useToast()
  const [last, setLast] = useState(offer)
  useEffect(() => { if (offer) setLast(offer) }, [offer])
  const o = offer ?? last
  const set = (patch) => update(['offers', 'items'], (list) => list.map((x) => (x.id === o.id ? { ...x, ...patch } : x)))
  const close = () => navigate('/offers')

  async function remove() {
    if (!(await confirm({ title: `Delete “${o.title}”?`, body: 'The offer is removed from the draft. The live website changes when you publish.', confirmLabel: 'Delete', danger: true }))) return
    update(['offers', 'items'], (list) => list.filter((x) => x.id !== o.id))
    toast('Offer deleted from the draft')
    close()
  }

  return (
    <Drawer open={Boolean(offer)} onClose={close} title="Edit offer"
      footer={o && <>
        <button type="button" className="b b-soft is-danger" onClick={remove}><Icon name="trash" size={15} /> Delete</button>
        <button type="button" className="b b-primary" onClick={close}>Done</button>
      </>}>
      {o && (
        <div className="stack">
          <Toggle label="Published" hint="Unpublished offers never show on the website." checked={o.published} onChange={(v) => set({ published: v })} />
          <Text label="Title" value={o.title} onChange={(v) => set({ title: v })} />
          <Text label="Badge (optional)" value={o.badge} onChange={(v) => set({ badge: v })} placeholder="e.g. Wedding season" />
          <Text label="Description" multiline rows={4} value={o.description} onChange={(v) => set({ description: v })} />
          <Tags label="What's included" value={o.inclusions} onChange={(v) => set({ inclusions: v })} />
          <div className="grid2 tight">
            <NumberField label="Offer price (₹)" min={0} value={o.price} onChange={(v) => set({ price: v })} />
            <NumberField label="Regular price (₹, shown crossed out)" min={0} value={o.originalPrice} onChange={(v) => set({ originalPrice: v })} />
            <Text label="Valid from" type="date" value={o.validFrom} onChange={(v) => set({ validFrom: v })} />
            <Text label="Valid until" type="date" value={o.validTo} onChange={(v) => set({ validTo: v })} min={o.validFrom || undefined} />
          </div>
          <MediaField label="Image (optional)" value={o.image} onChange={(v) => set({ image: v })} aspect={16 / 10} />
        </div>
      )}
    </Drawer>
  )
}
