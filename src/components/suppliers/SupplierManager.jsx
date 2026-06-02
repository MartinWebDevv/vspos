import { useState, useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import Modal from '../shared/Modal'
import Confirm from '../shared/Confirm'

export default function SupplierManager() {
  const { suppliers, addSupplier, updateSupplier, removeSupplier, products, updateProduct, currentStoreId } = useApp()

  const [showForm, setShowForm] = useState(false)
  const [editSupplier, setEditSupplier] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [selectedSupplier, setSelectedSupplier] = useState(null)
  const [search, setSearch] = useState('')

  const [form, setForm] = useState({ name: '', contact: '', email: '', phone: '', notes: '' })
  const [errors, setErrors] = useState({})

  const filtered = useMemo(() => {
    const term = search.toLowerCase()
    return suppliers.filter(s => !term || s.name.toLowerCase().includes(term) || (s.contact || '').toLowerCase().includes(term))
  }, [suppliers, search])

  const getProductCount = (supplierId) => products.filter(p => p.supplierId === supplierId && p.storeId === currentStoreId).length
  const getSupplierProducts = (supplierId) => products.filter(p => p.supplierId === supplierId && p.storeId === currentStoreId)

  const openAdd = () => {
    setEditSupplier(null)
    setForm({ name: '', contact: '', email: '', phone: '', notes: '' })
    setErrors({})
    setShowForm(true)
  }

  const openEdit = (s) => {
    setEditSupplier(s)
    setForm({ name: s.name, contact: s.contact || '', email: s.email || '', phone: s.phone || '', notes: s.notes || '' })
    setErrors({})
    setShowForm(true)
  }

  const handleSave = () => {
    const errs = {}
    if (!form.name.trim()) errs.name = 'Supplier name is required'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return

    if (editSupplier) {
      updateSupplier(editSupplier.id, { ...form, name: form.name.trim() })
    } else {
      addSupplier({ id: crypto.randomUUID(), ...form, name: form.name.trim() })
    }
    setShowForm(false)
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    // Unassign products from this supplier
    const supplierProducts = products.filter(p => p.supplierId === deleteTarget.id)
    supplierProducts.forEach(p => updateProduct(p.id, { supplierId: '' }))
    removeSupplier(deleteTarget.id)
    if (selectedSupplier?.id === deleteTarget.id) setSelectedSupplier(null)
    setDeleteTarget(null)
  }

  const setField = (field, val) => {
    setForm(f => ({ ...f, [field]: val }))
    setErrors(e => ({ ...e, [field]: undefined }))
  }

  const supplierForDetail = selectedSupplier ? suppliers.find(s => s.id === selectedSupplier.id) : null
  const supplierProducts = supplierForDetail ? getSupplierProducts(supplierForDetail.id) : []

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>

      {/* ── Left: Supplier list ───────────────────────── */}
      <div style={{ width: '320px', minWidth: '320px', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--bg-secondary)' }}>

        <div style={{ padding: '12px', borderBottom: '1px solid var(--border)', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button className="btn btn-primary btn-sm" onClick={openAdd} style={{ width: '100%' }}>+ Add Supplier</button>
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}>🔍</span>
            <input className="input" style={{ paddingLeft: '36px' }} placeholder="Search suppliers..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {filtered.length === 0 ? (
            <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              {suppliers.length === 0 ? 'No suppliers yet. Add your first one above.' : 'No suppliers match your search.'}
            </div>
          ) : filtered.map(s => {
            const count = getProductCount(s.id)
            const isSelected = selectedSupplier?.id === s.id
            return (
              <div key={s.id} onClick={() => setSelectedSupplier(s)} style={{
                padding: '12px 14px', cursor: 'pointer',
                background: isSelected ? 'var(--accent-glow)' : 'transparent',
                borderLeft: `3px solid ${isSelected ? 'var(--accent)' : 'transparent'}`,
                borderBottom: '1px solid var(--border-subtle)',
                transition: 'all 0.15s',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}
                onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'var(--bg-hover)' }}
                onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent' }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem', color: isSelected ? 'var(--accent-text)' : 'var(--text-primary)' }}>{s.name}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {count} product{count !== 1 ? 's' : ''} assigned
                    {s.contact && ` · ${s.contact}`}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                  <button onClick={e => { e.stopPropagation(); openEdit(s) }} className="btn btn-ghost btn-sm btn-icon" style={{ fontSize: '0.82rem' }}>✏️</button>
                  <button onClick={e => { e.stopPropagation(); setDeleteTarget(s) }} className="btn btn-ghost btn-sm btn-icon" style={{ fontSize: '0.82rem' }}
                    onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                    onMouseLeave={e => e.currentTarget.style.color = 'inherit'}
                  >🗑️</button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── Right: Supplier detail ────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {!supplierForDetail ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', flexDirection: 'column', gap: '12px' }}>
            <div style={{ fontSize: '2.5rem' }}>🏭</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.9rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Select a supplier</div>
          </div>
        ) : (
          <div style={{ height: '100%', overflowY: 'auto', padding: '20px' }}>
            <div style={{ maxWidth: '600px', display: 'flex', flexDirection: 'column', gap: '16px' }}>

              {/* Supplier info */}
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)', margin: '0 0 4px' }}>{supplierForDetail.name}</h2>
                  {supplierForDetail.contact && <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>👤 {supplierForDetail.contact}</div>}
                  {supplierForDetail.email && <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>✉️ {supplierForDetail.email}</div>}
                  {supplierForDetail.phone && <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>📞 {supplierForDetail.phone}</div>}
                  {supplierForDetail.notes && <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '8px', fontStyle: 'italic' }}>📝 {supplierForDetail.notes}</div>}
                </div>
                <button className="btn btn-secondary btn-sm" onClick={() => openEdit(supplierForDetail)}>Edit</button>
              </div>

              <div style={{ height: '3px', background: 'linear-gradient(90deg, var(--accent), transparent)', borderRadius: '2px' }} />

              {/* Assigned products */}
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '10px' }}>
                  Assigned Products ({supplierProducts.length})
                </div>
                {supplierProducts.length === 0 ? (
                  <div style={{ padding: '20px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    No products assigned to this supplier yet. Assign products in the Inventory screen.
                  </div>
                ) : (
                  <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
                    {supplierProducts.map((p, i) => (
                      <div key={p.id} style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '10px 14px',
                        background: i % 2 === 0 ? 'var(--bg-primary)' : 'var(--bg-card)',
                        borderBottom: i < supplierProducts.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                      }}>
                        <div>
                          <div style={{ fontSize: '0.88rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                            {p.brandName}{p.flavour ? ` — ${p.flavour}` : ''}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--accent-text)', fontSize: '0.88rem' }}>${p.price?.toFixed(2)}</span>
                          <button onClick={() => updateProduct(p.id, { supplierId: '' })} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.72rem', fontFamily: 'var(--font-display)', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}
                            onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                          >Remove</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit modal */}
      {showForm && (
        <Modal title={editSupplier ? 'Edit Supplier' : 'Add Supplier'} onClose={() => setShowForm(false)} maxWidth="480px">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label className="input-label">Supplier Name *</label>
              <input className="input" placeholder="e.g. VapeDist Co." value={form.name} onChange={e => setField('name', e.target.value)} autoFocus />
              {errors.name && <p style={{ color: 'var(--danger)', fontSize: '0.78rem', marginTop: '4px' }}>{errors.name}</p>}
            </div>
            <div>
              <label className="input-label">Contact Name <span style={{ color: 'var(--text-muted)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span></label>
              <input className="input" placeholder="e.g. John Smith" value={form.contact} onChange={e => setField('contact', e.target.value)} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label className="input-label">Email</label>
                <input className="input" placeholder="orders@supplier.com" value={form.email} onChange={e => setField('email', e.target.value)} type="email" />
              </div>
              <div>
                <label className="input-label">Phone</label>
                <input className="input" placeholder="(555) 000-0000" value={form.phone} onChange={e => setField('phone', e.target.value)} type="tel" />
              </div>
            </div>
            <div>
              <label className="input-label">Notes <span style={{ color: 'var(--text-muted)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span></label>
              <input className="input" placeholder="e.g. Min order $200, ships Mon-Fri" value={form.notes} onChange={e => setField('notes', e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '8px', borderTop: '1px solid var(--border)' }}>
              <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>{editSupplier ? 'Save Changes' : 'Add Supplier'}</button>
            </div>
          </div>
        </Modal>
      )}

      {deleteTarget && (
        <Confirm
          title="Delete Supplier"
          danger
          confirmLabel="Delete"
          message={`Delete "${deleteTarget.name}"? ${getProductCount(deleteTarget.id) > 0 ? `${getProductCount(deleteTarget.id)} product(s) will be unassigned from this supplier.` : 'This cannot be undone.'}`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  )
}