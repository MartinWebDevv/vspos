import { useState, useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import Modal from '../shared/Modal'

export default function ImportProducts({ toStoreId, onClose, onDone }) {
  const { stores, products, categories, importProducts } = useApp()

  const [fromStoreId, setFromStoreId] = useState('')
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [selectAll, setSelectAll] = useState(true)
  const [search, setSearch] = useState('')
  const [done, setDone] = useState(false)
  const [importedCount, setImportedCount] = useState(0)

  const otherStores = stores.filter(s => s.id !== toStoreId)

  const sourceProducts = useMemo(() => {
    if (!fromStoreId) return []
    return products.filter(p => p.storeId === fromStoreId)
  }, [fromStoreId, products])

  const filtered = useMemo(() => {
    const term = search.toLowerCase()
    return sourceProducts.filter(p =>
      !term || p.brandName?.toLowerCase().includes(term) || (p.flavour || '').toLowerCase().includes(term)
    )
  }, [sourceProducts, search])

  const toggleProduct = (id) => {
    setSelectedIds(prev => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next })
  }

  const handleImport = () => {
    const ids = selectAll ? null : [...selectedIds]
    const count = importProducts(fromStoreId, toStoreId, ids)
    setImportedCount(count); setDone(true); onDone?.()
  }

  const canImport = fromStoreId && (selectAll || selectedIds.size > 0)

  if (done) {
    return (
      <Modal title="Import Complete" onClose={onClose} maxWidth="400px">
        <div style={{ textAlign: 'center', padding: '16px 0 8px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '12px' }}>✅</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)', marginBottom: '8px' }}>
            {importedCount} Products Imported
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '24px' }}>
            Products added to this store. Stock starts at 0 — adjust as needed.
          </p>
          <button className="btn btn-primary" onClick={onClose}>Done</button>
        </div>
      </Modal>
    )
  }

  return (
    <Modal title="Import from Another Store" onClose={onClose} maxWidth="560px">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label className="input-label">Import From</label>
          <select className="select" value={fromStoreId} onChange={e => { setFromStoreId(e.target.value); setSelectedIds(new Set()); setSelectAll(true) }}>
            <option value="">— Choose a store —</option>
            {otherStores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        {fromStoreId && sourceProducts.length === 0 && (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            No products in that store yet.
          </div>
        )}

        {fromStoreId && sourceProducts.length > 0 && (
          <>
            <div style={{ display: 'flex', gap: '8px', padding: '4px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              {[true, false].map(all => (
                <button key={String(all)} onClick={() => { setSelectAll(all); setSelectedIds(new Set()) }} style={{
                  flex: 1, padding: '8px', borderRadius: 'var(--radius-sm)', border: 'none',
                  background: selectAll === all ? 'var(--accent)' : 'transparent',
                  color: selectAll === all ? 'var(--text-inverse)' : 'var(--text-secondary)',
                  fontFamily: 'var(--font-display)', fontSize: '0.78rem', fontWeight: 700,
                  letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', transition: 'all 0.15s',
                }}>
                  {all ? `Import All (${sourceProducts.length})` : 'Select Products'}
                </button>
              ))}
            </div>

            {!selectAll && (
              <>
                <input className="input" placeholder="Search brand or flavour..." value={search} onChange={e => setSearch(e.target.value)} />
                <div style={{ maxHeight: '280px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)' }}>
                  {filtered.length === 0 ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No products match</div>
                  ) : filtered.map((p, i) => {
                    const checked = selectedIds.has(p.id)
                    const cat = categories.find(c => c.id === p.categoryId)
                    return (
                      <div key={p.id} onClick={() => toggleProduct(p.id)} style={{
                        display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 14px',
                        borderBottom: i < filtered.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                        cursor: 'pointer', background: checked ? 'var(--accent-glow)' : 'transparent', transition: 'background 0.15s',
                      }}>
                        <div style={{ width: 16, height: 16, borderRadius: '3px', flexShrink: 0, border: `2px solid ${checked ? 'var(--accent)' : 'var(--border)'}`, background: checked ? 'var(--accent)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '0.65rem' }}>
                          {checked && '✓'}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ color: 'var(--text-primary)', fontSize: '0.88rem', fontWeight: 500 }}>
                            {p.brandName}{p.flavour ? ` — ${p.flavour}` : ''}
                          </div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>{cat?.name || 'Uncategorised'}</div>
                        </div>
                        <div style={{ color: 'var(--accent-text)', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.88rem' }}>${p.price?.toFixed(2)}</div>
                      </div>
                    )
                  })}
                </div>
                {selectedIds.size > 0 && <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', textAlign: 'right' }}>{selectedIds.size} selected</p>}
              </>
            )}
          </>
        )}

        <div style={{ padding: '10px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          ℹ️ Each store's catalogue is independent after import. Stock starts at 0.
        </div>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleImport} disabled={!canImport} style={{ opacity: canImport ? 1 : 0.5 }}>
            Import {selectAll ? `All ${sourceProducts.length}` : selectedIds.size > 0 ? selectedIds.size : ''} Products →
          </button>
        </div>
      </div>
    </Modal>
  )
}