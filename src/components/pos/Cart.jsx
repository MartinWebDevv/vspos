import { useMemo, useState } from 'react'
import { useApp } from '../../context/AppContext'

function calcItemTotal(item) {
  const base = item.price * item.qty
  const d = item.itemDiscount
  if (!d || d.type === 'none' || !d.value) return base
  if (d.type === 'percent') return base * (1 - Math.min(parseFloat(d.value) || 0, 100) / 100)
  if (d.type === 'dollar') return Math.max(0, base - (parseFloat(d.value) || 0))
  return base
}

export function calcCartTotals(items, orderDiscount, taxRate) {
  const itemsSubtotal = items.reduce((sum, i) => sum + calcItemTotal(i), 0)
  let discountAmount = 0
  const d = orderDiscount
  if (d && d.type !== 'none' && d.value) {
    if (d.type === 'percent') discountAmount = itemsSubtotal * (Math.min(parseFloat(d.value) || 0, 100) / 100)
    if (d.type === 'dollar') discountAmount = Math.min(parseFloat(d.value) || 0, itemsSubtotal)
  }
  const net = Math.max(0, itemsSubtotal - discountAmount)
  const tax = net * ((taxRate || 0) / 100)
  const total = net + tax
  return { itemsSubtotal, discountAmount, net, tax, total }
}

export default function Cart({
  items, orderDiscount, customer,
  onUpdateQty, onRemoveItem, onUpdateItemDiscount,
  onOrderDiscountChange, onHold, onCustomer, onCheckout, onClearCustomer,
  currentStoreId,
}) {
  const { stores } = useApp()
  const store = stores.find(s => s.id === currentStoreId)
  const taxRate = store?.taxRate || 0
  const [expandedDiscount, setExpandedDiscount] = useState(null) // item id
  const [showOrderDiscount, setShowOrderDiscount] = useState(false)

  const totals = useMemo(() => calcCartTotals(items, orderDiscount, taxRate), [items, orderDiscount, taxRate])
  const isEmpty = items.length === 0

  return (
    <div style={{ width: '320px', minWidth: '320px', display: 'flex', flexDirection: 'column', background: 'var(--bg-secondary)', overflow: 'hidden' }}>

      {/* Cart header */}
      <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.85rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-primary)' }}>
            Cart
          </span>
          {items.length > 0 && (
            <span style={{ background: 'var(--accent)', color: 'var(--text-inverse)', borderRadius: '10px', padding: '1px 7px', fontSize: '0.72rem', fontWeight: 700 }}>
              {items.reduce((s, i) => s + i.qty, 0)}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          {/* Customer button — always visible, no gate */}
          <button onClick={onCustomer} title={customer ? customer.name : 'Add customer'} style={{
            background: customer ? 'var(--accent-glow)' : 'none',
            border: `1px solid ${customer ? 'var(--accent)' : 'var(--border)'}`,
            borderRadius: 'var(--radius-md)', padding: '4px 8px', cursor: 'pointer',
            color: customer ? 'var(--accent-text)' : 'var(--text-muted)',
            fontSize: '0.72rem', fontFamily: 'var(--font-display)', fontWeight: 600,
            letterSpacing: '0.04em', textTransform: 'uppercase',
            display: 'flex', alignItems: 'center', gap: '4px',
          }}>
            👤 {customer ? customer.name.split(' ')[0] : 'Customer'}
          </button>
          {!isEmpty && (
            <button onClick={onHold} style={{
              background: 'none', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)',
              padding: '4px 8px', cursor: 'pointer', color: 'var(--text-muted)',
              fontSize: '0.72rem', fontFamily: 'var(--font-display)', fontWeight: 600,
              letterSpacing: '0.04em', textTransform: 'uppercase',
              transition: 'all 0.15s',
            }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--warning)'; e.currentTarget.style.color = 'var(--warning)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-muted)' }}
            >
              ⏸ Hold
            </button>
          )}
        </div>
      </div>

      {/* Cart items */}
      <div style={{ flex: 1, overflowY: 'auto', padding: isEmpty ? '0' : '6px' }}>
        {isEmpty ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', textAlign: 'center', padding: '24px' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '10px', opacity: 0.3 }}>🛒</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.85rem', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Cart is empty</div>
            <div style={{ fontSize: '0.78rem', marginTop: '6px' }}>Tap a product to add it</div>
          </div>
        ) : (
          items.map(item => {
            const itemTotal = calcItemTotal(item)
            const hasDiscount = item.itemDiscount?.type !== 'none' && item.itemDiscount?.value
            const isExpanded = expandedDiscount === item.id

            return (
              <div key={item.id} style={{ marginBottom: '4px', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', overflow: 'hidden' }}>
                <div style={{ padding: '8px 10px', display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                  {/* Product info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                      {item.brandName}
                      {item.flavour && <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}> — {item.flavour}</span>}
                      {item.variantLabel && (
                        <span style={{ color: 'var(--accent-text)', fontWeight: 600 }}> ({item.variantLabel})</span>
                      )}
                    </div>
                    {item.bundleItems && (
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        🎁 {item.bundleItems.map(b => b.flavour || b.brandName).join(', ')}
                      </div>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>${item.price.toFixed(2)} each</span>
                      {hasDiscount && (
                        <span className="badge badge-warning" style={{ fontSize: '0.6rem' }}>
                          {item.itemDiscount.type === 'percent' ? `${item.itemDiscount.value}% off` : `-$${item.itemDiscount.value}`}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Qty controls */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button onClick={() => onUpdateQty(item.id, item.qty - 1)} style={{ width: 26, height: 26, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--bg-secondary)', cursor: 'pointer', color: 'var(--text-primary)', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>−</button>
                      <span style={{ minWidth: '22px', textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{item.qty}</span>
                      <button onClick={() => onUpdateQty(item.id, item.qty + 1)} style={{ width: 26, height: 26, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--bg-secondary)', cursor: 'pointer', color: 'var(--text-primary)', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>+</button>
                    </div>
                    {/* Quick quantity shortcuts */}
                    <div style={{ display: 'flex', gap: '2px' }}>
                      {[2, 3, 5].map(n => (
                        <button key={n} onClick={() => onUpdateQty(item.id, n)} style={{
                          padding: '1px 5px', fontSize: '0.6rem', fontFamily: 'var(--font-display)', fontWeight: 700,
                          borderRadius: 'var(--radius-sm)', border: `1px solid ${item.qty === n ? 'var(--accent)' : 'var(--border)'}`,
                          background: item.qty === n ? 'var(--accent)' : 'var(--bg-secondary)',
                          color: item.qty === n ? 'var(--text-inverse)' : 'var(--text-muted)',
                          cursor: 'pointer', transition: 'all 0.1s',
                        }}>×{n}</button>
                      ))}
                    </div>
                  </div>

                  {/* Line total + actions */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', flexShrink: 0 }}>
                    <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.9rem', color: hasDiscount ? 'var(--warning)' : 'var(--accent-text)' }}>
                      ${itemTotal.toFixed(2)}
                    </span>
                    <div style={{ display: 'flex', gap: '2px' }}>
                      <button onClick={() => setExpandedDiscount(isExpanded ? null : item.id)} title="Add item discount" style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.7rem', color: hasDiscount ? 'var(--warning)' : 'var(--text-muted)', padding: '2px 4px', borderRadius: 'var(--radius-sm)' }}>%</button>
                      <button onClick={() => onRemoveItem(item.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.75rem', color: 'var(--text-muted)', padding: '2px 4px', borderRadius: 'var(--radius-sm)' }}
                        onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                        onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                      >✕</button>
                    </div>
                  </div>
                </div>

                {/* Item discount expander */}
                {isExpanded && (
                  <div style={{ padding: '8px 10px', background: 'var(--warning-bg)', borderTop: '1px solid var(--border)' }}>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--warning)', marginBottom: '6px' }}>Item Discount</div>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <select
                        value={item.itemDiscount?.type || 'none'}
                        onChange={e => onUpdateItemDiscount(item.id, { ...item.itemDiscount, type: e.target.value, value: '' })}
                        style={{ padding: '4px 6px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.78rem', cursor: 'pointer' }}
                      >
                        <option value="none">None</option>
                        <option value="percent">% Off</option>
                        <option value="dollar">$ Off</option>
                      </select>
                      {item.itemDiscount?.type !== 'none' && (
                        <input
                          style={{ flex: 1, padding: '4px 8px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.82rem' }}
                          placeholder={item.itemDiscount?.type === 'percent' ? '10' : '5.00'}
                          value={item.itemDiscount?.value || ''}
                          onChange={e => onUpdateItemDiscount(item.id, { ...item.itemDiscount, value: e.target.value.replace(/[^0-9.]/g, '') })}
                          inputMode="decimal"
                          autoFocus
                        />
                      )}
                      <button onClick={() => setExpandedDiscount(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '1rem', padding: '2px' }}>✓</button>
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Order discount */}
      {!isEmpty && (
        <div style={{ padding: '8px 10px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
          <button onClick={() => setShowOrderDiscount(s => !s)} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            width: '100%', background: orderDiscount.type !== 'none' && orderDiscount.value ? 'var(--warning-bg)' : 'none',
            border: `1px solid ${orderDiscount.type !== 'none' && orderDiscount.value ? 'var(--warning)' : 'var(--border)'}`,
            borderRadius: 'var(--radius-md)', padding: '6px 10px', cursor: 'pointer',
            color: orderDiscount.type !== 'none' && orderDiscount.value ? 'var(--warning)' : 'var(--text-muted)',
            fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 600,
            letterSpacing: '0.06em', textTransform: 'uppercase',
          }}>
            <span>🏷 Order Discount</span>
            {orderDiscount.type !== 'none' && orderDiscount.value && (
              <span>{orderDiscount.type === 'percent' ? `${orderDiscount.value}%` : `$${orderDiscount.value}`} off</span>
            )}
          </button>

          {showOrderDiscount && (
            <div style={{ marginTop: '6px', display: 'flex', gap: '6px' }}>
              <select
                value={orderDiscount.type}
                onChange={e => onOrderDiscountChange({ ...orderDiscount, type: e.target.value, value: '' })}
                style={{ padding: '6px 8px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.82rem', cursor: 'pointer' }}
              >
                <option value="none">None</option>
                <option value="percent">% Off</option>
                <option value="dollar">$ Off</option>
              </select>
              {orderDiscount.type !== 'none' && (
                <input
                  style={{ flex: 1, padding: '6px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.82rem' }}
                  placeholder={orderDiscount.type === 'percent' ? '10' : '5.00'}
                  value={orderDiscount.value}
                  onChange={e => onOrderDiscountChange({ ...orderDiscount, value: e.target.value.replace(/[^0-9.]/g, '') })}
                  inputMode="decimal"
                  autoFocus
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* Totals */}
      {!isEmpty && (
        <div style={{ padding: '10px 14px', borderTop: '1px solid var(--border)', background: 'var(--bg-card)', flexShrink: 0 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '10px' }}>
            {totals.discountAmount > 0 && (
              <TotalRow label="Discount" value={`-$${totals.discountAmount.toFixed(2)}`} color="var(--warning)" />
            )}
            <TotalRow label="Net" value={`$${totals.net.toFixed(2)}`} />
            <TotalRow label={`Tax (${taxRate}%)`} value={`$${totals.tax.toFixed(2)}`} />
            <TotalRow label="Total" value={`$${totals.total.toFixed(2)}`} bold accent />
          </div>
          <button className="btn btn-primary" onClick={onCheckout} style={{ width: '100%', fontSize: '1rem', padding: '14px' }}>
            Checkout →
          </button>
        </div>
      )}
    </div>
  )
}

function TotalRow({ label, value, bold, accent, color }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontSize: bold ? '0.9rem' : '0.8rem', color: 'var(--text-muted)', fontFamily: bold ? 'var(--font-display)' : 'var(--font-body)', fontWeight: bold ? 700 : 400, letterSpacing: bold ? '0.06em' : 0, textTransform: bold ? 'uppercase' : 'none' }}>
        {label}
      </span>
      <span style={{ fontSize: bold ? '1rem' : '0.85rem', fontFamily: 'var(--font-display)', fontWeight: 700, color: color || (accent ? 'var(--accent-text)' : 'var(--text-primary)') }}>
        {value}
      </span>
    </div>
  )
}