import { useState, useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import Modal from '../shared/Modal'
import Confirm from '../shared/Confirm'

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000

export default function OrderHistory() {
  const { orders, currentStoreId, currentUser, stores, refundOrder } = useApp()
  const isAdmin = currentUser?.role === 'admin'
  const isManager = currentUser?.role === 'manager'

  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('all') // all | cash | card | offbook | refunded
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [refundTarget, setRefundTarget] = useState(null)
  const [selectedStore, setSelectedStore] = useState(currentStoreId)

  const now = new Date()
  const thirtyDaysAgo = new Date(now - THIRTY_DAYS)

  const storeOrders = useMemo(() => {
    const storeId = isAdmin ? selectedStore : currentStoreId
    return orders
      .filter(o => o.storeId === storeId)
      .filter(o => {
        const orderDate = new Date(o.createdAt)
        if (!isAdmin && !isManager) {
          return orderDate >= thirtyDaysAgo
        }
        return true
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  }, [orders, currentStoreId, selectedStore, isAdmin, isManager])

  const filtered = useMemo(() => {
    return storeOrders.filter(o => {
      if (filterType === 'cash' && o.paymentType !== 'Cash') return false
      if (filterType === 'card' && o.paymentType !== 'Card') return false
      if (filterType === 'offbook' && !o.isOffBook) return false
      if (filterType === 'refunded' && !o.refunded) return false
      if (filterType === 'all' && o.isOffBook) return false // exclude off-book from main view unless filtered
      const term = search.toLowerCase()
      if (term) {
        const matchItems = o.items?.some(i => i.brandName?.toLowerCase().includes(term) || (i.flavour || '').toLowerCase().includes(term) || (i.variantLabel || '').toLowerCase().includes(term))
        const matchStaff = o.employeeName?.toLowerCase().includes(term)
        const matchId = o.id?.slice(0, 8).toLowerCase().includes(term)
        if (!matchItems && !matchStaff && !matchId) return false
      }
      return true
    })
  }, [storeOrders, filterType, search])

  const canRefund = (order) => {
    if (order.refunded) return false
    if (order.isOffBook) return false
    const orderDate = new Date(order.createdAt)
    const isWithin30 = (now - orderDate) <= THIRTY_DAYS
    if (isWithin30) return true
    return isAdmin // only admin can refund older than 30 days
  }

  const fmt = (n) => `$${(n || 0).toFixed(2)}`

  const FILTER_TABS = [
    { id: 'all', label: 'All' },
    { id: 'cash', label: '💵 Cash' },
    { id: 'card', label: '💳 Card' },
    { id: 'offbook', label: '📒 Off-Book' },
    { id: 'refunded', label: '↩ Refunded' },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

      {/* Toolbar */}
      <div style={{ padding: '10px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: '320px' }}>
            <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}>🔍</span>
            <input className="input" style={{ paddingLeft: '36px' }} placeholder="Search product, staff name, or order ID..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          {isAdmin && stores.length > 1 && (
            <select className="select" style={{ width: '180px' }} value={selectedStore} onChange={e => setSelectedStore(e.target.value)}>
              {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
            {filtered.length} order{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div style={{ display: 'flex', gap: '4px' }}>
          {FILTER_TABS.map(tab => (
            <button key={tab.id} onClick={() => setFilterType(tab.id)} style={{
              padding: '5px 12px', borderRadius: '100px',
              border: `1px solid ${filterType === tab.id ? 'var(--accent)' : 'var(--border)'}`,
              background: filterType === tab.id ? 'var(--accent)' : 'var(--bg-tertiary)',
              color: filterType === tab.id ? 'var(--text-inverse)' : 'var(--text-secondary)',
              fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 600,
              letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', transition: 'all 0.15s',
            }}>{tab.label}</button>
          ))}
        </div>
      </div>

      {/* Order list */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {filtered.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', gap: '12px' }}>
            <div style={{ fontSize: '2.5rem' }}>📋</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>No Orders Found</div>
            <div style={{ fontSize: '0.82rem' }}>Try adjusting your search or filter.</div>
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr 80px 90px 90px 90px', padding: '7px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, zIndex: 1 }}>
              {['Time', 'Items', 'Type', 'Staff', 'Total', 'Action'].map((h, i) => (
                <div key={i} style={{ fontFamily: 'var(--font-display)', fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', textAlign: i > 1 ? 'center' : 'left' }}>{h}</div>
              ))}
            </div>
            {filtered.map((order, i) => {
              const date = new Date(order.createdAt)
              const timeStr = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
              const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
              const isToday = date.toDateString() === now.toDateString()
              const typeColors = { Cash: 'var(--success)', Card: 'var(--info)', 'Off-Book': 'var(--warning)' }

              return (
                <div key={order.id} onClick={() => setSelectedOrder(order)} style={{
                  display: 'grid', gridTemplateColumns: '100px 1fr 80px 90px 90px 90px',
                  padding: '10px 16px', alignItems: 'center',
                  background: order.refunded ? 'var(--danger-bg)' : i % 2 === 0 ? 'var(--bg-primary)' : 'var(--bg-card)',
                  borderBottom: '1px solid var(--border-subtle)',
                  cursor: 'pointer', transition: 'background 0.15s',
                  borderLeft: `3px solid ${order.refunded ? 'var(--danger)' : order.isOffBook ? 'var(--warning)' : 'transparent'}`,
                }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = order.refunded ? 'var(--danger-bg)' : i % 2 === 0 ? 'var(--bg-primary)' : 'var(--bg-card)'}
                >
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-primary)' }}>{timeStr}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{isToday ? 'Today' : dateStr}</div>
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {order.items?.map(i => `${i.brandName}${i.flavour ? ` — ${i.flavour}` : ''} ×${i.qty}`).join(', ')}
                    </div>
                    {order.customer && <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '1px' }}>👤 {order.customer.name}</div>}
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <span style={{ fontSize: '0.72rem', fontFamily: 'var(--font-display)', fontWeight: 700, color: typeColors[order.paymentType] || 'var(--text-muted)', background: 'var(--bg-secondary)', padding: '2px 6px', borderRadius: '4px' }}>
                      {order.paymentType}
                    </span>
                  </div>
                  <div style={{ textAlign: 'center', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {order.employeeName || '—'}
                  </div>
                  <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.9rem', color: order.refunded ? 'var(--danger)' : 'var(--accent-text)' }}>
                    {order.refunded ? <span style={{ textDecoration: 'line-through' }}>{fmt(order.total)}</span> : fmt(order.total)}
                  </div>
                  <div style={{ textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                    {canRefund(order) && (
                      <button onClick={() => setRefundTarget(order)} style={{
                        padding: '4px 8px', borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--danger)', background: 'var(--danger-bg)',
                        color: 'var(--danger)', cursor: 'pointer', fontSize: '0.7rem',
                        fontFamily: 'var(--font-display)', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase',
                      }}>Refund</button>
                    )}
                    {order.refunded && <span className="badge badge-danger" style={{ fontSize: '0.62rem' }}>Refunded</span>}
                  </div>
                </div>
              )
            })}
          </>
        )}
      </div>

      {/* Order detail modal */}
      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onRefund={() => { setRefundTarget(selectedOrder); setSelectedOrder(null) }}
          canRefund={canRefund(selectedOrder)}
        />
      )}

      {/* Refund confirm */}
      {refundTarget && (
        <Confirm
          title="Issue Refund"
          danger
          confirmLabel="Issue Refund"
          message={`Refund ${fmt(refundTarget.total)} for this order? Stock will be returned to inventory. This cannot be undone.`}
          onConfirm={() => { refundOrder(refundTarget.id); setRefundTarget(null) }}
          onCancel={() => setRefundTarget(null)}
        />
      )}
    </div>
  )
}

function OrderDetailModal({ order, onClose, onRefund, canRefund }) {
  const { attributes } = useApp()
  const fmt = (n) => `$${(n || 0).toFixed(2)}`
  const date = new Date(order.createdAt)

  return (
    <Modal title={`Order — ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`} onClose={onClose} maxWidth="480px">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>

        {/* Order meta */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <span className="badge badge-info" style={{ fontSize: '0.72rem' }}>{order.paymentType}</span>
          {order.isOffBook && <span className="badge badge-warning" style={{ fontSize: '0.72rem' }}>Off-Book</span>}
          {order.refunded && <span className="badge badge-danger" style={{ fontSize: '0.72rem' }}>Refunded</span>}
          {order.employeeName && <span className="tag" style={{ fontSize: '0.72rem' }}>👤 {order.employeeName}</span>}
          {order.customer && <span className="tag" style={{ fontSize: '0.72rem' }}>🧑 {order.customer.name}</span>}
        </div>

        {/* Items */}
        <div style={{ background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', overflow: 'hidden' }}>
          {order.items?.map((item, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '9px 14px', borderBottom: i < order.items.length - 1 ? '1px solid var(--border-subtle)' : 'none', background: i % 2 === 0 ? 'var(--bg-primary)' : 'var(--bg-card)' }}>
              <div>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                  {item.brandName}{item.flavour ? ` — ${item.flavour}` : ''}
                  {item.variantLabel && (
                    <span style={{ color: 'var(--accent-text)', fontWeight: 600 }}> ({item.variantLabel})</span>
                  )}
                </div>
                {item.attributes && Object.keys(item.attributes).length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px', marginTop: '3px' }}>
                    {Object.entries(item.attributes).map(([attrId, val]) => {
                      const attr = attributes?.find(a => a.id === attrId)
                      if (!attr || !val) return null
                      return (
                        <span key={attrId} style={{ fontSize: '0.68rem', padding: '1px 6px', borderRadius: '3px', background: 'var(--bg-tertiary)', color: 'var(--text-muted)', border: '1px solid var(--border)', fontWeight: 500 }}>
                          {attr.name}: {val}
                        </span>
                      )
                    })}
                  </div>
                )}
                {item.bundleItems && (
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    🎁 {item.bundleItems.map(b => b.flavour || b.brandName).join(', ')}
                  </div>
                )}
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>${item.price.toFixed(2)} × {item.qty}</div>
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--accent-text)', flexShrink: 0 }}>
                ${(item.price * item.qty).toFixed(2)}
              </div>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '12px 14px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
          {order.discountAmount > 0 && <TotalLine label="Discount" value={`-${fmt(order.discountAmount)}`} color="var(--warning)" />}
          <TotalLine label="Net" value={fmt(order.net)} />
          <TotalLine label={`Tax (${order.taxRate || 0}%)`} value={fmt(order.tax)} />
          <div style={{ height: '1px', background: 'var(--border)', margin: '4px 0' }} />
          <TotalLine label="Total" value={fmt(order.total)} bold accent />
          {order.paymentType === 'Cash' && order.cashTendered && (
            <>
              <TotalLine label="Cash Tendered" value={fmt(order.cashTendered)} />
              <TotalLine label="Change" value={fmt(order.change)} color="var(--success)" />
            </>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
          {canRefund && (
            <button className="btn btn-danger" onClick={onRefund}>↩ Issue Refund</button>
          )}
        </div>
      </div>
    </Modal>
  )
}

function TotalLine({ label, value, bold, accent, color }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
      <span style={{ fontSize: bold ? '0.88rem' : '0.8rem', color: 'var(--text-muted)', fontFamily: bold ? 'var(--font-display)' : undefined, fontWeight: bold ? 700 : 400, letterSpacing: bold ? '0.06em' : 0, textTransform: bold ? 'uppercase' : 'none' }}>{label}</span>
      <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: bold ? '1rem' : '0.88rem', color: color || (accent ? 'var(--accent-text)' : 'var(--text-primary)') }}>{value}</span>
    </div>
  )
}