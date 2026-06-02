import { useState, useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import Confirm from '../shared/Confirm'
import Modal from '../shared/Modal'

const MODES = ['Per Product', 'By Category', 'Full Store']

export default function StockCount() {
  const { products, categories, getStock, addStockCount, updateData, data, currentStoreId, currentStore, stockCounts } = useApp()
  const [activeTab, setActiveTab] = useState('count') // 'count' | 'history'
  const [selectedRecord, setSelectedRecord] = useState(null)

  const [mode, setMode] = useState('Per Product')
  const [filterCatId, setFilterCatId] = useState('all')
  const [search, setSearch] = useState('')
  const [counts, setCounts] = useState({}) // { productId: string inputValue }
  const [staffName, setStaffName] = useState('')
  const [note, setNote] = useState('')
  const [showConfirm, setShowConfirm] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [nameError, setNameError] = useState('')

  const storeProducts = useMemo(() =>
    products.filter(p => {
      if (p.storeId !== currentStoreId) return false
      const cat = categories.find(c => c.id === p.categoryId)
      if (cat?.isBundle) return false
      return true
    }),
    [products, categories, currentStoreId]
  )

  const filtered = useMemo(() => {
    return storeProducts.filter(p => {
      const matchCat = filterCatId === 'all' || p.categoryId === filterCatId
      const term = search.toLowerCase()
      const matchSearch = !term || p.brandName?.toLowerCase().includes(term) || (p.flavour || '').toLowerCase().includes(term)
      return matchCat && matchSearch
    })
  }, [storeProducts, filterCatId, search])

  const changedItems = useMemo(() => {
    return filtered.filter(p => counts[p.id] !== undefined && counts[p.id] !== '')
      .map(p => {
        const systemCount = getStock(currentStoreId, p.id)
        const physical = parseInt(counts[p.id])
        const diff = physical - systemCount
        return { ...p, systemCount, physical, diff }
      })
  }, [filtered, counts, getStock, currentStoreId])

  const handleSubmit = () => {
    if (!staffName.trim()) { setNameError('Staff name is required'); return }
    setNameError('')

    // Save stock count record
    const record = {
      id: crypto.randomUUID(),
      storeId: currentStoreId,
      storeName: currentStore?.name,
      mode,
      staffName: staffName.trim(),
      note: note.trim(),
      date: new Date().toISOString(),
      items: changedItems.map(i => ({
        productId: i.id,
        brandName: i.brandName,
        flavour: i.flavour,
        systemCount: i.systemCount,
        physical: i.physical,
        diff: i.diff,
      }))
    }
    addStockCount(record)

    // Batch all inventory updates into one call — avoids stale state bug where
    // each setStock call overwrites the previous one with the same snapshot
    const newInventory = { ...data.inventory }
    changedItems.forEach(item => {
      newInventory[`${currentStoreId}_${item.id}`] = Math.max(0, item.physical)
    })
    updateData({ inventory: newInventory })

    setCounts({})
    setSubmitted(true)
    setShowConfirm(false)
  }

  const resetForm = () => {
    setCounts({})
    setStaffName('')
    setNote('')
    setSubmitted(false)
    setSearch('')
  }

  if (submitted) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center', padding: '40px', gap: '16px' }}>
        <div style={{ fontSize: '3.5rem' }}>✅</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)' }}>
          Stock Count Saved
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', maxWidth: '320px', lineHeight: 1.6 }}>
          {changedItems.length === 0 ? 'No changes recorded.' : `${changedItems.length} product${changedItems.length !== 1 ? 's' : ''} updated. Inventory has been adjusted.`}
        </p>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-secondary" onClick={() => { resetForm(); setActiveTab('history') }}>View History</button>
          <button className="btn btn-primary" onClick={resetForm}>New Count</button>
        </div>
      </div>
    )
  }

  // History tab
  const storeHistory = [...(stockCounts || [])]
    .filter(r => r.storeId === currentStoreId)
    .sort((a, b) => new Date(b.date) - new Date(a.date))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Tab bar */}
      <div style={{ display: 'flex', padding: '0 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        {[{ id: 'count', label: '🔢 New Count' }, { id: 'history', label: `📋 History${storeHistory.length > 0 ? ` (${storeHistory.length})` : ''}` }].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
            padding: '12px 16px', border: 'none', background: 'none', cursor: 'pointer',
            fontFamily: 'var(--font-display)', fontSize: '0.78rem', fontWeight: 700,
            letterSpacing: '0.06em', textTransform: 'uppercase',
            color: activeTab === tab.id ? 'var(--accent-text)' : 'var(--text-muted)',
            borderBottom: `2px solid ${activeTab === tab.id ? 'var(--accent)' : 'transparent'}`,
            transition: 'all 0.15s',
          }}>{tab.label}</button>
        ))}
      </div>

      {activeTab === 'history' ? (
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
          <div style={{ maxWidth: '720px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {storeHistory.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '10px', opacity: 0.4 }}>📋</div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '6px' }}>No Counts Yet</div>
                <div style={{ fontSize: '0.85rem' }}>Complete a stock count and it will appear here.</div>
              </div>
            ) : storeHistory.map(record => {
              const discrepancies = record.items?.filter(i => i.diff !== 0) || []
              const surplus = discrepancies.filter(i => i.diff > 0).length
              const shortage = discrepancies.filter(i => i.diff < 0).length
              return (
                <div key={record.id} onClick={() => setSelectedRecord(record)} style={{
                  padding: '14px 16px', background: 'var(--bg-card)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-lg)', cursor: 'pointer', transition: 'all 0.15s',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px',
                }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--bg-hover)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-card)' }}
                >
                  <div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
                      {new Date(record.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {record.mode} · by {record.staffName}
                      {record.note && <span style={{ marginLeft: '8px', fontStyle: 'italic' }}>· {record.note}</span>}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexShrink: 0 }}>
                    {surplus > 0 && <span className="badge badge-success" style={{ fontSize: '0.65rem' }}>+{surplus} surplus</span>}
                    {shortage > 0 && <span className="badge badge-danger" style={{ fontSize: '0.65rem' }}>-{shortage} shortage</span>}
                    {discrepancies.length === 0 && <span className="badge badge-success" style={{ fontSize: '0.65rem' }}>✓ Perfect</span>}
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>›</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
    <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

      {/* ── LEFT: Product list ───────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Mode + filters */}
        <div style={{ padding: '12px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* Mode selector */}
          <div style={{ display: 'flex', gap: '6px' }}>
            {MODES.map(m => (
              <button key={m} onClick={() => { setMode(m); setCounts({}); setFilterCatId('all') }} style={{
                padding: '6px 14px', borderRadius: '100px',
                border: `1px solid ${mode === m ? 'var(--accent)' : 'var(--border)'}`,
                background: mode === m ? 'var(--accent)' : 'var(--bg-tertiary)',
                color: mode === m ? 'var(--text-inverse)' : 'var(--text-secondary)',
                fontFamily: 'var(--font-display)', fontSize: '0.75rem', fontWeight: 600,
                letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', transition: 'all 0.15s',
              }}>{m}</button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}>🔍</span>
              <input className="input" style={{ paddingLeft: '36px' }} placeholder="Search brand or flavour..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            {mode === 'By Category' && (
              <select className="select" style={{ width: '180px' }} value={filterCatId} onChange={e => setFilterCatId(e.target.value)}>
                <option value="all">All Categories</option>
                {categories.filter(c => !c.isBundle).map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Product rows */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {filtered.length === 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              No products found.
            </div>
          ) : (
            <>
              {/* Header */}
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 80px 80px 120px', padding: '8px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0 }}>
                {['Product', 'System', 'Diff', 'Physical Count'].map((h, i) => (
                  <div key={i} style={{ fontFamily: 'var(--font-display)', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', textAlign: i > 0 ? 'center' : 'left' }}>{h}</div>
                ))}
              </div>

              {filtered.map((p, i) => {
                const systemCount = getStock(currentStoreId, p.id)
                const inputVal = counts[p.id] ?? ''
                const physical = inputVal !== '' ? parseInt(inputVal) : null
                const diff = physical !== null ? physical - systemCount : null
                const hasChange = diff !== null && diff !== 0

                return (
                  <div key={p.id} style={{
                    display: 'grid', gridTemplateColumns: '2fr 80px 80px 120px',
                    padding: '9px 16px', alignItems: 'center',
                    background: hasChange ? (diff < 0 ? 'rgba(239,68,68,0.04)' : 'rgba(34,197,94,0.04)') : i % 2 === 0 ? 'var(--bg-primary)' : 'var(--bg-card)',
                    borderBottom: '1px solid var(--border-subtle)',
                    borderLeft: `3px solid ${hasChange ? (diff < 0 ? 'var(--danger)' : 'var(--success)') : 'transparent'}`,
                    transition: 'background 0.15s',
                  }}>
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                        {p.brandName}
                        {p.flavour && <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}> — {p.flavour}</span>}
                        {p.variantLabel && <VariantTag label={p.variantLabel} />}
                      </div>
                      {p.unitsPerBox > 1 && <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '1px' }}>{p.unitsPerBox} units/box</div>}
                    </div>
                    <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                      {systemCount}
                    </div>
                    <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', color: diff === null ? 'var(--text-muted)' : diff < 0 ? 'var(--danger)' : diff > 0 ? 'var(--success)' : 'var(--text-muted)' }}>
                      {diff === null ? '—' : diff > 0 ? `+${diff}` : diff}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                      <input
                        type="number" min="0"
                        placeholder="Count..."
                        value={inputVal}
                        onChange={e => setCounts(prev => ({ ...prev, [p.id]: e.target.value }))}
                        style={{
                          width: '90px', padding: '6px 10px', textAlign: 'center',
                          borderRadius: 'var(--radius-md)', border: `1px solid ${hasChange ? (diff < 0 ? 'var(--danger)' : 'var(--success)') : 'var(--border)'}`,
                          background: 'var(--bg-secondary)', color: 'var(--text-primary)',
                          fontFamily: 'var(--font-display)', fontSize: '0.95rem', fontWeight: 700,
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </>
          )}
        </div>
      </div>

      {/* ── RIGHT: Summary panel ─────────────────────── */}
      <div style={{ width: '280px', minWidth: '280px', borderLeft: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--bg-secondary)', overflow: 'hidden' }}>

        <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.85rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-primary)' }}>
            Count Summary
          </div>
          {currentStore && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>📍 {currentStore.name}</div>}
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '12px' }}>
          {changedItems.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem', textAlign: 'center', padding: '24px 12px' }}>
              Enter physical counts on the left to see discrepancies here.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {changedItems.map(item => (
                <div key={item.id} style={{
                  padding: '10px 12px', borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-card)', border: `1px solid ${item.diff < 0 ? 'var(--danger)' : 'var(--success)'}`,
                }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '4px' }}>
                    {item.brandName}{item.flavour ? ` — ${item.flavour}` : ''}
                    {item.variantLabel && <VariantTag label={item.variantLabel} />}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      System: {item.systemCount} → Physical: {item.physical}
                    </span>
                    <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '0.9rem', color: item.diff < 0 ? 'var(--danger)' : 'var(--success)' }}>
                      {item.diff > 0 ? `+${item.diff}` : item.diff}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Submit form */}
        <div style={{ padding: '12px', borderTop: '1px solid var(--border)', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div>
            <label className="input-label">Counted By *</label>
            <input
              className="input"
              placeholder="Your name"
              value={staffName}
              onChange={e => { setStaffName(e.target.value); setNameError('') }}
              style={{ fontSize: '0.88rem' }}
            />
            {nameError && <p style={{ color: 'var(--danger)', fontSize: '0.75rem', marginTop: '4px' }}>{nameError}</p>}
          </div>
          <div>
            <label className="input-label">Note <span style={{ color: 'var(--text-muted)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span></label>
            <input className="input" placeholder="e.g. Monthly audit" value={note} onChange={e => setNote(e.target.value)} style={{ fontSize: '0.88rem' }} />
          </div>
          <div style={{ padding: '8px 10px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            📅 {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })} (auto)
          </div>
          <button
            className="btn btn-primary"
            onClick={() => {
              if (!staffName.trim()) { setNameError('Staff name is required'); return }
              setShowConfirm(true)
            }}
            disabled={changedItems.length === 0}
            style={{ opacity: changedItems.length === 0 ? 0.5 : 1 }}
          >
            Submit Count ({changedItems.length})
          </button>
          {changedItems.length === 0 && (
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'center' }}>Enter at least one physical count to submit</p>
          )}
        </div>
      </div>

      {showConfirm && (
        <Confirm
          title="Confirm Stock Count"
          message={`This will update inventory for ${changedItems.length} product${changedItems.length !== 1 ? 's' : ''} to match your physical counts. This cannot be undone.`}
          confirmLabel="Submit Count"
          onConfirm={handleSubmit}
          onCancel={() => setShowConfirm(false)}
        />
      )}
    </div>
      )} {/* end history/count tab */}

      {/* Stock count detail modal */}
      {selectedRecord && (
        <Modal
          title={`Stock Count — ${new Date(selectedRecord.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`}
          onClose={() => setSelectedRecord(null)}
          maxWidth="520px"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <span className="tag" style={{ fontSize: '0.72rem' }}>👤 {selectedRecord.staffName}</span>
              <span className="tag" style={{ fontSize: '0.72rem' }}>📋 {selectedRecord.mode}</span>
              {selectedRecord.note && <span className="tag" style={{ fontSize: '0.72rem' }}>📝 {selectedRecord.note}</span>}
            </div>
            {selectedRecord.items?.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No discrepancies recorded — all counts matched.</p>
            ) : (
              <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 70px 70px 70px', padding: '7px 12px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
                  {['Product', 'System', 'Physical', 'Diff'].map((h, i) => (
                    <div key={i} style={{ fontFamily: 'var(--font-display)', fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', textAlign: i > 0 ? 'center' : 'left' }}>{h}</div>
                  ))}
                </div>
                {selectedRecord.items?.map((item, i) => (
                  <div key={i} style={{
                    display: 'grid', gridTemplateColumns: '2fr 70px 70px 70px',
                    padding: '9px 12px', alignItems: 'center',
                    background: i % 2 === 0 ? 'var(--bg-primary)' : 'var(--bg-card)',
                    borderBottom: i < selectedRecord.items.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                    borderLeft: `3px solid ${item.diff < 0 ? 'var(--danger)' : item.diff > 0 ? 'var(--success)' : 'transparent'}`,
                  }}>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                      {item.brandName}{item.flavour ? ` — ${item.flavour}` : ''}
                      {item.variantLabel && <VariantTag label={item.variantLabel} />}
                    </div>
                    <div style={{ textAlign: 'center', fontSize: '0.88rem', color: 'var(--text-muted)' }}>{item.systemCount}</div>
                    <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text-primary)' }}>{item.physical}</div>
                    <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, color: item.diff < 0 ? 'var(--danger)' : item.diff > 0 ? 'var(--success)' : 'var(--text-muted)' }}>
                      {item.diff > 0 ? `+${item.diff}` : item.diff}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setSelectedRecord(null)}>Close</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
function VariantTag({ label }) {
  return (
    <span style={{
      display: "inline-block", marginLeft: "6px",
      fontSize: "0.65rem", padding: "1px 6px", borderRadius: "4px",
      background: "var(--accent-glow)", color: "var(--accent-text)",
      border: "1px solid var(--border-accent)", fontWeight: 700,
      verticalAlign: "middle",
    }}>{label}</span>
  )
}