import { useMemo, useState } from 'react'
import { useApp } from '../../context/AppContext'
import { getWeekLabel } from '../../constants'

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000

export default function LowStock() {
  const { products, categories, getStock, currentStoreId, currentUser, stores, orders, orderReports, addOrderReport, updateOrderReport, settings } = useApp()
  const [activeTab, setActiveTab] = useState('low') // 'low' | 'slow'
  const isAdmin = currentUser?.role === 'admin'
  const isManager = currentUser?.role === 'manager'
  const isOrderer = currentUser?.role === 'orderer'
  const canGenerate = isAdmin || isManager

  // Only admin and orderer see all stores
  // Managers and employees see their own store only
  const targetStores = (isAdmin || isOrderer) ? stores : stores.filter(s => s.id === currentStoreId)

  // Slow-moving: in stock but not sold in 30 days
  const slowMovingData = useMemo(() => {
    const thirtyDaysAgo = new Date(Date.now() - THIRTY_DAYS)
    return targetStores.map(store => {
      const recentSoldIds = new Set(
        orders
          .filter(o => o.storeId === store.id && !o.refunded && new Date(o.createdAt) >= thirtyDaysAgo)
          .flatMap(o => o.items?.map(i => i.productId) || [])
      )
      const slow = products
        .filter(p => {
          if (p.storeId !== store.id) return false
          const cat = categories.find(c => c.id === p.categoryId)
          if (cat?.isBundle) return false
          const stock = getStock(store.id, p.id)
          return stock > 0 && !recentSoldIds.has(p.id)
        })
        .map(p => ({ ...p, stock: getStock(store.id, p.id) }))
        .sort((a, b) => b.stock - a.stock)
      return { store, slow }
    })
  }, [targetStores, products, categories, orders, getStock])

  const weekLabel = useMemo(() => getWeekLabel(), [])

  const currentDraft = orderReports.find(r => r.weekLabel === weekLabel && !r.submitted)
  const currentSubmitted = orderReports.find(r => r.weekLabel === weekLabel && r.submitted)

  const storeData = useMemo(() => {
    return targetStores.map(store => {
      const storeProducts = products.filter(p => p.storeId === store.id)
      const items = storeProducts.map(p => {
        const cat = categories.find(c => c.id === p.categoryId)
        if (cat?.isBundle) return null
        const stock = getStock(store.id, p.id)
        const urgent = p.minStock > 0 && stock <= p.minStock
        const topup = !urgent && p.targetStock > 0 && stock < p.targetStock
        if (!urgent && !topup) return null
        const unitsNeeded = p.targetStock - stock
        const boxesNeeded = p.unitsPerBox > 1 ? Math.ceil(unitsNeeded / p.unitsPerBox) : null
        return { ...p, stock, urgent, topup, unitsNeeded, boxesNeeded }
      }).filter(Boolean)

      const urgent = items.filter(i => i.urgent)
      const topup = items.filter(i => i.topup)
      return { store, urgent, topup, total: items.length, allItems: items }
    })
  }, [targetStores, products, categories, getStock])

  const totalUrgent = storeData.reduce((s, d) => s + d.urgent.length, 0)
  const totalTopup = storeData.reduce((s, d) => s + d.topup.length, 0)

  const handleGenerate = () => {
    // Always creates a fresh draft from current live stock
    // If a submitted report exists this week, creates a new draft alongside it
    // If a draft exists, refreshes it with latest stock levels
    const existingForUpdate = currentDraft // only update existing draft, not submitted
    const report = {
      id: existingForUpdate?.id || crypto.randomUUID(),
      weekLabel,
      generatedAt: new Date().toISOString(),
      generatedBy: currentUser?.name,
      submitted: false,
      statuses: {},
      partialQty: {},
      notes: {},
      trackingNumbers: existingForUpdate?.trackingNumbers || [],
      stores: storeData.map(d => ({
        storeId: d.store.id,
        storeName: d.store.name,
        items: [
          ...d.urgent.map(p => ({
            productId: p.id,
            brandName: p.brandName,
            flavour: p.flavour,
            variantLabel: p.variantLabel || null,
            unitsOrdered: p.unitsNeeded,
            boxesOrdered: p.boxesNeeded,
            urgent: true,
          })),
          ...d.topup.map(p => ({
            productId: p.id,
            brandName: p.brandName,
            flavour: p.flavour,
            variantLabel: p.variantLabel || null,
            unitsOrdered: p.unitsNeeded,
            boxesOrdered: p.boxesNeeded,
            urgent: false,
          })),
        ]
      }))
    }
    if (existingForUpdate) updateOrderReport(existingForUpdate.id, report)
    else addOrderReport(report)
  }

  const totalSlowMoving = slowMovingData.reduce((s, d) => s + d.slow.length, 0)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

      {/* Tab bar */}
      <div style={{ display: 'flex', padding: '0 20px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        {[
          { id: 'low', label: `🔔 Low Stock${totalUrgent > 0 ? ` (${totalUrgent} urgent)` : ''}` },
          { id: 'slow', label: `🐌 Slow Moving${totalSlowMoving > 0 ? ` (${totalSlowMoving})` : ''}` },
        ].map(tab => (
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

      {activeTab === 'slow' ? (
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
          <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ padding: '12px 14px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              Products currently <strong>in stock</strong> with <strong>zero sales in the last 30 days</strong>. Consider marking these down or discontinuing.
            </div>
            {slowMovingData.every(d => d.slow.length === 0) ? (
              <div style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '12px' }}>🎉</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '6px' }}>Everything's Moving</div>
                <div style={{ fontSize: '0.85rem' }}>All in-stock products have had at least one sale in the last 30 days.</div>
              </div>
            ) : slowMovingData.map(({ store, slow }) => {
              if (slow.length === 0) return null
              return (
                <div key={store.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
                  <div style={{ padding: '10px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>📍 {store.name}</span>
                    <span className="badge badge-warning" style={{ fontSize: '0.65rem' }}>{slow.length} products</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 70px', padding: '7px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
                    {['Product', 'In Stock'].map((h, i) => (
                      <div key={i} style={{ fontFamily: 'var(--font-display)', fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', textAlign: i > 0 ? 'center' : 'left' }}>{h}</div>
                    ))}
                  </div>
                  {slow.map((p, i) => (
                    <div key={p.id} style={{
                      display: 'grid', gridTemplateColumns: '2fr 70px',
                      padding: '10px 16px', alignItems: 'center',
                      background: i % 2 === 0 ? 'var(--bg-primary)' : 'var(--bg-card)',
                      borderBottom: '1px solid var(--border-subtle)',
                      borderLeft: '3px solid var(--warning)',
                    }}>
                      <div style={{ fontSize: '0.88rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                        {p.brandName}
                        {p.flavour && <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}> — {p.flavour}</span>}
                        {p.variantLabel && <VariantTag label={p.variantLabel} />}
                      </div>
                      <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1rem', color: 'var(--warning)' }}>{p.stock}</div>
                    </div>
                  ))}
                </div>
              )
            })}
          </div>
        </div>
      ) : (
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>

        {/* Summary bar */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
          <SummaryCard label="Urgent Items" value={totalUrgent} color="var(--danger)" icon="🔴" />
          <SummaryCard label="Top-Up Items" value={totalTopup} color="var(--warning)" icon="🟡" />
          <SummaryCard label="Stores Affected" value={storeData.filter(d => d.total > 0).length} color="var(--text-secondary)" icon="📍" />
        </div>

        {/* Generate order list — always visible to admin/manager */}
        {canGenerate && (
          <div style={{
            padding: '14px 16px',
            background: 'var(--bg-card)',
            border: `1px solid ${currentDraft ? 'var(--accent)' : currentSubmitted ? 'var(--success)' : 'var(--border)'}`,
            borderRadius: 'var(--radius-lg)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px',
          }}>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.82rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)', marginBottom: '3px' }}>
                Order List for Orderer
              </div>
              {currentSubmitted ? (
                <div style={{ fontSize: '0.78rem', color: 'var(--success)' }}>
                  ✓ Submitted by orderer {new Date(currentSubmitted.submittedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} — you can still generate a new list if needed
                </div>
              ) : currentDraft ? (
                <div style={{ fontSize: '0.78rem', color: 'var(--accent-text)' }}>
                  📋 Draft sent {new Date(currentDraft.generatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} by {currentDraft.generatedBy} — orderer can see it now
                </div>
              ) : (
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Push the current low stock list to the orderer for {weekLabel}
                </div>
              )}
            </div>
            <button
              className="btn btn-primary btn-sm"
              onClick={handleGenerate}
              style={{ flexShrink: 0 }}
            >
              {currentDraft || currentSubmitted ? '🔄 Refresh List' : '📤 Generate Order List'}
            </button>
          </div>
        )}

        {storeData.every(d => d.total === 0) ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '3rem', marginBottom: '12px' }}>✅</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '6px' }}>All Stock Levels Healthy</div>
            <div style={{ fontSize: '0.85rem' }}>No items are below minimum or top-up thresholds.</div>
          </div>
        ) : storeData.map(({ store, urgent, topup }) => {
          if (urgent.length === 0 && topup.length === 0) return null
          return (
            <div key={store.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.88rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)' }}>
                  📍 {store.name}
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {urgent.length > 0 && <span className="badge badge-danger">{urgent.length} urgent</span>}
                  {topup.length > 0 && <span className="badge badge-warning">{topup.length} top-up</span>}
                </div>
              </div>
              {urgent.length > 0 && (
                <div>
                  <SectionHeader label="🔴 Below Minimum — Order Now" color="var(--danger)" bg="var(--danger-bg)" />
                  <StockTable items={urgent} />
                </div>
              )}
              {topup.length > 0 && (
                <div>
                  <SectionHeader label="🟡 Top-Up — Above Minimum, Below Target" color="var(--warning)" bg="var(--warning-bg)" />
                  <StockTable items={topup} />
                </div>
              )}
            </div>
          )
        })}
      </div>
      </div>
      )} {/* end low/slow tab */}
    </div>
  )
}

function VariantTag({ label }) {
  return (
    <span style={{
      display: 'inline-block', marginLeft: '6px',
      fontSize: '0.65rem', padding: '1px 6px', borderRadius: '4px',
      background: 'var(--accent-glow)', color: 'var(--accent-text)',
      border: '1px solid var(--border-accent)', fontWeight: 700,
      verticalAlign: 'middle',
    }}>{label}</span>
  )
}

function SummaryCard({ label, value, color, icon }) {
  return (
    <div style={{ padding: '16px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', gap: '14px' }}>
      <span style={{ fontSize: '1.8rem' }}>{icon}</span>
      <div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 800, color, lineHeight: 1 }}>{value}</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginTop: '2px' }}>{label}</div>
      </div>
    </div>
  )
}

function SectionHeader({ label, color, bg }) {
  return (
    <div style={{ padding: '7px 16px', background: bg, borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
      <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color }}>{label}</span>
    </div>
  )
}

function StockTable({ items }) {
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 70px 70px 70px 1fr', padding: '7px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
        {['Product', 'Stock', 'Min', 'Target', 'Order Needed'].map((h, i) => (
          <div key={i} style={{ fontFamily: 'var(--font-display)', fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', textAlign: i > 0 && i < 4 ? 'center' : 'left' }}>{h}</div>
        ))}
      </div>
      {items.map((item, i) => (
        <div key={item.id} style={{
          display: 'grid', gridTemplateColumns: '2fr 70px 70px 70px 1fr',
          padding: '10px 16px', alignItems: 'center',
          background: i % 2 === 0 ? 'var(--bg-primary)' : 'var(--bg-card)',
          borderBottom: '1px solid var(--border-subtle)',
          borderLeft: `3px solid ${item.urgent ? 'var(--danger)' : 'var(--warning)'}`,
        }}>
          <div>
            <div style={{ fontSize: '0.88rem', fontWeight: 500, color: 'var(--text-primary)' }}>
              {item.brandName}
              {item.flavour && <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}> — {item.flavour}</span>}{item.variantLabel && <VariantTag label={item.variantLabel} />}
            </div>
          </div>
          <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1rem', color: item.urgent ? 'var(--danger)' : 'var(--warning)' }}>{item.stock}</div>
          <div style={{ textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-muted)' }}>{item.minStock}</div>
          <div style={{ textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-muted)' }}>{item.targetStock}</div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {item.boxesNeeded
              ? <><strong style={{ color: 'var(--text-primary)' }}>{item.boxesNeeded} box{item.boxesNeeded !== 1 ? 'es' : ''}</strong> <span style={{ color: 'var(--text-muted)' }}>({item.unitsNeeded} units)</span></>
              : <strong style={{ color: 'var(--text-primary)' }}>{item.unitsNeeded} unit{item.unitsNeeded !== 1 ? 's' : ''}</strong>
            }
          </div>
        </div>
      ))}
    </div>
  )
}