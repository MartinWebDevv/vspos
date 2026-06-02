import { useState, useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import Confirm from '../shared/Confirm'
import { getWeekLabel } from '../../constants'

// Saved shipment records per week+store live in localStorage via a simple key
const SHIPMENT_KEY = (storeId, weekLabel) => `vapepos_shipment_${storeId}_${weekLabel.replace(/\s/g, '_')}`

function loadShipmentRecord(storeId, weekLabel) {
  try {
    const raw = localStorage.getItem(SHIPMENT_KEY(storeId, weekLabel))
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

function saveShipmentRecord(storeId, weekLabel, record) {
  try {
    localStorage.setItem(SHIPMENT_KEY(storeId, weekLabel), JSON.stringify(record))
  } catch {}
}

export default function ReceiveShipment() {
  const { products, categories, getStock, adjustStock, orderReports, currentStoreId, currentStore, currentUser, data, updateData } = useApp()

  const [selectedWeek, setSelectedWeek] = useState('')
  const [received, setReceived] = useState({})     // { productId: string input value (boxes or units) }
  const [unexpected, setUnexpected] = useState([]) // [{ productId, qty }]
  const [staffName, setStaffName] = useState(currentUser?.name || '')
  const [showConfirm, setShowConfirm] = useState(false)
  const [nameError, setNameError] = useState('')
  const [lastConfirmed, setLastConfirmed] = useState(null) // timestamp of last confirm

  // Load saved shipment record when week changes
  const savedRecord = useMemo(() => {
    if (!selectedWeek || !currentStoreId) return null
    return loadShipmentRecord(currentStoreId, selectedWeek)
  }, [selectedWeek, currentStoreId, lastConfirmed])

  const weekReport = useMemo(() => {
    if (!selectedWeek) return null
    return orderReports.find(r => r.weekLabel === selectedWeek && r.submitted) || null
  }, [selectedWeek, orderReports])

  const weekOptions = useMemo(() => {
    const weeks = []
    const now = new Date()
    for (let i = 0; i < 8; i++) {
      const d = new Date(now)
      d.setDate(d.getDate() - i * 7)
      const monday = new Date(d)
      monday.setDate(d.getDate() - d.getDay() + 1)
      const label = getWeekLabel(monday)
      if (!weeks.find(w => w.label === label)) weeks.push({ label, date: monday.toISOString() })
    }
    return weeks
  }, [])

  const storeProducts = useMemo(() =>
    products.filter(p => {
      if (p.storeId !== currentStoreId) return false
      const cat = categories.find(c => c.id === p.categoryId)
      return !cat?.isBundle
    }),
    [products, categories, currentStoreId]
  )

  const expectedItems = useMemo(() => {
    if (weekReport) {
      const storeSection = weekReport.stores?.find(s => s.storeId === currentStoreId)
      if (storeSection) {
        return storeSection.items.map(item => {
          const product = products.find(p => p.id === item.productId)
          if (!product) return null

          const key = `${currentStoreId}_${item.productId}`
          const status = weekReport.statuses?.[key]
          const partialQty = weekReport.partialQty?.[key]

          let fulfilledBoxes = null
          let fulfilledUnits = null

          if (status === 'got') {
            fulfilledBoxes = item.boxesOrdered
            fulfilledUnits = item.unitsOrdered
          } else if (status === 'partial' && partialQty) {
            const qty = parseInt(partialQty) || 0
            if (item.boxesOrdered) {
              fulfilledBoxes = qty
              fulfilledUnits = qty * (product.unitsPerBox || 1)
            } else {
              fulfilledUnits = qty
            }
          } else if (status === 'cant') {
            return null // skip — not coming
          } else {
            fulfilledBoxes = item.boxesOrdered
            fulfilledUnits = item.unitsOrdered
          }

          return {
            ...product,
            expectedBoxes: fulfilledBoxes,
            expectedUnits: fulfilledUnits,
            orderedBoxes: item.boxesOrdered,
            orderedUnits: item.unitsOrdered,
            fulfilmentStatus: status || 'pending',
          }
        }).filter(Boolean)
      }
    }
    return storeProducts
  }, [weekReport, storeProducts, currentStoreId, products])

  const hasBoxed = (p) => p.unitsPerBox && p.unitsPerBox > 1

  const getReceivedUnits = (p) => {
    const val = received[p.id]
    if (!val || val === '') return 0
    const num = parseInt(val) || 0
    return hasBoxed(p) ? num * p.unitsPerBox : num
  }

  // Get total received units for a product across all logged sessions
  const getTotalReceivedUnits = (productId) => {
    if (!savedRecord) return 0
    const sessions = savedRecord.sessions || []
    return sessions.reduce((sum, s) => {
      const entry = s.items?.find(i => i.productId === productId)
      return sum + (entry?.units || 0)
    }, 0)
  }

  // Delivery status for a product
  const getDeliveryStatus = (p) => {
    const totalReceived = getTotalReceivedUnits(p.id)
    const expected = p.expectedUnits ?? null
    if (expected === null) return 'none' // no report, no tracking
    if (totalReceived === 0) return 'outstanding'   // 🔴
    if (totalReceived < expected) return 'partial'  // 🟡
    return 'complete'                               // ✅
  }

  const totalReceived = expectedItems.reduce((s, p) => s + getReceivedUnits(p), 0)
    + unexpected.reduce((s, u) => s + (parseInt(u.qty) || 0), 0)

  const handleConfirm = () => {
    if (!staffName.trim()) { setNameError('Staff name is required'); return }
    setNameError('')

    // Build session record
    const sessionItems = expectedItems
      .map(p => {
        const inputVal = received[p.id]
        if (!inputVal || inputVal === '') return null
        const boxInput = parseInt(inputVal) || 0
        const units = hasBoxed(p) ? boxInput * p.unitsPerBox : boxInput
        if (units <= 0) return null
        return {
          productId: p.id,
          brandName: p.brandName,
          flavour: p.flavour,
          boxes: hasBoxed(p) ? boxInput : null,
          units,
        }
      })
      .filter(Boolean)

    const unexpectedItems = unexpected
      .filter(u => u.productId && parseInt(u.qty) > 0)
      .map(u => {
        const prod = storeProducts.find(p => p.id === u.productId)
        return {
          productId: u.productId,
          brandName: prod?.brandName || '',
          flavour: prod?.flavour || '',
          units: parseInt(u.qty),
          unexpected: true,
        }
      })

    const newSession = {
      id: crypto.randomUUID(),
      confirmedAt: new Date().toISOString(),
      staffName: staffName.trim(),
      items: [...sessionItems, ...unexpectedItems],
      totalUnits: totalReceived,
    }

    // Save/update shipment record
    const existing = loadShipmentRecord(currentStoreId, selectedWeek)
    const updatedRecord = {
      weekLabel: selectedWeek,
      storeId: currentStoreId,
      storeName: currentStore?.name,
      sessions: [...(existing?.sessions || []), newSession],
      lastUpdated: new Date().toISOString(),
    }
    saveShipmentRecord(currentStoreId, selectedWeek, updatedRecord)

    // Batch all inventory updates in one call to avoid stale closure bug
    const newInventory = { ...data.inventory }
    expectedItems.forEach(p => {
      const units = getReceivedUnits(p)
      if (units > 0) {
        const key = `${currentStoreId}_${p.id}`
        newInventory[key] = Math.max(0, (newInventory[key] ?? 0) + units)
      }
    })
    unexpected.forEach(u => {
      const qty = parseInt(u.qty) || 0
      if (u.productId && qty > 0) {
        const key = `${currentStoreId}_${u.productId}`
        newInventory[key] = Math.max(0, (newInventory[key] ?? 0) + qty)
      }
    })
    updateData({ inventory: newInventory })

    // Reset only the received inputs — keep unexpected items visible so staff can see what arrived
    setReceived({})
    // Do NOT clear unexpected — they stay visible after confirm
    setLastConfirmed(new Date().toISOString())
    setShowConfirm(false)
  }

  const [sessionDetail, setSessionDetail] = useState(null)
  const [reportOpen, setReportOpen] = useState(true)

  const handleWeekChange = (week) => {
    setSelectedWeek(week)
    setReceived({})
    setUnexpected([])
    setReportOpen(true)
  }

  const statusConfig = {
    complete:    { icon: '✅', label: 'Complete',    color: 'var(--success)' },
    partial:     { icon: '🟡', label: 'Partial',     color: 'var(--warning)' },
    outstanding: { icon: '🔴', label: 'Outstanding', color: 'var(--danger)'  },
    none:        { icon: '—',  label: '',            color: 'var(--text-muted)' },
  }

  const hasAnythingToConfirm = totalReceived > 0 && selectedWeek

  // Build order report summary for the panel
  const reportSummary = weekReport ? (() => {
    const storeSection = weekReport.stores?.find(s => s.storeId === currentStoreId)
    if (!storeSection) return null
    return {
      submittedAt: weekReport.submittedAt,
      trackingNumbers: weekReport.trackingNumbers?.filter(t => t.number) || [],
      items: storeSection.items?.map(item => {
        const key = `${currentStoreId}_${item.productId}`
        const status = weekReport.statuses?.[key]
        const partial = weekReport.partialQty?.[key]
        const note = weekReport.notes?.[key]
        return { ...item, status, partial, note }
      }) || []
    }
  })() : null

  const statusLabel = { got: '✅ Got it', partial: '🟡 Partial', cant: '❌ Can\'t get', pending: '⏳ Pending' }
  const statusColor = { got: 'var(--success)', partial: 'var(--warning)', cant: 'var(--danger)', pending: 'var(--text-muted)' }

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>

      {/* ── LEFT: Items ──────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Week selector */}
        <div style={{ padding: '12px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          <label className="input-label">Select Week</label>
          <select className="select" value={selectedWeek} onChange={e => handleWeekChange(e.target.value)}>
            <option value="">— Choose a week —</option>
            {weekOptions.map(w => <option key={w.label} value={w.label}>{w.label}</option>)}
          </select>
          {selectedWeek && !weekReport && (
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>
              ℹ️ No order report found for this week — showing all store products.
            </p>
          )}
          {savedRecord && (
            <p style={{ fontSize: '0.75rem', color: 'var(--success)', marginTop: '6px' }}>
              ✓ {savedRecord.sessions?.length} delivery session{savedRecord.sessions?.length !== 1 ? 's' : ''} logged for this week
            </p>
          )}
        </div>

        {/* Order report summary panel */}
        {selectedWeek && reportSummary && (
          <div style={{ borderBottom: '1px solid var(--border)', flexShrink: 0, background: 'var(--bg-card)' }}>
            {/* Collapsible header */}
            <div
              onClick={() => setReportOpen(o => !o)}
              style={{
                padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                cursor: 'pointer', background: 'var(--accent-glow)',
                borderBottom: reportOpen ? '1px solid var(--border)' : 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent-text)' }}>
                  🧾 Order Report
                </span>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Submitted {new Date(reportSummary.submittedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} at {new Date(reportSummary.submittedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                </span>
              </div>
              <span style={{ color: 'var(--accent-text)', fontSize: '0.8rem', transition: 'transform 0.2s', display: 'inline-block', transform: reportOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}>▶</span>
            </div>

            {reportOpen && (
              <div style={{ padding: '10px 16px', display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '220px', overflowY: 'auto' }}>

                {/* Items */}
                {reportSummary.items.map((item, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px',
                    padding: '7px 10px', borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                  }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                        {item.brandName}{item.flavour ? ` — ${item.flavour}` : ''}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>
                        Ordered: {item.boxesOrdered ? `${item.boxesOrdered} box${item.boxesOrdered !== 1 ? 'es' : ''}` : `${item.unitsOrdered} units`}
                        {item.status === 'partial' && item.partial && (
                          <span style={{ color: 'var(--warning)', marginLeft: '6px' }}>
                            · Got: {item.partial} {item.boxesOrdered ? 'boxes' : 'units'}
                          </span>
                        )}
                      </div>
                      {item.note && (
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px', fontStyle: 'italic' }}>
                          📝 {item.note}
                        </div>
                      )}
                    </div>
                    <span style={{ fontSize: '0.75rem', fontFamily: 'var(--font-display)', fontWeight: 700, color: statusColor[item.status || 'pending'], whiteSpace: 'nowrap', flexShrink: 0 }}>
                      {statusLabel[item.status || 'pending']}
                    </span>
                  </div>
                ))}

                {/* Tracking numbers */}
                {reportSummary.trackingNumbers.length > 0 && (
                  <div style={{ marginTop: '4px', padding: '8px 10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '5px' }}>
                      📦 Tracking Numbers
                    </div>
                    {reportSummary.trackingNumbers.map(t => (
                      <div key={t.id} style={{ display: 'flex', gap: '8px', fontSize: '0.78rem', marginBottom: '3px' }}>
                        {t.label && <span style={{ color: 'var(--text-muted)' }}>{t.label}:</span>}
                        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--text-primary)' }}>{t.number}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Product list */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {!selectedWeek ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: '0.88rem', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontSize: '2.5rem' }}>📥</div>
              <div>Select a week to begin logging your shipment.</div>
            </div>
          ) : (
            <>
              {/* Header */}
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 80px 100px 130px 90px', padding: '8px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, zIndex: 1 }}>
                {['Product', 'Stock', weekReport ? 'Confirmed' : 'Expected', 'Add to Stock', 'Receipt'].map((h, i) => (
                  <div key={i} style={{ fontFamily: 'var(--font-display)', fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', textAlign: i > 0 ? 'center' : 'left' }}>{h}</div>
                ))}
              </div>

              {expectedItems.map((p, i) => {
                const stock = getStock(currentStoreId, p.id)
                const val = received[p.id] ?? ''
                const isBoxed = hasBoxed(p)
                const units = getReceivedUnits(p)
                const deliveryStatus = weekReport ? getDeliveryStatus(p) : 'none'
                const statusInfo = statusConfig[deliveryStatus]
                const totalReceivedSoFar = getTotalReceivedUnits(p.id)

                return (
                  <div key={p.id} style={{
                    display: 'grid', gridTemplateColumns: '2fr 80px 100px 130px 90px',
                    padding: '10px 16px', alignItems: 'center',
                    background: units > 0 ? 'rgba(34,197,94,0.04)' : i % 2 === 0 ? 'var(--bg-primary)' : 'var(--bg-card)',
                    borderBottom: '1px solid var(--border-subtle)',
                    borderLeft: `3px solid ${units > 0 ? 'var(--success)' : 'transparent'}`,
                  }}>
                    {/* Product name */}
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                        {p.brandName}
                        {p.flavour && <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}> — {p.flavour}</span>}
                        {p.variantLabel && <VariantTag label={p.variantLabel} />}
                      </div>
                      {isBoxed && <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '1px' }}>{p.unitsPerBox} units/box</div>}
                    </div>

                    {/* Live stock */}
                    <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                      {stock}
                    </div>

                    {/* Confirmed/expected from orderer */}
                    <div style={{ textAlign: 'center' }}>
                      {weekReport ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1px' }}>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                            {p.fulfilmentStatus === 'got' && '✅ '}
                            {p.fulfilmentStatus === 'partial' && '🟡 '}
                            {p.fulfilmentStatus === 'pending' && '⏳ '}
                            {p.expectedBoxes != null
                              ? `${p.expectedBoxes} box${p.expectedBoxes !== 1 ? 'es' : ''}`
                              : p.expectedUnits != null
                                ? `${p.expectedUnits} units`
                                : '—'}
                          </span>
                          {(() => {
                            if (totalReceivedSoFar <= 0) return null
                            // Convert logged units back to the display unit (boxes or units)
                            const isBoxed = hasBoxed(p)
                            const loggedDisplay = isBoxed
                              ? Math.floor(totalReceivedSoFar / p.unitsPerBox)
                              : totalReceivedSoFar
                            const expectedDisplay = isBoxed
                              ? (p.expectedBoxes ?? 0)
                              : (p.expectedUnits ?? 0)
                            const unit = isBoxed
                              ? `box${loggedDisplay !== 1 ? 'es' : ''}`
                              : `unit${loggedDisplay !== 1 ? 's' : ''}`
                            const color = loggedDisplay >= expectedDisplay
                              ? 'var(--success)'
                              : 'var(--warning)'
                            return (
                              <span style={{ fontSize: '0.68rem', color, fontWeight: 600 }}>
                                {loggedDisplay}/{expectedDisplay} {unit}
                              </span>
                            )
                          })()}
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>—</span>
                      )}
                    </div>

                    {/* Received input */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input
                          type="number" min="0"
                          placeholder="0"
                          value={val}
                          onChange={e => setReceived(prev => ({ ...prev, [p.id]: e.target.value }))}
                          style={{
                            width: '62px', padding: '6px 6px', textAlign: 'center',
                            borderRadius: 'var(--radius-md)',
                            border: `1px solid ${units > 0 ? 'var(--success)' : 'var(--border)'}`,
                            background: 'var(--bg-secondary)', color: 'var(--text-primary)',
                            fontFamily: 'var(--font-display)', fontSize: '0.9rem', fontWeight: 700, outline: 'none',
                          }}
                        />
                        <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {isBoxed ? 'box' : 'unit'}
                        </span>
                      </div>
                      {isBoxed && units > 0 && (
                        <span style={{ fontSize: '0.65rem', color: 'var(--success)' }}>= {units} units</span>
                      )}
                    </div>

                    {/* Receipt status column */}
                    <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                      {deliveryStatus !== 'none' ? (
                        <>
                          <span style={{ fontSize: '1rem' }}>{statusInfo.icon}</span>
                          <span style={{ fontSize: '0.62rem', fontFamily: 'var(--font-display)', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: statusInfo.color }}>
                            {statusInfo.label}
                          </span>
                        </>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>—</span>
                      )}
                    </div>
                  </div>
                )
              })}

              {/* Unexpected items */}
              <div style={{ padding: '12px 16px', borderTop: '2px solid var(--border)', background: 'var(--bg-secondary)' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>
                  Unexpected Items
                </div>
                {unexpected.map((u, i) => (
                  <div key={i} style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
                    <select className="select" value={u.productId} onChange={e => setUnexpected(prev => prev.map((x, j) => j === i ? { ...x, productId: e.target.value } : x))} style={{ flex: 1 }}>
                      <option value="">— Select product —</option>
                      {storeProducts.map(prod => <option key={prod.id} value={prod.id}>{prod.brandName}{prod.flavour ? ` — ${prod.flavour}` : ''}</option>)}
                    </select>
                    <input type="number" min="0" placeholder="Qty" value={u.qty} onChange={e => setUnexpected(prev => prev.map((x, j) => j === i ? { ...x, qty: e.target.value } : x))}
                      style={{ width: '70px', padding: '8px', textAlign: 'center', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.9rem' }} />
                    <button onClick={() => setUnexpected(prev => prev.filter((_, j) => j !== i))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '1rem' }}>✕</button>
                  </div>
                ))}
                <button onClick={() => setUnexpected(prev => [...prev, { productId: '', qty: '' }])}
                  style={{ background: 'none', border: '1px dashed var(--border)', borderRadius: 'var(--radius-md)', color: 'var(--text-muted)', cursor: 'pointer', padding: '6px 14px', fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', transition: 'all 0.15s', width: '100%', marginTop: '4px' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent-text)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-muted)' }}
                >
                  + Add Unexpected Item
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── RIGHT: Summary ───────────────────────────── */}
      <div style={{ width: '260px', minWidth: '260px', borderLeft: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--bg-secondary)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.85rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-primary)' }}>Shipment Log</div>
          {currentStore && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>📍 {currentStore.name}</div>}
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '12px' }}>
          {/* Previous sessions */}
          {savedRecord?.sessions?.length > 0 && (
            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Logged Sessions
              </div>
              {savedRecord.sessions.map((session, i) => (
                <div
                  key={session.id}
                  onClick={() => setSessionDetail(session)}
                  style={{
                    padding: '8px 10px', borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-card)', border: '1px solid var(--border)',
                    marginBottom: '6px', cursor: 'pointer', transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--bg-hover)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-card)' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {new Date(session.confirmedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · {new Date(session.confirmedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                    </span>
                    <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.78rem', color: 'var(--success)' }}>+{session.totalUnits}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>by {session.staffName}</span>
                    <span style={{ fontSize: '0.65rem', color: 'var(--accent-text)', fontFamily: 'var(--font-display)', fontWeight: 600, letterSpacing: '0.04em' }}>
                      {session.items?.length} item{session.items?.length !== 1 ? 's' : ''} ›
                    </span>
                  </div>
                  {session.items?.some(i => i.unexpected) && (
                    <div style={{ marginTop: '4px', fontSize: '0.65rem', color: 'var(--warning)' }}>
                      ⚠️ Includes unexpected items
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Current session items being entered */}
          {totalReceived === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem', textAlign: 'center', padding: '16px 12px' }}>
              Enter quantities on the left to log this delivery.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '4px' }}>
                This Delivery
              </div>
              {expectedItems.filter(p => getReceivedUnits(p) > 0).map(p => {
                const units = getReceivedUnits(p)
                const isBoxed = hasBoxed(p)
                const boxes = isBoxed ? parseInt(received[p.id]) : null
                return (
                  <div key={p.id} style={{ padding: '8px 10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-card)', border: '1px solid var(--success)' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '2px' }}>
                      {p.brandName}{p.flavour ? ` — ${p.flavour}` : ''}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--success)', fontWeight: 600 }}>
                      +{units} units{boxes ? ` (${boxes} box${boxes !== 1 ? 'es' : ''})` : ''}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div style={{ padding: '12px', borderTop: '1px solid var(--border)', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {totalReceived > 0 && (
            <div style={{ padding: '8px 12px', background: 'var(--success-bg)', border: '1px solid var(--success)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--success)', marginBottom: '2px' }}>This Delivery</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, color: 'var(--success)' }}>+{totalReceived} units</div>
            </div>
          )}
          <div>
            <label className="input-label">Received By *</label>
            <input className="input" placeholder="Your name" value={staffName} onChange={e => { setStaffName(e.target.value); setNameError('') }} style={{ fontSize: '0.88rem' }} />
            {nameError && <p style={{ color: 'var(--danger)', fontSize: '0.75rem', marginTop: '4px' }}>{nameError}</p>}
          </div>
          <button
            className="btn btn-primary"
            onClick={() => {
              if (!staffName.trim()) { setNameError('Staff name is required'); return }
              if (!selectedWeek) return
              setShowConfirm(true)
            }}
            disabled={!hasAnythingToConfirm}
            style={{ opacity: hasAnythingToConfirm ? 1 : 0.5 }}
          >
            Confirm Receipt (+{totalReceived})
          </button>
          <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.4 }}>
            You can log multiple deliveries for the same week. Each session is saved separately.
          </p>
        </div>
      </div>

      {sessionDetail && (
        <div className="modal-overlay" onClick={() => setSessionDetail(null)}>
          <div className="modal animate-scaleIn" style={{ maxWidth: '440px' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '18px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)' }}>
                  Delivery Session
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                  {new Date(sessionDetail.confirmedAt).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} at {new Date(sessionDetail.confirmedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} · by {sessionDetail.staffName}
                </div>
              </div>
              <button onClick={() => setSessionDetail(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '1.3rem', lineHeight: 1, padding: '0 0 0 12px' }}>×</button>
            </div>
            <div style={{ padding: '16px 20px', maxHeight: '70vh', overflowY: 'auto' }}>

              {/* Regular items */}
              {sessionDetail.items?.filter(i => !i.unexpected).length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>
                    Received
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {sessionDetail.items.filter(i => !i.unexpected).map((item, i) => (
                      <div key={i} style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        padding: '8px 12px', borderRadius: 'var(--radius-md)',
                        background: i % 2 === 0 ? 'var(--bg-secondary)' : 'var(--bg-card)',
                        border: '1px solid var(--border)',
                      }}>
                        <div>
                          <div style={{ fontSize: '0.88rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                            {item.brandName}{item.flavour ? ` — ${item.flavour}` : ''}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.88rem', color: 'var(--success)' }}>
                            +{item.units} units
                          </div>
                          {item.boxes && (
                            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                              ({item.boxes} box{item.boxes !== 1 ? 'es' : ''})
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Unexpected items */}
              {sessionDetail.items?.filter(i => i.unexpected).length > 0 && (
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--warning)', marginBottom: '8px' }}>
                    ⚠️ Unexpected Items
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {sessionDetail.items.filter(i => i.unexpected).map((item, i) => (
                      <div key={i} style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        padding: '8px 12px', borderRadius: 'var(--radius-md)',
                        background: 'var(--warning-bg)', border: '1px solid var(--warning)',
                      }}>
                        <div style={{ fontSize: '0.88rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                          {item.brandName}{item.flavour ? ` — ${item.flavour}` : ''}
                        </div>
                        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.88rem', color: 'var(--warning)' }}>
                          +{item.units} units
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Total */}
              <div style={{ marginTop: '16px', padding: '10px 12px', background: 'var(--success-bg)', border: '1px solid var(--success)', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--success)' }}>Total Added</span>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 800, color: 'var(--success)' }}>+{sessionDetail.totalUnits} units</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {showConfirm && (
        <Confirm
          title="Confirm Shipment Receipt"
          message={`This will add ${totalReceived} units to inventory and save this delivery session. You can log additional deliveries for this week at any time.`}
          confirmLabel="Confirm Receipt"
          onConfirm={handleConfirm}
          onCancel={() => setShowConfirm(false)}
        />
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