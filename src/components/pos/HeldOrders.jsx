import { useApp } from '../../context/AppContext'

export default function HeldOrders({ onNavigate }) {
  const { heldOrders, removeHeldOrder, currentStoreId, setPendingResume } = useApp()
  const storeHolds = heldOrders.filter(o => o.storeId === currentStoreId)

  const handleResume = (held) => {
    setPendingResume(held)
    removeHeldOrder(held.id)
    onNavigate('pos') // switch to POS screen
  }

  if (storeHolds.length === 0) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '12px', color: 'var(--text-muted)', textAlign: 'center', padding: '40px' }}>
        <div style={{ fontSize: '3rem', opacity: 0.3 }}>⏸️</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>No Held Orders</div>
        <div style={{ fontSize: '0.85rem' }}>Hold an order from the POS and it will appear here.</div>
      </div>
    )
  }

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '20px' }}>
      <div style={{ maxWidth: '680px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)', marginBottom: '4px' }}>
          Held Orders ({storeHolds.length})
        </div>

        {storeHolds.map(held => {
          const time = new Date(held.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
          const subtotal = held.items.reduce((s, i) => s + i.price * i.qty, 0)

          return (
            <div key={held.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--warning)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>

              {/* Header */}
              <div style={{ padding: '10px 14px', background: 'var(--warning-bg)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.85rem', fontWeight: 700, color: 'var(--warning)' }}>
                    ⏸ {held.title || `Order ${held.id.slice(0, 6).toUpperCase()}`}
                  </span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginLeft: '10px' }}>Held at {time}</span>
                </div>
                <button
                  onClick={() => removeHeldOrder(held.id)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.72rem', fontFamily: 'var(--font-display)', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  Discard
                </button>
              </div>

              {/* Items */}
              <div style={{ padding: '12px 14px' }}>
                {held.items.map((item, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    <span>{item.brandName}{item.flavour ? ` — ${item.flavour}` : ''} × {item.qty}</span>
                    <span>${(item.price * item.qty).toFixed(2)}</span>
                  </div>
                ))}
                {held.customer && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>👤 {held.customer.name}</div>
                )}

                {/* Footer with total + resume */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--border)', gap: '12px' }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', color: 'var(--accent-text)' }}>
                    ~${subtotal.toFixed(2)}
                  </span>
                  <button
                    onClick={() => handleResume(held)}
                    style={{
                      padding: '8px 20px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--accent)',
                      background: 'var(--accent)',
                      color: 'var(--text-inverse)',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-display)',
                      fontSize: '0.78rem', fontWeight: 700,
                      letterSpacing: '0.06em', textTransform: 'uppercase',
                      transition: 'all 0.15s',
                      display: 'flex', alignItems: 'center', gap: '6px',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--accent-dim)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'var(--accent)'}
                  >
                    ▶ Resume in POS
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}