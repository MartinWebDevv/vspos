import { useState, useMemo } from 'react'
import { useApp } from '../../context/AppContext'

export default function FulfilmentReports() {
  const { orderReports, currentStoreId, currentStore, currentUser } = useApp()
  const isAdmin = currentUser?.role === 'admin'

  const [selectedReport, setSelectedReport] = useState(null)

  const storeReports = useMemo(() =>
    orderReports
      .filter(r => r.submitted)
      .filter(r => {
        if (isAdmin) return true
        return r.stores?.some(s => s.storeId === currentStoreId)
      })
      .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)),
    [orderReports, currentStoreId, isAdmin]
  )

  const getStatusIcon = (status) => {
    if (status === 'got') return '✅'
    if (status === 'partial') return '🟡'
    if (status === 'cant') return '❌'
    return '⏳'
  }

  const getStatusLabel = (status) => {
    if (status === 'got') return 'Received in Full'
    if (status === 'partial') return 'Partial'
    if (status === 'cant') return 'Could Not Get'
    return 'Pending'
  }

  const getStatusColor = (status) => {
    if (status === 'got') return 'var(--success)'
    if (status === 'partial') return 'var(--warning)'
    if (status === 'cant') return 'var(--danger)'
    return 'var(--text-muted)'
  }

  if (storeReports.length === 0) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '12px', color: 'var(--text-muted)', textAlign: 'center', padding: '40px' }}>
        <div style={{ fontSize: '3rem' }}>📋</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>No Fulfilment Reports Yet</div>
        <div style={{ fontSize: '0.85rem', maxWidth: '320px', lineHeight: 1.6 }}>Reports appear here once the orderer submits a weekly order report.</div>
      </div>
    )
  }

  if (selectedReport) {
    const storeSection = selectedReport.stores?.find(s =>
      isAdmin ? true : s.storeId === currentStoreId
    )
    const storeSections = isAdmin ? selectedReport.stores : [storeSection].filter(Boolean)

    return (
      <div style={{ height: '100%', overflowY: 'auto', padding: '20px' }}>
        <div style={{ maxWidth: '720px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button onClick={() => setSelectedReport(null)} style={{ background: 'none', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '6px 12px', cursor: 'pointer', color: 'var(--text-secondary)', fontFamily: 'var(--font-display)', fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              ← Back
            </button>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)' }}>{selectedReport.weekLabel}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Submitted {new Date(selectedReport.submittedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</div>
            </div>
          </div>

          {/* Tracking numbers */}
          {selectedReport.trackingNumbers?.filter(t => t.number).length > 0 && (
            <div style={{ padding: '14px 16px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '10px' }}>📦 Tracking Numbers</div>
              {selectedReport.trackingNumbers.filter(t => t.number).map(t => (
                <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
                  {t.label && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', minWidth: '140px' }}>{t.label}</span>}
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)', background: 'var(--bg-secondary)', padding: '4px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                    {t.number}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Per-store breakdown */}
          {storeSections?.map(section => (
            <div key={section.storeId} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
              <div style={{ padding: '10px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>📍 {section.storeName}</span>
              </div>

              {section.items?.map((item, i) => {
                const key = `${section.storeId}_${item.productId}`
                const status = selectedReport.statuses?.[key]
                const partial = selectedReport.partialQty?.[key]
                const note = selectedReport.notes?.[key]

                return (
                  <div key={i} style={{
                    padding: '12px 16px',
                    borderBottom: i < section.items.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                    background: i % 2 === 0 ? 'var(--bg-primary)' : 'var(--bg-card)',
                    borderLeft: `3px solid ${getStatusColor(status)}`,
                  }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.88rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                          {item.brandName}{item.flavour ? ` — ${item.flavour}` : ''}
                          {item.urgent && <span className="badge badge-danger" style={{ fontSize: '0.6rem', marginLeft: '6px' }}>Urgent</span>}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                          Ordered: {item.boxesOrdered ? `${item.boxesOrdered} boxes (${item.unitsOrdered} units)` : `${item.unitsOrdered} units`}
                          {status === 'partial' && partial && (
                            <span style={{ color: 'var(--warning)', marginLeft: '8px' }}>· Received: {partial} {item.boxesOrdered ? 'boxes' : 'units'}</span>
                          )}
                        </div>
                        {note && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '4px', fontStyle: 'italic' }}>
                            📝 {note}
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                        <span style={{ fontSize: '1rem' }}>{getStatusIcon(status)}</span>
                        <span style={{ fontSize: '0.75rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: getStatusColor(status) }}>
                          {getStatusLabel(status)}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '20px' }}>
      <div style={{ maxWidth: '720px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)', marginBottom: '4px' }}>
          Fulfilment Reports
        </div>
        {storeReports.map(report => {
          const storeSections = isAdmin ? report.stores : report.stores?.filter(s => s.storeId === currentStoreId)
          const totalItems = storeSections?.reduce((s, sec) => s + (sec.items?.length || 0), 0) || 0
          const gotCount = Object.values(report.statuses || {}).filter(s => s === 'got').length
          const partialCount = Object.values(report.statuses || {}).filter(s => s === 'partial').length
          const cantCount = Object.values(report.statuses || {}).filter(s => s === 'cant').length

          return (
            <div key={report.id} onClick={() => setSelectedReport(report)} style={{
              padding: '14px 16px', background: 'var(--bg-card)',
              border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)',
              cursor: 'pointer', transition: 'all 0.15s',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px',
            }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--bg-hover)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-card)' }}
            >
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>{report.weekLabel}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {new Date(report.submittedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · {totalItems} items
                </div>
              </div>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                {gotCount > 0 && <span className="badge badge-success" style={{ fontSize: '0.65rem' }}>✅ {gotCount}</span>}
                {partialCount > 0 && <span className="badge badge-warning" style={{ fontSize: '0.65rem' }}>🟡 {partialCount}</span>}
                {cantCount > 0 && <span className="badge badge-danger" style={{ fontSize: '0.65rem' }}>❌ {cantCount}</span>}
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>→</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}