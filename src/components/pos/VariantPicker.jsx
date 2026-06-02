import Modal from '../shared/Modal'

// Shows when staff tap a tile that has multiple variant products
// (e.g. Blueberry Lemon in 0mg, 3mg, 6mg)
// Each variant is a separate product with its own live stock count
export default function VariantPicker({ flavour, brandName, variants, getStock, currentStoreId, onSelect, onClose }) {

  const allOutOfStock = variants.every(v => getStock(currentStoreId, v.id) <= 0)

  return (
    <Modal
      title={`${brandName}${flavour ? ` — ${flavour}` : ''}`}
      onClose={onClose}
      maxWidth="380px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>

        <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '4px' }}>
          Select Variant
        </div>

        {variants.map(v => {
          const stock = getStock(currentStoreId, v.id)
          const outOfStock = stock <= 0
          const lowStock = v.minStock > 0 && stock <= v.minStock && !outOfStock

          return (
            <button
              key={v.id}
              onClick={() => !outOfStock && onSelect(v)}
              disabled={outOfStock}
              style={{
                width: '100%',
                padding: '14px 16px',
                borderRadius: 'var(--radius-lg)',
                border: `1px solid ${outOfStock ? 'var(--border)' : lowStock ? 'var(--warning)' : 'var(--border)'}`,
                background: outOfStock ? 'var(--bg-secondary)' : 'var(--bg-card)',
                cursor: outOfStock ? 'not-allowed' : 'pointer',
                opacity: outOfStock ? 0.5 : 1,
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                transition: 'all 0.12s',
                textAlign: 'left',
              }}
              onMouseEnter={e => { if (!outOfStock) { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--accent-glow)' } }}
              onMouseLeave={e => { if (!outOfStock) { e.currentTarget.style.borderColor = lowStock ? 'var(--warning)' : 'var(--border)'; e.currentTarget.style.background = 'var(--bg-card)' } }}
            >
              <div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: '12px' }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, color: outOfStock ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                  {v.variantLabel}
                </span>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.88rem', color: 'var(--accent-text)' }}>
                  ${v.price?.toFixed(2)}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                {/* Live stock count */}
                <span style={{
                  fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.82rem',
                  color: outOfStock ? 'var(--danger)' : lowStock ? 'var(--warning)' : 'var(--success)',
                }}>
                  {outOfStock ? 'Out' : `${stock} left`}
                </span>
                {/* Stock indicator dot */}
                <div style={{
                  width: 8, height: 8, borderRadius: '50%',
                  background: outOfStock ? 'var(--danger)' : lowStock ? 'var(--warning)' : 'var(--success)',
                }} />
                {!outOfStock && <span style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>›</span>}
              </div>
            </button>
          )
        })}

        {allOutOfStock && (
          <p style={{ textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-muted)', padding: '8px 0' }}>
            All variants are currently out of stock.
          </p>
        )}
      </div>
    </Modal>
  )
}