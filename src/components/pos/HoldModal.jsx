import { useState } from 'react'
import { useApp } from '../../context/AppContext'
import Modal from '../shared/Modal'

export default function HoldModal({ items, orderDiscount, customer, currentStoreId, onClose, onHeld }) {
  const { addHeldOrder } = useApp()
  const [title, setTitle] = useState('')

  const handleHold = () => {
    addHeldOrder({
      id: crypto.randomUUID(),
      storeId: currentStoreId,
      title: title.trim(),
      items,
      discount: orderDiscount,
      customer,
      createdAt: new Date().toISOString(),
    })
    onHeld()
    onClose()
  }

  return (
    <Modal title="Hold Order" onClose={onClose} maxWidth="380px">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: 0, lineHeight: 1.6 }}>
          This order will be paused and can be resumed from the held orders strip at the bottom of the screen.
        </p>
        <div>
          <label className="input-label">Order Title <span style={{ color: 'var(--text-muted)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span></label>
          <input
            className="input"
            placeholder="e.g. Customer name or table number"
            value={title}
            onChange={e => setTitle(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleHold()}
            autoFocus
          />
        </div>
        <div style={{ padding: '10px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          {items.length} item{items.length !== 1 ? 's' : ''} · {items.reduce((s, i) => s + i.qty, 0)} units
        </div>
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleHold}>⏸ Hold Order</button>
        </div>
      </div>
    </Modal>
  )
}