import { useState, useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import Modal from '../shared/Modal'

export default function CustomerModal({ selected, onSelect, onClose }) {
  const { customers, addCustomer } = useApp()
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', phone: '' })
  const [errors, setErrors] = useState({})

  const filtered = useMemo(() => {
    const term = search.toLowerCase()
    return customers.filter(c =>
      !term || c.name.toLowerCase().includes(term) || (c.email || '').toLowerCase().includes(term) || (c.phone || '').includes(term)
    )
  }, [customers, search])

  const handleCreate = () => {
    const errs = {}
    if (!form.name.trim()) errs.name = 'Name is required'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    const customer = { id: crypto.randomUUID(), ...form, name: form.name.trim(), createdAt: new Date().toISOString() }
    addCustomer(customer)
    onSelect(customer)
  }

  if (showCreate) {
    return (
      <Modal title="New Customer" onClose={() => setShowCreate(false)} maxWidth="420px">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label className="input-label">Name *</label>
            <input className="input" placeholder="Customer name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} autoFocus />
            {errors.name && <p style={{ color: 'var(--danger)', fontSize: '0.78rem', marginTop: '4px' }}>{errors.name}</p>}
          </div>
          <div>
            <label className="input-label">Email <span style={{ color: 'var(--text-muted)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span></label>
            <input className="input" placeholder="email@example.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} type="email" />
          </div>
          <div>
            <label className="input-label">Phone <span style={{ color: 'var(--text-muted)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span></label>
            <input className="input" placeholder="(555) 000-0000" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} type="tel" />
          </div>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Back</button>
            <button className="btn btn-primary" onClick={handleCreate}>Create & Select</button>
          </div>
        </div>
      </Modal>
    )
  }

  return (
    <Modal title="Select Customer" onClose={onClose} maxWidth="440px">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {selected && (
          <div style={{ padding: '10px 14px', background: 'var(--accent-glow)', border: '1px solid var(--accent)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: '0.88rem', fontWeight: 500, color: 'var(--accent-text)' }}>✓ {selected.name}</div>
              {selected.email && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{selected.email}</div>}
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => onSelect(null)}>Remove</button>
          </div>
        )}

        <div style={{ position: 'relative' }}>
          <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}>🔍</span>
          <input className="input" style={{ paddingLeft: '36px' }} placeholder="Search by name, email, or phone..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        <div style={{ maxHeight: '280px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {filtered.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              {customers.length === 0 ? 'No customers yet.' : 'No customers match your search.'}
            </div>
          ) : filtered.map(c => (
            <button key={c.id} onClick={() => onSelect(c)} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '10px 14px', borderRadius: 'var(--radius-md)',
              border: `1px solid ${selected?.id === c.id ? 'var(--accent)' : 'var(--border)'}`,
              background: selected?.id === c.id ? 'var(--accent-glow)' : 'var(--bg-card)',
              cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s',
            }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = selected?.id === c.id ? 'var(--accent)' : 'var(--border)' }}
            >
              <div>
                <div style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-primary)' }}>{c.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {[c.email, c.phone].filter(Boolean).join(' · ') || 'No contact info'}
                </div>
              </div>
              {selected?.id === c.id && <span style={{ color: 'var(--accent-text)', fontSize: '1rem' }}>✓</span>}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '10px', borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
          <button className="btn btn-secondary" onClick={() => setShowCreate(true)} style={{ flex: 1 }}>+ New Customer</button>
          <button className="btn btn-ghost" onClick={onClose} style={{ flex: 1 }}>Skip</button>
        </div>
      </div>
    </Modal>
  )
}