import { useState, useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import Modal from '../shared/Modal'
import { calcCartTotals } from './Cart'

const PAYMENT_TYPES = ['Cash', 'Card', 'Off-Book']

export default function CheckoutModal({ items, orderDiscount, customer, currentStoreId, offBookEnabled, servedBy: initialServedBy, onServedByChange, onClose, onComplete }) {
  const { stores, addOrder, currentUser, attributes, settings } = useApp()
  const store = stores.find(s => s.id === currentStoreId)
  const taxRate = store?.taxRate || 0
  const ageVerificationRequired = settings?.ageVerification || false

  const [paymentType, setPaymentType] = useState('Cash')
  const [cashTendered, setCashTendered] = useState('')
  const [receiptEmail, setReceiptEmail] = useState(customer?.email || '')
  const [receiptPhone, setReceiptPhone] = useState(customer?.phone || '')
  const [sendReceipt, setSendReceipt] = useState(false)
  const [done, setDone] = useState(false)
  // Gate — must verify age before checkout proceeds (skipped if setting is off)
  const [ageVerified, setAgeVerified] = useState(!ageVerificationRequired)
  // initialServedBy comes from POS-level state so it persists across transactions
  const [employeeName, setEmployeeName] = useState(initialServedBy ?? currentUser?.name ?? '')

  const handleEmployeeNameChange = (val) => {
    setEmployeeName(val)
    onServedByChange?.(val) // bubble up so POS remembers it next transaction
  }

  const totals = useMemo(() => calcCartTotals(items, orderDiscount, taxRate), [items, orderDiscount, taxRate])

  const cashChange = paymentType === 'Cash' && cashTendered
    ? Math.max(0, parseFloat(cashTendered) - totals.total)
    : null

  // Allow confirm if any positive amount entered — staff may take exact change
  const validPayment = paymentType !== 'Cash' || (!!cashTendered && parseFloat(cashTendered) > 0)

  const handleConfirm = () => {
    const order = {
      id: crypto.randomUUID(),
      storeId: currentStoreId,
      items,
      orderDiscount,
      paymentType,
      cashTendered: paymentType === 'Cash' ? parseFloat(cashTendered) : null,
      change: cashChange,
      customer: customer || null,
      employeeName,
      taxRate,
      ...totals,
      isOffBook: paymentType === 'Off-Book',
      ageVerified: ageVerificationRequired ? true : null, // logged when required
      createdAt: new Date().toISOString(),
      date: new Date().toDateString(),
      refunded: false,
    }
    addOrder(order)
    setDone(true)
  }

  // ── Age verification gate ─────────────────────────────
  // Must tap "ID Checked" before checkout form appears
  if (!ageVerified) {
    return (
      <Modal title="Age Verification" onClose={onClose} maxWidth="400px">
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px', padding: '8px 0 4px' }}>
          <div style={{ fontSize: '3.5rem' }}>🪪</div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)', marginBottom: '8px' }}>
              Verify Customer Age
            </div>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.7, maxWidth: '300px' }}>
              Federal Tobacco 21 law requires verifying that this customer is <strong style={{ color: 'var(--text-primary)' }}>21 or older</strong> before completing this sale.
            </p>
          </div>
          <div style={{ width: '100%', height: '1px', background: 'var(--border)' }} />
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              className="btn btn-primary"
              onClick={() => setAgeVerified(true)}
              style={{ width: '100%', padding: '14px', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
            >
              ✓ ID Checked — Customer is 21+
            </button>
            <button
              onClick={onClose}
              style={{
                width: '100%', padding: '12px', borderRadius: 'var(--radius-md)',
                border: '1px solid var(--danger)', background: 'var(--danger-bg)',
                color: 'var(--danger)', cursor: 'pointer', fontSize: '0.88rem',
                fontFamily: 'var(--font-display)', fontWeight: 700, letterSpacing: '0.06em',
                textTransform: 'uppercase', display: 'flex', alignItems: 'center',
                justifyContent: 'center', gap: '8px',
              }}
            >
              ✕ Refuse Sale
            </button>
          </div>
          <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.5 }}>
            Refusing sale closes checkout. Verification is logged on each order.
          </p>
        </div>
      </Modal>
    )
  }

  if (done) {
    return (
      <Modal title="Order Complete" onClose={() => { onComplete(); onClose() }} maxWidth="400px">
        <div style={{ textAlign: 'center', padding: '8px 0 4px' }}>
          <div style={{ fontSize: '3.5rem', marginBottom: '12px' }}>✅</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)', marginBottom: '4px' }}>
            Payment Received
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 800, color: 'var(--accent-text)', marginBottom: '16px' }}>
            ${totals.total.toFixed(2)}
          </div>

          {paymentType === 'Cash' && cashChange !== null && cashChange > 0 && (
            <div style={{ padding: '12px 16px', background: 'var(--success-bg)', border: '1px solid var(--success)', borderRadius: 'var(--radius-md)', marginBottom: '16px' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--success)', marginBottom: '4px' }}>Change Due</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, color: 'var(--success)' }}>${cashChange.toFixed(2)}</div>
            </div>
          )}

          <button className="btn btn-primary btn-lg" onClick={() => { onComplete(); onClose() }} style={{ width: '100%' }}>
            New Order
          </button>
        </div>
      </Modal>
    )
  }

  const visibleTypes = offBookEnabled ? PAYMENT_TYPES : PAYMENT_TYPES.filter(t => t !== 'Off-Book')

  return (
    <Modal title="Checkout" onClose={onClose} maxWidth="460px">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

        {/* Order summary */}
        <div style={{ padding: '12px 14px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>
            Order Summary
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            {items.map(item => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', gap: '8px' }}>
                <div style={{ flex: 1 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {item.brandName}{item.flavour ? ` — ${item.flavour}` : ''}
                    {item.variantLabel && <span style={{ color: 'var(--accent-text)', fontWeight: 600 }}> ({item.variantLabel})</span>}
                    {' '}× {item.qty}
                  </span>
                  {/* Attribute tags on receipt */}
                  {item.attributes && Object.keys(item.attributes).length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px', marginTop: '2px' }}>
                      {Object.entries(item.attributes).map(([attrId, val]) => {
                        const attr = attributes?.find(a => a.id === attrId)
                        if (!attr || !val) return null
                        return (
                          <span key={attrId} style={{
                            fontSize: '0.65rem', padding: '1px 5px', borderRadius: '3px',
                            background: 'var(--bg-tertiary)', color: 'var(--text-muted)',
                            border: '1px solid var(--border)', fontWeight: 500,
                          }}>{attr.name}: {val}</span>
                        )
                      })}
                    </div>
                  )}
                </div>
                <span style={{ color: 'var(--text-primary)', fontWeight: 500, flexShrink: 0 }}>${(item.price * item.qty).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div style={{ height: '1px', background: 'var(--border)', margin: '10px 0' }} />
          {totals.discountAmount > 0 && (
            <SummaryRow label="Discount" value={`-$${totals.discountAmount.toFixed(2)}`} color="var(--warning)" />
          )}
          <SummaryRow label="Net" value={`$${totals.net.toFixed(2)}`} />
          <SummaryRow label={`Tax (${taxRate}%)`} value={`$${totals.tax.toFixed(2)}`} />
          <SummaryRow label="Total" value={`$${totals.total.toFixed(2)}`} bold accent />
        </div>

        {/* Payment type */}
        <div>
          <label className="input-label">Payment Method</label>
          <div style={{ display: 'flex', gap: '8px' }}>
            {visibleTypes.map(type => {
              const active = paymentType === type
              const colors = {
                Cash: active ? '#22c55e' : 'var(--border)',
                Card: active ? 'var(--info)' : 'var(--border)',
                'Off-Book': active ? 'var(--warning)' : 'var(--border)',
              }
              const bgColors = {
                Cash: active ? 'rgba(34,197,94,0.12)' : 'var(--bg-secondary)',
                Card: active ? 'rgba(59,130,246,0.12)' : 'var(--bg-secondary)',
                'Off-Book': active ? 'var(--warning-bg)' : 'var(--bg-secondary)',
              }
              return (
                <button key={type} onClick={() => setPaymentType(type)} style={{
                  flex: 1, padding: '10px 8px', borderRadius: 'var(--radius-md)',
                  border: `2px solid ${colors[type]}`,
                  background: bgColors[type],
                  cursor: 'pointer', transition: 'all 0.15s',
                  fontFamily: 'var(--font-display)', fontSize: '0.8rem', fontWeight: 700,
                  letterSpacing: '0.06em', textTransform: 'uppercase',
                  color: active ? colors[type] : 'var(--text-muted)',
                }}>
                  {type === 'Cash' && '💵 '}
                  {type === 'Card' && '💳 '}
                  {type === 'Off-Book' && '📒 '}
                  {type}
                </button>
              )
            })}
          </div>
        </div>

        {/* Cash tendered */}
        {paymentType === 'Cash' && (
          <div>
            <label className="input-label">Cash Tendered</label>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none', fontSize: '1rem' }}>$</span>
              <input
                className="input"
                style={{ paddingLeft: '28px', fontSize: '1.2rem', fontWeight: 700 }}
                placeholder={totals.total.toFixed(2)}
                value={cashTendered}
                onChange={e => setCashTendered(e.target.value.replace(/[^0-9.]/g, ''))}
                inputMode="decimal"
                autoFocus
              />
            </div>
            {cashTendered && (
              <div style={{ marginTop: '6px', display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: cashChange >= 0 ? 'var(--success-bg)' : 'var(--danger-bg)', borderRadius: 'var(--radius-md)', border: `1px solid ${cashChange >= 0 ? 'var(--success)' : 'var(--danger)'}` }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: cashChange >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                  {cashChange >= 0 ? 'Change Due' : 'Short'}
                </span>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1rem', color: cashChange >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                  ${Math.abs(cashChange).toFixed(2)}
                </span>
              </div>
            )}
            {/* Quick cash buttons */}
            <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
              {[totals.total, Math.ceil(totals.total / 5) * 5, Math.ceil(totals.total / 10) * 10, Math.ceil(totals.total / 20) * 20].filter((v, i, arr) => arr.indexOf(v) === i).slice(0, 4).map(amount => (
                <button key={amount} onClick={() => setCashTendered(amount.toFixed(2))} style={{
                  flex: 1, padding: '6px 4px', borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)', background: 'var(--bg-secondary)',
                  cursor: 'pointer', color: 'var(--text-secondary)',
                  fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 700,
                  transition: 'all 0.15s',
                }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent-text)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)' }}
                >
                  ${amount.toFixed(2)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Off-book notice */}
        {paymentType === 'Off-Book' && (
          <div style={{ padding: '10px 14px', background: 'var(--warning-bg)', border: '1px solid var(--warning)', borderRadius: 'var(--radius-md)', fontSize: '0.82rem', color: 'var(--warning)' }}>
            📒 This transaction will be recorded as off-book and will not be included in store totals.
          </div>
        )}

        {/* Staff name */}
        <div>
          <label className="input-label">Served By</label>
          <input className="input" placeholder="Staff name" value={employeeName} onChange={e => handleEmployeeNameChange(e.target.value)} />
        </div>

        {/* Receipt */}
        <div style={{ padding: '10px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }} onClick={() => setSendReceipt(s => !s)}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
              Send Receipt
            </span>
            <div style={{ width: 36, height: 20, borderRadius: '10px', background: sendReceipt ? 'var(--accent)' : 'var(--bg-tertiary)', border: `2px solid ${sendReceipt ? 'var(--accent)' : 'var(--border)'}`, position: 'relative', transition: 'all 0.2s' }}>
              <div style={{ width: 14, height: 14, borderRadius: '50%', background: 'white', position: 'absolute', top: '1px', left: sendReceipt ? '18px' : '1px', transition: 'left 0.2s' }} />
            </div>
          </div>
          {sendReceipt && (
            <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <input className="input" placeholder="Email address" value={receiptEmail} onChange={e => setReceiptEmail(e.target.value)} style={{ fontSize: '0.88rem' }} />
              <input className="input" placeholder="Phone number (SMS)" value={receiptPhone} onChange={e => setReceiptPhone(e.target.value)} style={{ fontSize: '0.88rem' }} />
            </div>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={onClose}>Back</button>
          <button
            className="btn btn-primary btn-lg"
            onClick={handleConfirm}
            disabled={!validPayment}
            style={{ flex: 1, opacity: validPayment ? 1 : 0.5 }}
          >
            Confirm Payment — ${totals.total.toFixed(2)}
          </button>
        </div>
      </div>
    </Modal>
  )
}

function SummaryRow({ label, value, bold, accent, color }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
      <span style={{ fontSize: bold ? '0.88rem' : '0.8rem', color: 'var(--text-muted)', fontFamily: bold ? 'var(--font-display)' : undefined, fontWeight: bold ? 700 : 400, letterSpacing: bold ? '0.06em' : 0, textTransform: bold ? 'uppercase' : 'none' }}>{label}</span>
      <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: bold ? '1rem' : '0.85rem', color: color || (accent ? 'var(--accent-text)' : 'var(--text-primary)') }}>{value}</span>
    </div>
  )
}