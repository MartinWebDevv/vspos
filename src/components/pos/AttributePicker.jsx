import { useState } from 'react'
import Modal from '../shared/Modal'

// Shown when staff tap a product that has attributeOptions set.
// Steps through each attribute type one at a time, collecting one value per type.
// On complete, calls onConfirm({ [attrId]: value }) with all selections.
export default function AttributePicker({ product, attributes, onConfirm, onClose }) {
  const attrIds = Array.isArray(product.attributes) ? product.attributes : []
  const requiredAttrs = attrIds
    .map(id => attributes.find(a => a.id === id))
    .filter(Boolean)

  const [step, setStep] = useState(0)
  const [selections, setSelections] = useState({})

  const current = requiredAttrs[step]
  const isLast = step === requiredAttrs.length - 1

  const handleSelect = (val) => {
    const next = { ...selections, [current.id]: val }
    setSelections(next)
    if (isLast) {
      onConfirm(next)
    } else {
      setStep(s => s + 1)
    }
  }

  if (!current) {
    // No attributes configured — just add directly
    onConfirm({})
    return null
  }

  return (
    <Modal
      title={`${product.brandName}${product.flavour ? ` — ${product.flavour}` : ''}`}
      onClose={onClose}
      maxWidth="400px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

        {/* Step indicator */}
        {requiredAttrs.length > 1 && (
          <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
            {requiredAttrs.map((a, i) => (
              <div key={a.id} style={{
                width: 8, height: 8, borderRadius: '50%',
                background: i <= step ? 'var(--accent)' : 'var(--bg-tertiary)',
                border: `2px solid ${i <= step ? 'var(--accent)' : 'var(--border)'}`,
                transition: 'all 0.15s',
              }} />
            ))}
          </div>
        )}

        {/* Attribute prompt */}
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>
            Select {current.name}
          </div>
        </div>

        {/* Value buttons — big tap targets for counter use */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {current.values.map(val => (
            <button
              key={val}
              onClick={() => handleSelect(val)}
              style={{
                width: '100%', padding: '16px',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--border)',
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                cursor: 'pointer', transition: 'all 0.12s',
                fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700,
                letterSpacing: '0.04em',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--accent-glow)'; e.currentTarget.style.color = 'var(--accent-text)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-card)'; e.currentTarget.style.color = 'var(--text-primary)' }}
            >
              <span>{val}</span>
              <span style={{ fontSize: '1.2rem', opacity: 0.4 }}>›</span>
            </button>
          ))}
        </div>

        {/* Back button if on a later step */}
        {step > 0 && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setStep(s => s - 1)}
            style={{ alignSelf: 'center' }}
          >
            ← Back
          </button>
        )}
      </div>
    </Modal>
  )
}