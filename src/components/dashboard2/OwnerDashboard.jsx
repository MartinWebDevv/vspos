import { useMemo } from 'react'
import { useApp } from '../../context/AppContext'

export default function OwnerDashboard() {
  const { stores, orders, products, categories, getStock, inventory, data } = useApp()
  const today = new Date().toDateString()

  const storeStats = useMemo(() => {
    return stores.map(store => {
      const todayOrders = orders.filter(o =>
        o.storeId === store.id && o.date === today && !o.archived && !o.refunded && !o.isOffBook
      )
      const offBookOrders = orders.filter(o =>
        o.storeId === store.id && o.date === today && !o.archived && !o.refunded && o.isOffBook
      )
      const storeProducts = products.filter(p => p.storeId === store.id)
      const nonBundleProducts = storeProducts.filter(p => {
        const cat = categories.find(c => c.id === p.categoryId)
        return !cat?.isBundle
      })

      const cash = todayOrders.filter(o => o.paymentType === 'Cash').reduce((s, o) => s + (o.total || 0), 0)
      const card = todayOrders.filter(o => o.paymentType === 'Card').reduce((s, o) => s + (o.total || 0), 0)
      const total = todayOrders.reduce((s, o) => s + (o.total || 0), 0)
      const transactions = todayOrders.length
      const offBookTotal = offBookOrders.reduce((s, o) => s + (o.total || 0), 0)

      const urgentItems = nonBundleProducts.filter(p => p.minStock > 0 && getStock(store.id, p.id) <= p.minStock)
      const topupItems = nonBundleProducts.filter(p => {
        const stock = getStock(store.id, p.id)
        return p.minStock > 0 && p.targetStock > 0 && stock > p.minStock && stock < p.targetStock
      })

      // Top selling product today
      const productSales = {}
      todayOrders.forEach(o => {
        o.items?.forEach(item => {
          productSales[item.productId] = (productSales[item.productId] || 0) + item.qty
        })
      })
      const topProductId = Object.entries(productSales).sort((a, b) => b[1] - a[1])[0]?.[0]
      const topProduct = topProductId ? products.find(p => p.id === topProductId) : null

      return {
        store,
        cash, card, total, transactions, offBookTotal,
        urgentItems: urgentItems.length,
        topupItems: topupItems.length,
        totalProducts: storeProducts.length,
        topProduct,
      }
    })
  }, [stores, orders, products, categories, getStock, today])

  const grandTotals = useMemo(() => ({
    cash: storeStats.reduce((s, d) => s + d.cash, 0),
    card: storeStats.reduce((s, d) => s + d.card, 0),
    total: storeStats.reduce((s, d) => s + d.total, 0),
    transactions: storeStats.reduce((s, d) => s + d.transactions, 0),
    urgentItems: storeStats.reduce((s, d) => s + d.urgentItems, 0),
  }), [storeStats])

  const fmt = (n) => `$${(n || 0).toFixed(2)}`

  // Monthly archive summary for charts
  const monthlyArchives = data.monthlyArchives || []
  const now = new Date()
  const last6Months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1)
    return {
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString('en-US', { month: 'short' }),
    }
  })

  const monthlyTotals = last6Months.map(m => {
    const archivedTotal = stores.reduce((sum, store) => {
      const archive = monthlyArchives.find(a => a.monthKey === m.key && a.storeId === store.id)
      return sum + (archive?.days?.reduce((s, d) => s + (d.total || 0), 0) || 0)
    }, 0)
    // For the current month also add live unarchived orders
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    const isCurrentMonth = m.key === currentMonthKey
    const liveTotal = isCurrentMonth
      ? orders.filter(o => !o.archived && !o.refunded && !o.isOffBook && o.date && new Date(o.createdAt).toISOString().slice(0, 7) === currentMonthKey)
          .reduce((s, o) => s + (o.total || 0), 0)
      : 0
    return { ...m, total: archivedTotal + liveTotal, isCurrentMonth }
  })

  const maxMonthly = Math.max(...monthlyTotals.map(m => m.total), 1)

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '20px' }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)' }}>
              Owner Dashboard
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              {stores.length} Store{stores.length !== 1 ? 's' : ''}
            </div>
          </div>
        </div>

        <div style={{ height: '3px', background: 'linear-gradient(90deg, var(--accent), transparent)', borderRadius: '2px' }} />

        {/* Grand totals bar */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px' }}>
          <GrandStat label="Today's Revenue" value={fmt(grandTotals.total)} color="var(--accent-text)" large />
          <GrandStat label="Cash" value={fmt(grandTotals.cash)} color="var(--success)" />
          <GrandStat label="Card" value={fmt(grandTotals.card)} color="var(--info)" />
          <GrandStat label="Transactions" value={String(grandTotals.transactions)} color="var(--text-primary)" />
          <GrandStat label="Urgent Stock" value={String(grandTotals.urgentItems)} color={grandTotals.urgentItems > 0 ? 'var(--danger)' : 'var(--success)'} />
        </div>

        {/* Per-store cards */}
        <div>
          <SectionLabel>Store Breakdown — Today</SectionLabel>
          <div style={{ display: 'grid', gridTemplateColumns: stores.length === 1 ? '1fr' : stores.length === 2 ? '1fr 1fr' : 'repeat(auto-fill, minmax(300px, 1fr))', gap: '12px', marginTop: '10px' }}>
            {storeStats.map(({ store, cash, card, total, transactions, offBookTotal, urgentItems, topupItems, totalProducts, topProduct }) => (
              <div key={store.id} style={{ background: 'var(--bg-card)', border: `1px solid ${urgentItems > 0 ? 'var(--danger)' : 'var(--border)'}`, borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
                {/* Store header */}
                <div style={{ padding: '10px 14px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.85rem', fontWeight: 700, letterSpacing: '0.05em', color: 'var(--text-primary)' }}>
                    📍 {store.name}
                  </span>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {urgentItems > 0 && <span className="badge badge-danger" style={{ fontSize: '0.6rem' }}>🔴 {urgentItems}</span>}
                    {topupItems > 0 && <span className="badge badge-warning" style={{ fontSize: '0.6rem' }}>🟡 {topupItems}</span>}
                  </div>
                </div>

                <div style={{ padding: '14px' }}>
                  {/* Revenue */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                    <MiniStatCard label="Cash" value={fmt(cash)} color="var(--success)" />
                    <MiniStatCard label="Card" value={fmt(card)} color="var(--info)" />
                  </div>

                  {/* Total + transactions */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', marginBottom: '10px' }}>
                    <div>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Daily Total</div>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, color: 'var(--accent-text)' }}>{fmt(total)}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Transactions</div>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>{transactions}</div>
                    </div>
                  </div>

                  {/* Stock + top product */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Products in catalogue</span>
                      <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{totalProducts}</span>
                    </div>
                    {topProduct && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Top seller today</span>
                        <span style={{ color: 'var(--accent-text)', fontWeight: 600, maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'right' }}>
                          {topProduct.brandName}{topProduct.flavour ? ` — ${topProduct.flavour}` : ''}
                        </span>
                      </div>
                    )}
                    {offBookTotal > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', paddingTop: '6px', borderTop: '1px solid var(--border)' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Off-Book (standalone)</span>
                        <span style={{ color: 'var(--warning)', fontWeight: 600 }}>{fmt(offBookTotal)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 6-month revenue chart */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
              Revenue — Last 6 Months (All Stores Combined)
            </span>
          </div>
          <div style={{ padding: '20px' }}>
            {monthlyTotals.every(m => m.total === 0) ? (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', padding: '20px' }}>
                No archived monthly data yet. Data appears here after closing days at end of month.
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px', height: '140px' }}>
                {monthlyTotals.map(m => {
                  const height = m.total > 0 ? Math.max(8, (m.total / maxMonthly) * 120) : 4
                  const isCurrent = m.key === `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
                  return (
                    <div key={m.key} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                      {m.total > 0 && (
                        <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                          {fmt(m.total).replace('$', '$')}
                        </div>
                      )}
                      <div style={{
                        width: '100%', height: `${height}px`,
                        background: isCurrent
                          ? 'linear-gradient(180deg, var(--accent), var(--accent-dim))'
                          : 'var(--bg-tertiary)',
                        borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                        border: `1px solid ${isCurrent ? 'var(--accent)' : 'var(--border)'}`,
                        transition: 'height 0.3s ease',
                        position: 'relative',
                        marginTop: 'auto',
                      }} />
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 700, color: isCurrent ? 'var(--accent-text)' : 'var(--text-muted)', letterSpacing: '0.06em' }}>
                        {m.label}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Stock health across all stores */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
              Stock Health — All Stores
            </span>
          </div>
          <div style={{ padding: '0' }}>
            {storeStats.map(({ store, urgentItems, topupItems, totalProducts }, i) => {
              const healthy = totalProducts - urgentItems - topupItems
              const urgentPct = totalProducts > 0 ? (urgentItems / totalProducts) * 100 : 0
              const topupPct = totalProducts > 0 ? (topupItems / totalProducts) * 100 : 0
              const healthyPct = totalProducts > 0 ? (healthy / totalProducts) * 100 : 0

              return (
                <div key={store.id} style={{ padding: '12px 16px', borderBottom: i < stores.length - 1 ? '1px solid var(--border-subtle)' : 'none', display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ width: '180px', flexShrink: 0 }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-primary)' }}>📍 {store.name}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>{totalProducts} products</div>
                  </div>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{ display: 'flex', height: '10px', borderRadius: '5px', overflow: 'hidden', gap: '2px' }}>
                      {healthyPct > 0 && <div style={{ flex: healthyPct, background: 'var(--success)', borderRadius: '3px' }} />}
                      {topupPct > 0 && <div style={{ flex: topupPct, background: 'var(--warning)', borderRadius: '3px' }} />}
                      {urgentPct > 0 && <div style={{ flex: urgentPct, background: 'var(--danger)', borderRadius: '3px' }} />}
                      {totalProducts === 0 && <div style={{ flex: 1, background: 'var(--bg-tertiary)', borderRadius: '3px' }} />}
                    </div>
                    <div style={{ display: 'flex', gap: '12px', fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                      {healthy > 0 && <span style={{ color: 'var(--success)' }}>✓ {healthy} healthy</span>}
                      {topupItems > 0 && <span style={{ color: 'var(--warning)' }}>🟡 {topupItems} top-up</span>}
                      {urgentItems > 0 && <span style={{ color: 'var(--danger)' }}>🔴 {urgentItems} urgent</span>}
                      {totalProducts === 0 && <span>No products</span>}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

      </div>
    </div>
  )
}

function GrandStat({ label, value, color, large }) {
  return (
    <div style={{ padding: large ? '16px' : '12px 14px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: large ? '1.6rem' : '1.2rem', fontWeight: 800, color, lineHeight: 1 }}>{value}</div>
    </div>
  )
}

function MiniStatCard({ label, value, color }) {
  return (
    <div style={{ padding: '8px 10px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.6rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '2px' }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 800, color }}>{value}</div>
    </div>
  )
}

function SectionLabel({ children }) {
  return (
    <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
      {children}
    </div>
  )
}