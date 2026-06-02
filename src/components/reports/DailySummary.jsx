import { useMemo } from 'react'
import { useApp } from '../../context/AppContext'

export default function DailySummary() {
  const { orders, products, currentStoreId, stores, settings } = useApp()
  const store = stores.find(s => s.id === currentStoreId)
  const taxRate = store?.taxRate || 0
  const today = new Date().toDateString()

  // Today's orders for this store, not yet archived
  const todayOrders = useMemo(() =>
    orders.filter(o => o.storeId === currentStoreId && o.date === today && !o.archived && !o.refunded),
    [orders, currentStoreId, today]
  )

  const offBookOrders = useMemo(() =>
    todayOrders.filter(o => o.isOffBook),
    [todayOrders]
  )

  const onBookOrders = useMemo(() =>
    todayOrders.filter(o => !o.isOffBook),
    [todayOrders]
  )

  // Totals
  const totals = useMemo(() => {
    const cash = onBookOrders.filter(o => o.paymentType === 'Cash').reduce((s, o) => s + (o.total || 0), 0)
    const card = onBookOrders.filter(o => o.paymentType === 'Card').reduce((s, o) => s + (o.total || 0), 0)
    const net = onBookOrders.reduce((s, o) => s + (o.net || 0), 0)
    const tax = onBookOrders.reduce((s, o) => s + (o.tax || 0), 0)
    const total = onBookOrders.reduce((s, o) => s + (o.total || 0), 0)
    const discounts = onBookOrders.reduce((s, o) => s + (o.discountAmount || 0), 0)
    const transactions = onBookOrders.length
    return { cash, card, net, tax, total, discounts, transactions }
  }, [onBookOrders])

  const offBookTotals = useMemo(() => {
    const total = offBookOrders.reduce((s, o) => s + (o.total || 0), 0)
    const transactions = offBookOrders.length
    return { total, transactions }
  }, [offBookOrders])

  // Product breakdown — exclude refunded orders
  const productBreakdown = useMemo(() => {
    const map = {}
    todayOrders.filter(o => !o.refunded).forEach(order => {
      order.items?.forEach(item => {
        const key = item.productId
        if (!map[key]) {
          const product = products.find(p => p.id === key)
          map[key] = {
            productId: key,
            brandName: item.brandName,
            flavour: item.flavour,
            qty: 0,
            revenue: 0,
            cost: 0,
            costPrice: product?.costPrice ?? null,
          }
        }
        map[key].qty += item.qty
        map[key].revenue += item.price * item.qty
        if (map[key].costPrice != null) {
          map[key].cost += map[key].costPrice * item.qty
        }
      })
    })
    return Object.values(map).sort((a, b) => b.qty - a.qty)
  }, [todayOrders])

  // Check if any products have cost price set — used to show margin column
  const hasCostData = productBreakdown.some(p => p.costPrice != null)

  // Hourly breakdown — group revenue by hour for on-book orders
  const fmt = (n) => `$${(n || 0).toFixed(2)}`
  const hourlyData = useMemo(() => {
    const hours = {}
    onBookOrders.forEach(o => {
      const h = new Date(o.createdAt).getHours()
      hours[h] = (hours[h] || 0) + (o.total || 0)
    })
    // Build array from store open (8am) to close (10pm)
    return Array.from({ length: 15 }, (_, i) => {
      const h = i + 8
      return { hour: h, label: h === 12 ? '12p' : h > 12 ? `${h - 12}p` : `${h}a`, total: hours[h] || 0 }
    })
  }, [onBookOrders])
  const isOffBookEnabled = settings?.offBookEnabled

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '20px' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>

        {/* Date header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)' }}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </div>
            {store && <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '2px' }}>📍 {store.name}</div>}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Transactions</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>{totals.transactions}</div>
          </div>
        </div>

        <div style={{ height: '3px', background: 'linear-gradient(90deg, var(--accent), transparent)', borderRadius: '2px' }} />

        {/* Main store totals */}
        <SectionCard title="Store Totals" accent>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
            <StatBox label="Cash" value={fmt(totals.cash)} color="var(--success)" />
            <StatBox label="Card" value={fmt(totals.card)} color="var(--info)" />
          </div>
          <div style={{ height: '1px', background: 'var(--border)', marginBottom: '12px' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {totals.discounts > 0 && <SummaryLine label="Discounts Given" value={`-${fmt(totals.discounts)}`} color="var(--warning)" />}
            <SummaryLine label="Net" value={fmt(totals.net)} />
            <SummaryLine label={`Tax (${taxRate}%)`} value={fmt(totals.tax)} />
            <div style={{ height: '1px', background: 'var(--border)', margin: '4px 0' }} />
            <SummaryLine label="Total" value={fmt(totals.total)} bold accent />
          </div>
        </SectionCard>

        {/* Off-book */}
        {isOffBookEnabled && (
          <SectionCard title="Off-Book (Standalone)">
            {offBookTotals.transactions === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No off-book transactions today.</div>
            ) : (
              <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                <StatBox label="Total (inc. tax)" value={fmt(offBookTotals.total)} color="var(--warning)" />
                <StatBox label="Transactions" value={String(offBookTotals.transactions)} color="var(--warning)" />
              </div>
            )}
          </SectionCard>
        )}

        {/* Hourly sales chart */}
        {onBookOrders.length > 0 && (
          <SectionCard title="Sales by Hour">
            {(() => {
              const maxVal = Math.max(...hourlyData.map(h => h.total), 1)
              const hasData = hourlyData.some(h => h.total > 0)
              return hasData ? (
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '100px', padding: '4px 0' }}>
                  {hourlyData.map(h => {
                    const pct = h.total > 0 ? Math.max(8, (h.total / maxVal) * 88) : 2
                    const isNow = new Date().getHours() === h.hour
                    return (
                      <div key={h.hour} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', height: '100%', justifyContent: 'flex-end' }}>
                        {h.total > 0 && (
                          <div style={{ fontSize: '0.55rem', fontFamily: 'var(--font-display)', fontWeight: 700, color: isNow ? 'var(--accent-text)' : 'var(--text-muted)', lineHeight: 1 }}>
                            ${Math.round(h.total)}
                          </div>
                        )}
                        <div style={{
                          width: '100%', height: `${pct}%`,
                          background: isNow ? 'var(--accent)' : h.total > 0 ? 'var(--bg-tertiary)' : 'var(--bg-secondary)',
                          borderRadius: '3px 3px 0 0',
                          border: `1px solid ${isNow ? 'var(--accent)' : h.total > 0 ? 'var(--border)' : 'var(--border-subtle)'}`,
                          transition: 'height 0.3s ease',
                          minHeight: '2px',
                        }} />
                        <div style={{ fontSize: '0.6rem', color: isNow ? 'var(--accent-text)' : 'var(--text-muted)', fontFamily: 'var(--font-display)', fontWeight: isNow ? 700 : 400 }}>
                          {h.label}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No transactions yet today.</div>
              )
            })()}
          </SectionCard>
        )}

        {/* Product breakdown */}
        <SectionCard title="Product Breakdown">
          {productBreakdown.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No sales recorded today.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
              {/* Header */}
              <div style={{ display: 'grid', gridTemplateColumns: hasCostData ? '1fr 60px 80px 70px' : '1fr 60px 80px', padding: '6px 10px', borderBottom: '1px solid var(--border)' }}>
                {['Product', 'Units', 'Revenue', ...(hasCostData ? ['Margin'] : [])].map((h, i) => (
                  <div key={i} style={{ fontFamily: 'var(--font-display)', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', textAlign: i > 0 ? 'center' : 'left' }}>{h}</div>
                ))}
              </div>
              {productBreakdown.map((p, i) => {
                const margin = p.costPrice != null && p.revenue > 0
                  ? Math.round(((p.revenue - p.cost) / p.revenue) * 100)
                  : null
                const marginColor = margin == null ? 'var(--text-muted)' : margin >= 50 ? 'var(--success)' : margin >= 25 ? 'var(--warning)' : 'var(--danger)'
                return (
                  <div key={p.productId} style={{
                    display: 'grid', gridTemplateColumns: hasCostData ? '1fr 60px 80px 70px' : '1fr 60px 80px',
                    padding: '9px 10px',
                    background: i % 2 === 0 ? 'var(--bg-primary)' : 'var(--bg-card)',
                    borderBottom: '1px solid var(--border-subtle)',
                    alignItems: 'center',
                  }}>
                    <div>
                      <span style={{ fontSize: '0.88rem', color: 'var(--text-primary)', fontWeight: 500 }}>{p.brandName}</span>
                      {p.flavour && <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}> — {p.flavour}</span>}
                    </div>
                    <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{p.qty}</div>
                    <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.9rem', color: 'var(--accent-text)' }}>{fmt(p.revenue)}</div>
                    {hasCostData && (
                      <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.88rem', color: marginColor }}>
                        {margin != null ? `${margin}%` : <span style={{ color: 'var(--border)' }}>—</span>}
                      </div>
                    )}
                  </div>
                )
              })}
              {/* Footer total */}
              <div style={{ display: 'grid', gridTemplateColumns: hasCostData ? '1fr 60px 80px 70px' : '1fr 60px 80px', padding: '10px 10px', background: 'var(--bg-secondary)', borderTop: '2px solid var(--border)' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Total</div>
                <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {productBreakdown.reduce((s, p) => s + p.qty, 0)}
                </div>
                <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 800, color: 'var(--accent-text)' }}>
                  {fmt(productBreakdown.reduce((s, p) => s + p.revenue, 0))}
                </div>
                {hasCostData && <div />}
              </div>
            </div>
          )}
        </SectionCard>

        {todayOrders.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>📊</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '6px' }}>No Sales Yet Today</div>
            <div style={{ fontSize: '0.85rem' }}>Transactions will appear here as orders are completed.</div>
          </div>
        )}
      </div>
    </div>
  )
}

function SectionCard({ title, children, accent }) {
  return (
    <div style={{ background: 'var(--bg-card)', border: `1px solid ${accent ? 'var(--border-accent)' : 'var(--border)'}`, borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
      <div style={{ padding: '10px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div style={{ width: '3px', height: '14px', background: accent ? 'var(--accent)' : 'var(--border)', borderRadius: '2px' }} />
        <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: accent ? 'var(--accent-text)' : 'var(--text-secondary)' }}>
          {title}
        </span>
      </div>
      <div style={{ padding: '16px' }}>{children}</div>
    </div>
  )
}

function StatBox({ label, value, color }) {
  return (
    <div style={{ padding: '12px 16px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '4px' }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, color: color || 'var(--text-primary)' }}>{value}</div>
    </div>
  )
}

function SummaryLine({ label, value, bold, accent, color }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontSize: bold ? '0.88rem' : '0.82rem', color: 'var(--text-muted)', fontFamily: bold ? 'var(--font-display)' : undefined, fontWeight: bold ? 700 : 400, letterSpacing: bold ? '0.06em' : 0, textTransform: bold ? 'uppercase' : 'none' }}>{label}</span>
      <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: bold ? '1rem' : '0.88rem', color: color || (accent ? 'var(--accent-text)' : 'var(--text-primary)') }}>{value}</span>
    </div>
  )
}