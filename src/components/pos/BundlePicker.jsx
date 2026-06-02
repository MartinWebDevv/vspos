import { useState, useMemo } from 'react'
import Modal from '../shared/Modal'

export default function BundlePicker({ product, storeProducts, categories, getStock, currentStoreId, onConfirm, onClose }) {
  const allowedCatIds = product.bundleCategories || []
  const total = product.bundleCount || 2

  const [selected, setSelected] = useState([])
  const [filterCatId, setFilterCatId] = useState(allowedCatIds[0] || 'all')
  const [search, setSearch] = useState('')

  const allowedCats = categories.filter(c => allowedCatIds.includes(c.id))

  const eligible = useMemo(() => {
    return storeProducts.filter(p => {
      if (!allowedCatIds.includes(p.categoryId)) return false
      if (filterCatId !== 'all' && p.categoryId !== filterCatId) return false
      const term = search.toLowerCase()
      if (term && !p.brandName?.toLowerCase().includes(term) && !(p.flavour || '').toLowerCase().includes(term)) return false
      return true
    })
  }, [storeProducts, allowedCatIds, filterCatId, search])

  const addItem = (p) => {
    if (selected.length >= total) return
    setSelected(prev => [...prev, { productId: p.id, brandName: p.brandName, flavour: p.flavour, price: p.price }])
  }

  const removeItem = (idx) => setSelected(prev => prev.filter((_, i) => i !== idx))

  const remaining = total - selected.length
  const ready = selected.length === total

  return (
    <Modal title={`Build Bundle — ${product.brandName}`} onClose={onClose} maxWidth="560px">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>

        {/* Progress */}
        <div style={{ padding: '10px 14px', background: 'var(--accent-glow)', border: '1px solid var(--accent)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.82rem', fontWeight: 700, letterSpacing: '0.06em', color: 'var(--accent-text)' }}>
            {ready ? '✓ Bundle Complete' : `Select ${remaining} more item${remaining !== 1 ? 's' : ''}`}
          </span>
          <div style={{ display: 'flex', gap: '4px' }}>
            {Array.from({ length: total }).map((_, i) => (
              <div key={i} style={{ width: 10, height: 10, borderRadius: '50%', background: i < selected.length ? 'var(--accent)' : 'var(--bg-tertiary)', border: '1px solid var(--accent)', transition: 'background 0.15s' }} />
            ))}
          </div>
        </div>

        {/* Selected items */}
        {selected.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {selected.map((s, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 10px', background: 'var(--bg-card)', border: '1px solid var(--success)', borderRadius: 'var(--radius-md)' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--success)', fontWeight: 700, flexShrink: 0 }}>#{i + 1}</span>
                <span style={{ flex: 1, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                  {s.brandName}{s.flavour ? ` — ${s.flavour}` : ''}
                </span>
                <button onClick={() => removeItem(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '1rem' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                >✕</button>
              </div>
            ))}
          </div>
        )}

        {/* Search + category filter */}
        {!ready && (
          <>
            <input className="input" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
            {allowedCats.length > 1 && (
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[{ id: 'all', name: 'All' }, ...allowedCats].map(cat => {
                  const active = filterCatId === cat.id
                  return (
                    <button key={cat.id} onClick={() => setFilterCatId(cat.id)} style={{
                      padding: '4px 12px', borderRadius: '100px',
                      border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                      background: active ? 'var(--accent)' : 'var(--bg-secondary)',
                      color: active ? 'var(--text-inverse)' : 'var(--text-secondary)',
                      fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 600,
                      letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer',
                    }}>{cat.name}</button>
                  )
                })}
              </div>
            )}

            <div style={{ maxHeight: '280px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {eligible.length === 0 ? (
                <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No products match</div>
              ) : eligible.map(p => {
                const stock = getStock(currentStoreId, p.id)
                const outOfStock = stock <= 0
                return (
                  <button key={p.id} onClick={() => !outOfStock && addItem(p)} disabled={outOfStock} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '10px 12px', borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border)', background: 'var(--bg-card)',
                    cursor: outOfStock ? 'not-allowed' : 'pointer', opacity: outOfStock ? 0.5 : 1,
                    textAlign: 'left', transition: 'all 0.15s',
                  }}
                    onMouseEnter={e => { if (!outOfStock) { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--accent-glow)' } }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-card)' }}
                  >
                    <span style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                      {p.brandName}{p.flavour ? ` — ${p.flavour}` : ''}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                      <span style={{ fontSize: '0.72rem', color: outOfStock ? 'var(--danger)' : 'var(--text-muted)' }}>
                        {outOfStock ? 'Out of stock' : `${stock} left`}
                      </span>
                      <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.85rem', color: 'var(--accent-text)' }}>
                        ${p.price?.toFixed(2)}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '8px', borderTop: '1px solid var(--border)' }}>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => onConfirm(selected)} disabled={!ready} style={{ opacity: ready ? 1 : 0.5 }}>
            Add Bundle — ${product.price?.toFixed(2)}
          </button>
        </div>
      </div>
    </Modal>
  )
}