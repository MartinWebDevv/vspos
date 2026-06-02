import { useState, useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import Modal from '../shared/Modal'
import Confirm from '../shared/Confirm'

export default function CustomerDirectory() {
  const { customers, orders, updateCustomer, updateData, data, currentStoreId, currentUser, stores } = useApp()
  const isAdmin = currentUser?.role === 'admin'
  const isManager = currentUser?.role === 'manager'

  const [search, setSearch] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [editMode, setEditMode] = useState(false)
  const [form, setForm] = useState({})
  const [deleteTarget, setDeleteTarget] = useState(null)

  const filtered = useMemo(() => {
    const term = search.toLowerCase()
    return [...customers]
      .filter(c => !term ||
        c.name.toLowerCase().includes(term) ||
        (c.email || '').toLowerCase().includes(term) ||
        (c.phone || '').includes(term)
      )
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [customers, search])

  // Get orders for a customer across all stores (or just this store for non-admins)
  const getCustomerOrders = (customerId) => {
    return orders
      .filter(o => {
        if (o.customer?.id !== customerId) return false
        if (!isAdmin && o.storeId !== currentStoreId) return false
        return !o.refunded
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  }

  const getCustomerStats = (customerId) => {
    const customerOrders = getCustomerOrders(customerId)
    const totalSpent = customerOrders.reduce((s, o) => s + (o.total || 0), 0)
    const visits = customerOrders.length
    const lastVisit = customerOrders[0]?.createdAt
    return { totalSpent, visits, lastVisit }
  }

  const openCustomer = (c) => {
    setSelectedCustomer(c)
    setEditMode(false)
  }

  const openEdit = () => {
    setForm({ name: selectedCustomer.name, email: selectedCustomer.email || '', phone: selectedCustomer.phone || '' })
    setEditMode(true)
  }

  const saveEdit = () => {
    if (!form.name.trim()) return
    updateCustomer(selectedCustomer.id, { name: form.name.trim(), email: form.email, phone: form.phone })
    setSelectedCustomer(prev => ({ ...prev, name: form.name.trim(), email: form.email, phone: form.phone }))
    setEditMode(false)
  }

  const handleDelete = () => {
    // Remove customer from context
    updateData({ customers: data.customers.filter(c => c.id !== deleteTarget.id) })
    setDeleteTarget(null)
    setSelectedCustomer(null)
  }

  const fmt = (n) => `$${(n || 0).toFixed(2)}`

  const customerOrders = selectedCustomer ? getCustomerOrders(selectedCustomer.id) : []
  const stats = selectedCustomer ? getCustomerStats(selectedCustomer.id) : null

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>

      {/* ── Left: Customer list ───────────────────────── */}
      <div style={{ width: '300px', minWidth: '300px', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--bg-secondary)' }}>
        <div style={{ padding: '12px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}>🔍</span>
            <input className="input" style={{ paddingLeft: '36px' }} placeholder="Search customers..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '6px', textAlign: 'right' }}>
            {filtered.length} customer{filtered.length !== 1 ? 's' : ''}
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {filtered.length === 0 ? (
            <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              {customers.length === 0
                ? 'No customers yet. Customers are added at checkout.'
                : 'No customers match your search.'}
            </div>
          ) : filtered.map(c => {
            const { visits, lastVisit, totalSpent } = getCustomerStats(c.id)
            const isSelected = selectedCustomer?.id === c.id
            return (
              <div key={c.id} onClick={() => openCustomer(c)} style={{
                padding: '12px 14px', cursor: 'pointer',
                background: isSelected ? 'var(--accent-glow)' : 'transparent',
                borderLeft: `3px solid ${isSelected ? 'var(--accent)' : 'transparent'}`,
                borderBottom: '1px solid var(--border-subtle)',
                transition: 'all 0.15s',
              }}
                onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'var(--bg-hover)' }}
                onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent' }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: isSelected ? 'var(--accent-text)' : 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {c.name}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {visits} visit{visits !== 1 ? 's' : ''} · {fmt(totalSpent)}
                    </div>
                  </div>
                  {lastVisit && (
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', flexShrink: 0, marginTop: '2px' }}>
                      {new Date(lastVisit).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── Right: Customer detail ────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {!selectedCustomer ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', flexDirection: 'column', gap: '12px' }}>
            <div style={{ fontSize: '2.5rem', opacity: 0.3 }}>👤</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.9rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Select a customer</div>
          </div>
        ) : (
          <div style={{ height: '100%', overflowY: 'auto', padding: '20px' }}>
            <div style={{ maxWidth: '640px', display: 'flex', flexDirection: 'column', gap: '16px' }}>

              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                <div>
                  {editMode ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <input className="input" placeholder="Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} autoFocus style={{ fontSize: '1.1rem', fontWeight: 700 }} />
                      <input className="input" placeholder="Email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                      <input className="input" placeholder="Phone" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button className="btn btn-primary btn-sm" onClick={saveEdit}>Save</button>
                        <button className="btn btn-secondary btn-sm" onClick={() => setEditMode(false)}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-primary)', margin: '0 0 4px' }}>
                        {selectedCustomer.name}
                      </h2>
                      {selectedCustomer.email && <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>✉️ {selectedCustomer.email}</div>}
                      {selectedCustomer.phone && <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>📞 {selectedCustomer.phone}</div>}
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                        Customer since {new Date(selectedCustomer.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                      </div>
                    </>
                  )}
                </div>
                {!editMode && (
                  <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                    <button className="btn btn-secondary btn-sm" onClick={openEdit}>✏️ Edit</button>
                    {(isAdmin || isManager) && (
                      <button className="btn btn-ghost btn-sm" onClick={() => setDeleteTarget(selectedCustomer)}
                        style={{ color: 'var(--danger)' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--danger-bg)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >🗑️</button>
                    )}
                  </div>
                )}
              </div>

              <div style={{ height: '3px', background: 'linear-gradient(90deg, var(--accent), transparent)', borderRadius: '2px' }} />

              {/* Stats */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                {[
                  { label: 'Total Spent', value: fmt(stats.totalSpent), color: 'var(--accent-text)' },
                  { label: 'Visits', value: String(stats.visits), color: 'var(--text-primary)' },
                  { label: 'Last Visit', value: stats.lastVisit ? new Date(stats.lastVisit).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—', color: 'var(--text-secondary)' },
                ].map(s => (
                  <div key={s.label} style={{ padding: '12px 14px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)' }}>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '4px' }}>{s.label}</div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</div>
                  </div>
                ))}
              </div>

              {/* Purchase history */}
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '10px' }}>
                  Purchase History
                </div>
                {customerOrders.length === 0 ? (
                  <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                    No orders yet — this customer hasn't been attached to a sale.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {customerOrders.map(order => {
                      const store = stores.find(s => s.id === order.storeId)
                      const date = new Date(order.createdAt)
                      return (
                        <div key={order.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
                          {/* Order header */}
                          <div style={{ padding: '9px 14px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                                {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                              </span>
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                {date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                              </span>
                              {store && <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>· 📍 {store.name}</span>}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.9rem', color: 'var(--accent-text)' }}>
                                ${(order.total || 0).toFixed(2)}
                              </span>
                              <span style={{ fontSize: '0.68rem', fontFamily: 'var(--font-display)', fontWeight: 600, padding: '2px 6px', borderRadius: '4px', background: 'var(--bg-tertiary)', color: 'var(--text-muted)' }}>
                                {order.paymentType}
                              </span>
                            </div>
                          </div>
                          {/* Items */}
                          <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                            {order.items?.map((item, i) => (
                              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>
                                  {item.brandName}{item.flavour ? ` — ${item.flavour}` : ''} × {item.qty}
                                </span>
                                <span style={{ color: 'var(--text-muted)' }}>${(item.price * item.qty).toFixed(2)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {deleteTarget && (
        <Confirm
          title="Delete Customer"
          danger
          confirmLabel="Delete"
          message={`Delete "${deleteTarget.name}"? Their purchase history will remain on orders but the customer profile will be removed.`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  )
}