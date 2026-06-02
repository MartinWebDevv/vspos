import { useState, useMemo } from 'react'
import { useApp } from '../../context/AppContext'

export default function MonthlyArchive() {
  const { data, currentStoreId, currentUser, stores } = useApp()
  const archives = data.monthlyArchives || []
  const isAdmin = currentUser?.role === 'admin'
  const [selectedStore, setSelectedStore] = useState(currentStoreId)
  const [expandedMonth, setExpandedMonth] = useState(null)

  const storeArchives = useMemo(() =>
    archives.filter(a => a.storeId === selectedStore)
      .sort((a, b) => b.monthKey.localeCompare(a.monthKey)),
    [archives, selectedStore]
  )

  const fmt = (n) => `$${(n || 0).toFixed(2)}`

  const getMonthLabel = (key) => {
    const [y, m] = key.split('-')
    return new Date(parseInt(y), parseInt(m) - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  }

  const sumDays = (days, field) => days.reduce((s, d) => s + (d[field] || 0), 0)

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '20px' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>

        {/* Store selector (admin only) */}
        {isAdmin && stores.length > 1 && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {stores.map(s => (
              <button key={s.id} onClick={() => setSelectedStore(s.id)} style={{
                padding: '6px 14px', borderRadius: '100px',
                border: `1px solid ${selectedStore === s.id ? 'var(--accent)' : 'var(--border)'}`,
                background: selectedStore === s.id ? 'var(--accent)' : 'var(--bg-secondary)',
                color: selectedStore === s.id ? 'var(--text-inverse)' : 'var(--text-secondary)',
                fontFamily: 'var(--font-display)', fontSize: '0.75rem', fontWeight: 600,
                letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer',
              }}>{s.name}</button>
            ))}
          </div>
        )}

        {storeArchives.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>📁</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '6px' }}>No Archives Yet</div>
            <div style={{ fontSize: '0.85rem' }}>Monthly archives are created when you close a day at end of month.</div>
          </div>
        ) : storeArchives.map(archive => {
          const days = archive.days || []
          const isOpen = expandedMonth === archive.id
          const monthTotal = sumDays(days, 'total')
          const monthCash = sumDays(days, 'cash')
          const monthCard = sumDays(days, 'card')
          const monthTax = sumDays(days, 'tax')
          const monthNet = sumDays(days, 'net')
          const monthDiscounts = sumDays(days, 'discounts')
          const monthTransactions = sumDays(days, 'transactions')
          const monthOffBook = sumDays(days, 'offBookTotal')
          const monthOffBookTx = sumDays(days, 'offBookTransactions')

          return (
            <div key={archive.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
              {/* Month header */}
              <div onClick={() => setExpandedMonth(isOpen ? null : archive.id)} style={{
                padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                cursor: 'pointer', background: 'var(--bg-secondary)', transition: 'background 0.15s',
              }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-secondary)'}
              >
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)' }}>
                    {getMonthLabel(archive.monthKey)}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {days.length} trading day{days.length !== 1 ? 's' : ''} · {monthTransactions} transactions
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 800, color: 'var(--accent-text)' }}>{fmt(monthTotal)}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>total revenue</div>
                  </div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '1rem', transition: 'transform 0.2s', display: 'inline-block', transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}>▶</span>
                </div>
              </div>

              {isOpen && (
                <div style={{ padding: '16px' }}>
                  {/* Month totals grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '16px' }}>
                    <MiniStat label="Cash" value={fmt(monthCash)} color="var(--success)" />
                    <MiniStat label="Card" value={fmt(monthCard)} color="var(--info)" />
                    <MiniStat label="Transactions" value={String(monthTransactions)} />
                    <MiniStat label="Net" value={fmt(monthNet)} />
                    <MiniStat label="Tax" value={fmt(monthTax)} />
                    <MiniStat label="Total" value={fmt(monthTotal)} color="var(--accent-text)" />
                    {monthDiscounts > 0 && <MiniStat label="Discounts" value={fmt(monthDiscounts)} color="var(--warning)" />}
                    {monthOffBookTx > 0 && <MiniStat label="Off-Book" value={fmt(monthOffBook)} color="var(--warning)" />}
                  </div>

                  {/* Daily breakdown */}
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>
                    Daily Breakdown
                  </div>
                  <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 80px 80px', padding: '7px 12px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
                      {['Date', 'Tx', 'Total', 'Closed By'].map((h, i) => (
                        <div key={i} style={{ fontFamily: 'var(--font-display)', fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', textAlign: i > 0 ? 'center' : 'left' }}>{h}</div>
                      ))}
                    </div>
                    {days.map((day, i) => (
                      <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 80px 80px 80px', padding: '8px 12px', background: i % 2 === 0 ? 'var(--bg-primary)' : 'var(--bg-card)', borderBottom: i < days.length - 1 ? '1px solid var(--border-subtle)' : 'none', alignItems: 'center' }}>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-primary)' }}>{day.date}</div>
                        <div style={{ textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{day.transactions}</div>
                        <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.85rem', color: 'var(--accent-text)' }}>{fmt(day.total)}</div>
                        <div style={{ textAlign: 'center', fontSize: '0.72rem', color: 'var(--text-muted)' }}>{day.closedBy || '—'}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function MiniStat({ label, value, color }) {
  return (
    <div style={{ padding: '10px 12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '3px' }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 800, color: color || 'var(--text-primary)' }}>{value}</div>
    </div>
  )
}