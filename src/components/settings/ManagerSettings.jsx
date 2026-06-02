import { useState } from 'react'
import { useApp } from '../../context/AppContext'
import Modal from '../shared/Modal'
import Confirm from '../shared/Confirm'

const TABS = ['Products', 'Stock', 'Team', 'Store Info']

export default function ManagerSettings() {
  const [tab, setTab] = useState('Products')
  const { currentStore } = useApp()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div style={{ display: 'flex', padding: '0 20px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '14px 20px', border: 'none', background: 'none', cursor: 'pointer',
            fontFamily: 'var(--font-display)', fontSize: '0.82rem', fontWeight: 700,
            letterSpacing: '0.08em', textTransform: 'uppercase',
            color: tab === t ? 'var(--accent-text)' : 'var(--text-muted)',
            borderBottom: `3px solid ${tab === t ? 'var(--accent)' : 'transparent'}`,
            transition: 'all 0.15s',
          }}>{t}</button>
        ))}
      </div>
      <div style={{ flex: 1, overflow: 'hidden' }}>
        {tab === 'Products' && <ProductsTab />}
        {tab === 'Stock' && <StockThresholdsTab />}
        {tab === 'Team' && <TeamTab />}
        {tab === 'Store Info' && <StoreInfoTab />}
      </div>
    </div>
  )
}

// ── PRODUCTS TAB ───────────────────────────────────────────
function ProductsTab() {
  const { products, categories, currentStoreId } = useApp()
  const storeProducts = products.filter(p => p.storeId === currentStoreId)
  const catMap = Object.fromEntries(categories.map(c => [c.id, c]))

  const grouped = storeProducts.reduce((acc, p) => {
    const catName = catMap[p.categoryId]?.name || 'Uncategorised'
    if (!acc[catName]) acc[catName] = []
    acc[catName].push(p)
    return acc
  }, {})

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '20px' }}>
      <div style={{ maxWidth: '680px', margin: '0 auto' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)', marginBottom: '4px' }}>Product Overview</div>
        <div style={{ height: '3px', background: 'linear-gradient(90deg, var(--accent), transparent)', borderRadius: '2px', marginBottom: '16px' }} />
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '16px' }}>
          To add, edit, or delete products, use the <strong>Inventory</strong> screen from the sidebar. This view gives you a quick overview of your store's catalogue.
        </p>
        {Object.entries(grouped).map(([cat, prods]) => (
          <div key={cat} style={{ marginBottom: '16px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
            <div style={{ padding: '8px 14px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>{cat}</span>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{prods.length} products</span>
            </div>
            {prods.map((p, i) => (
              <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 14px', background: i % 2 === 0 ? 'var(--bg-primary)' : 'var(--bg-card)', borderBottom: i < prods.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                <span style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                  {p.brandName}{p.flavour ? ` — ${p.flavour}` : ''}
                </span>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--accent-text)', fontSize: '0.88rem' }}>${p.price?.toFixed(2)}</span>
              </div>
            ))}
          </div>
        ))}
        {storeProducts.length === 0 && <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No products in this store yet.</div>}
      </div>
    </div>
  )
}

// ── STOCK THRESHOLDS TAB ───────────────────────────────────
function StockThresholdsTab() {
  const { products, categories, getStock, updateProduct, currentStoreId } = useApp()
  const [editing, setEditing] = useState({}) // { productId: { minStock, targetStock } }
  const [saved, setSaved] = useState({})

  const storeProducts = products.filter(p => {
    if (p.storeId !== currentStoreId) return false
    const cat = categories.find(c => c.id === p.categoryId)
    return !cat?.isBundle
  })

  const getVal = (p, field) => editing[p.id]?.[field] ?? p[field]
  const setVal = (p, field, val) => setEditing(prev => ({ ...prev, [p.id]: { ...prev[p.id], [field]: val } }))

  const saveProduct = (p) => {
    const vals = editing[p.id]
    if (!vals) return
    updateProduct(p.id, { minStock: parseInt(vals.minStock) || 0, targetStock: parseInt(vals.targetStock) || 0 })
    setEditing(prev => { const n = { ...prev }; delete n[p.id]; return n })
    setSaved(prev => ({ ...prev, [p.id]: true }))
    setTimeout(() => setSaved(prev => { const n = { ...prev }; delete n[p.id]; return n }), 1500)
  }

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '20px' }}>
      <div style={{ maxWidth: '680px', margin: '0 auto' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)', marginBottom: '4px' }}>Reorder Thresholds</div>
        <div style={{ height: '3px', background: 'linear-gradient(90deg, var(--accent), transparent)', borderRadius: '2px', marginBottom: '16px' }} />
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '16px' }}>
          Set minimum and target stock levels. Items below minimum trigger a 🔴 urgent flag. Items between minimum and target trigger a 🟡 top-up flag.
        </p>

        {storeProducts.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>No products to configure.</div>
        ) : (
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 80px 80px 80px 80px', padding: '8px 14px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
              {['Product', 'Stock', 'Min 🔴', 'Target 🟡', ''].map((h, i) => (
                <div key={i} style={{ fontFamily: 'var(--font-display)', fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', textAlign: i > 0 ? 'center' : 'left' }}>{h}</div>
              ))}
            </div>
            {storeProducts.map((p, i) => {
              const stock = getStock(currentStoreId, p.id)
              const isDirty = !!editing[p.id]
              const isSaved = saved[p.id]
              return (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '2fr 80px 80px 80px 80px', padding: '9px 14px', alignItems: 'center', background: i % 2 === 0 ? 'var(--bg-primary)' : 'var(--bg-card)', borderBottom: i < storeProducts.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                    {p.brandName}{p.flavour ? ` — ${p.flavour}` : ''}
                  </div>
                  <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, color: stock <= p.minStock ? 'var(--danger)' : 'var(--text-primary)' }}>{stock}</div>
                  <div style={{ textAlign: 'center' }}>
                    <input type="number" min="0" value={getVal(p, 'minStock')} onChange={e => setVal(p, 'minStock', e.target.value)}
                      style={{ width: '54px', padding: '4px 6px', textAlign: 'center', borderRadius: 'var(--radius-sm)', border: `1px solid ${isDirty ? 'var(--accent)' : 'var(--border)'}`, background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.85rem', fontFamily: 'var(--font-display)', fontWeight: 700 }} />
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <input type="number" min="0" value={getVal(p, 'targetStock')} onChange={e => setVal(p, 'targetStock', e.target.value)}
                      style={{ width: '54px', padding: '4px 6px', textAlign: 'center', borderRadius: 'var(--radius-sm)', border: `1px solid ${isDirty ? 'var(--accent)' : 'var(--border)'}`, background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.85rem', fontFamily: 'var(--font-display)', fontWeight: 700 }} />
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    {isSaved ? (
                      <span style={{ color: 'var(--success)', fontSize: '0.88rem' }}>✓</span>
                    ) : isDirty ? (
                      <button onClick={() => saveProduct(p)} style={{ padding: '4px 8px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--accent)', background: 'var(--accent)', color: 'var(--text-inverse)', fontFamily: 'var(--font-display)', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer' }}>Save</button>
                    ) : null}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

// ── TEAM TAB ───────────────────────────────────────────────
function TeamTab() {
  const { users, addUser, updateUser, removeUser, currentStoreId } = useApp()
  const [showForm, setShowForm] = useState(false)
  const [editUser, setEditUser] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [form, setForm] = useState({ name: '', pin: '', pinConfirm: '' })
  const [errors, setErrors] = useState({})

  const storeEmployees = users.filter(u => u.role === 'employee' && u.storeId === currentStoreId)

  const openAdd = () => { setEditUser(null); setForm({ name: '', pin: '', pinConfirm: '' }); setErrors({}); setShowForm(true) }
  const openEdit = (u) => { setEditUser(u); setForm({ name: u.name, pin: '', pinConfirm: '' }); setErrors({}); setShowForm(true) }
  const setField = (f, v) => { setForm(p => ({ ...p, [f]: v })); setErrors(e => ({ ...e, [f]: undefined })) }

  const handleSave = () => {
    const errs = {}
    if (!form.name.trim()) errs.name = 'Name is required'
    if (!editUser || form.pin) {
      if (form.pin.length < 4) errs.pin = 'PIN must be at least 4 digits'
      if (!/^\d+$/.test(form.pin)) errs.pin = 'Numbers only'
      if (form.pin !== form.pinConfirm) errs.pinConfirm = 'PINs do not match'
      if (users.find(u => u.pin === form.pin && u.id !== editUser?.id)) errs.pin = 'PIN already in use'
    }
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    if (editUser) updateUser(editUser.id, { name: form.name.trim(), ...(form.pin ? { pin: form.pin } : {}) })
    else addUser({ id: crypto.randomUUID(), name: form.name.trim(), role: 'employee', pin: form.pin, storeId: currentStoreId })
    setShowForm(false)
  }

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '20px' }}>
      <div style={{ maxWidth: '560px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)' }}>Staff</div>
            <div style={{ height: '3px', background: 'linear-gradient(90deg, var(--accent), transparent)', borderRadius: '2px', marginTop: '4px' }} />
          </div>
          <button className="btn btn-primary btn-sm" onClick={openAdd}>+ Add Employee</button>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '16px', lineHeight: 1.5 }}>Employee accounts are optional. They allow staff to be named on transactions.</p>

        {storeEmployees.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            No employees added yet.
          </div>
        ) : storeEmployees.map(u => (
          <div key={u.id} style={{ padding: '12px 16px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{u.name}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Employee · PIN: {'•'.repeat(u.pin?.length || 4)}</div>
            </div>
            <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(u)}>✏️</button>
            <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setDeleteTarget(u)}
              onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
              onMouseLeave={e => e.currentTarget.style.color = 'inherit'}
            >🗑️</button>
          </div>
        ))}
      </div>

      {showForm && (
        <Modal title={editUser ? 'Edit Employee' : 'Add Employee'} onClose={() => setShowForm(false)} maxWidth="400px">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label className="input-label">Name *</label>
              <input className="input" placeholder="e.g. Jake" value={form.name} onChange={e => setField('name', e.target.value)} autoFocus />
              {errors.name && <p style={{ color: 'var(--danger)', fontSize: '0.78rem', marginTop: '4px' }}>{errors.name}</p>}
            </div>
            <div>
              <label className="input-label">{editUser ? 'New PIN (leave blank to keep)' : 'PIN *'}</label>
              <input className="input" type="password" inputMode="numeric" placeholder="4–8 digits" value={form.pin} onChange={e => setField('pin', e.target.value.replace(/\D/g, '').slice(0, 8))} />
              {errors.pin && <p style={{ color: 'var(--danger)', fontSize: '0.78rem', marginTop: '4px' }}>{errors.pin}</p>}
            </div>
            {form.pin && (
              <div>
                <label className="input-label">Confirm PIN</label>
                <input className="input" type="password" inputMode="numeric" placeholder="Re-enter PIN" value={form.pinConfirm} onChange={e => setField('pinConfirm', e.target.value.replace(/\D/g, '').slice(0, 8))} />
                {errors.pinConfirm && <p style={{ color: 'var(--danger)', fontSize: '0.78rem', marginTop: '4px' }}>{errors.pinConfirm}</p>}
              </div>
            )}
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '8px', borderTop: '1px solid var(--border)' }}>
              <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>{editUser ? 'Save' : 'Add Employee'}</button>
            </div>
          </div>
        </Modal>
      )}
      {deleteTarget && (
        <Confirm title="Remove Employee" danger confirmLabel="Remove" message={`Remove "${deleteTarget.name}"? They will no longer be able to log in.`} onConfirm={() => { removeUser(deleteTarget.id); setDeleteTarget(null) }} onCancel={() => setDeleteTarget(null)} />
      )}
    </div>
  )
}

// ── STORE INFO TAB ─────────────────────────────────────────
function StoreInfoTab() {
  const { currentStore, settings, updateSettings } = useApp()
  if (!currentStore) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>No store assigned to this device.</div>

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '20px' }}>
      <div style={{ maxWidth: '480px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)', marginBottom: '4px' }}>This Store</div>
        <div style={{ height: '3px', background: 'linear-gradient(90deg, var(--accent), transparent)', borderRadius: '2px' }} />
        <div style={{ padding: '20px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <InfoRow label="Store Name" value={currentStore.name} />
          {currentStore.address && <InfoRow label="Address" value={currentStore.address} />}
          <InfoRow label="State" value={currentStore.state} />
          <InfoRow label="Sales Tax Rate" value={`${currentStore.taxRate}%`} />
        </div>

        {/* Order schedule */}
        <div style={{ padding: '16px 18px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.82rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-primary)', marginBottom: '4px' }}>Auto-Generate Order List</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '10px' }}>
            Automatically generate the weekly order list for the orderer on this day each week.
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <select className="select" style={{ maxWidth: '180px' }} value={settings?.orderScheduleDay ?? 1} onChange={e => updateSettings({ orderScheduleDay: parseInt(e.target.value) })}>
              {['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((d, i) => (
                <option key={i} value={i}>{d}</option>
              ))}
            </select>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>each week</span>
          </div>
        </div>

        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          To edit store details or tax rate, ask your admin to update them in Admin Settings → Stores.
        </p>
      </div>
    </div>
  )
}

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{label}</span>
      <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-primary)' }}>{value}</span>
    </div>
  )
}