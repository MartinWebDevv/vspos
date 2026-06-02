import { useState } from 'react'
import { useApp } from '../../context/AppContext'

export default function EndOfDay() {
  const { orders, heldOrders, updateData, data, currentStoreId, currentUser, clearHeldOrders } = useApp()
  const [step, setStep] = useState('idle') // idle | confirm | done

  const today = new Date().toDateString()
  const todayOrders = orders.filter(o => o.storeId === currentStoreId && o.date === today && !o.archived)
  const activeHolds = heldOrders.filter(o => o.storeId === currentStoreId)

  const handleClose = () => {
    const now = new Date()
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

    // Archive today's orders
    const updatedOrders = orders.map(o =>
      o.storeId === currentStoreId && o.date === today && !o.archived
        ? { ...o, archived: true, archivedAt: now.toISOString(), archivedBy: currentUser?.name }
        : o
    )

    // Build/update monthly archive entry
    const existingArchives = data.monthlyArchives || []
    const existingMonth = existingArchives.find(a => a.monthKey === monthKey && a.storeId === currentStoreId)

    const onBook = todayOrders.filter(o => !o.isOffBook && !o.refunded)
    const offBook = todayOrders.filter(o => o.isOffBook && !o.refunded)

    const dayEntry = {
      date: today,
      dateISO: now.toISOString(),
      closedBy: currentUser?.name,
      transactions: onBook.length,
      cash: onBook.filter(o => o.paymentType === 'Cash').reduce((s, o) => s + (o.total || 0), 0),
      card: onBook.filter(o => o.paymentType === 'Card').reduce((s, o) => s + (o.total || 0), 0),
      net: onBook.reduce((s, o) => s + (o.net || 0), 0),
      tax: onBook.reduce((s, o) => s + (o.tax || 0), 0),
      total: onBook.reduce((s, o) => s + (o.total || 0), 0),
      discounts: onBook.reduce((s, o) => s + (o.discountAmount || 0), 0),
      offBookTotal: offBook.reduce((s, o) => s + (o.total || 0), 0),
      offBookTransactions: offBook.length,
    }

    let updatedArchives
    if (existingMonth) {
      updatedArchives = existingArchives.map(a =>
        a.monthKey === monthKey && a.storeId === currentStoreId
          ? { ...a, days: [...(a.days || []), dayEntry] }
          : a
      )
    } else {
      updatedArchives = [...existingArchives, {
        id: crypto.randomUUID(),
        monthKey,
        storeId: currentStoreId,
        days: [dayEntry],
      }]
    }

    // Clear held orders for this store
    clearHeldOrders(currentStoreId)

    updateData({ orders: updatedOrders, monthlyArchives: updatedArchives })
    setStep('done')
  }

  if (step === 'done') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 14px', background: 'var(--success-bg)', border: '1px solid var(--success)', borderRadius: 'var(--radius-md)', color: 'var(--success)', fontFamily: 'var(--font-display)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
        ✓ Day Closed
      </div>
    )
  }

  if (step === 'confirm') {
    return (
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--danger)', borderRadius: 'var(--radius-xl)', maxWidth: '440px', width: '100%', padding: '28px', boxShadow: 'var(--shadow-lg)' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--danger)', marginBottom: '16px' }}>
            ⚠️ Close Day — Are You Sure?
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
            <ConfirmLine text={`Archive ${todayOrders.length} completed order${todayOrders.length !== 1 ? 's' : ''} for today`} />
            <ConfirmLine text="Reset the till for tomorrow" />
            {activeHolds.length > 0 && (
              <ConfirmLine text={`Permanently delete ${activeHolds.length} held order${activeHolds.length !== 1 ? 's' : ''}`} warning />
            )}
            <ConfirmLine text="This cannot be undone or edited after closing" warning />
          </div>

          <div style={{ padding: '12px 14px', background: 'var(--danger-bg)', border: '1px solid var(--danger)', borderRadius: 'var(--radius-md)', fontSize: '0.82rem', color: 'var(--danger)', marginBottom: '20px' }}>
            Once confirmed, today's records are locked permanently.
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn btn-secondary" onClick={() => setStep('idle')} style={{ flex: 1 }}>Cancel</button>
            <button className="btn btn-danger" onClick={handleClose} style={{ flex: 1 }}>
              Yes, Close Day
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <button
      className="btn btn-secondary btn-sm"
      onClick={() => setStep('confirm')}
      style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}
      onMouseEnter={e => { e.currentTarget.style.background = 'var(--danger-bg)' }}
      onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
    >
      🔒 End of Day
    </button>
  )
}

function ConfirmLine({ text, warning }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.85rem', color: warning ? 'var(--warning)' : 'var(--text-secondary)' }}>
      <span style={{ flexShrink: 0, marginTop: '1px' }}>{warning ? '⚠️' : '·'}</span>
      <span>{text}</span>
    </div>
  )
}