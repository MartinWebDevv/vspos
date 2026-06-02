import { useState, useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import DailySummary from './DailySummary'
import MonthlyArchive from './MonthlyArchive'
import EndOfDay from './EndOfDay'
import OrderHistory from '../orders/OrderHistory'

const TABS = ['Today', 'History', 'Archives']

export default function Reports() {
  const [tab, setTab] = useState('Today')
  const { currentUser } = useApp()
  const canCloseDay = currentUser?.role === 'admin' || currentUser?.role === 'manager'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

      {/* Tab bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 20px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <div style={{ display: 'flex', gap: '0' }}>
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              padding: '14px 20px', border: 'none', background: 'none', cursor: 'pointer',
              fontFamily: 'var(--font-display)', fontSize: '0.82rem', fontWeight: 700,
              letterSpacing: '0.08em', textTransform: 'uppercase',
              color: tab === t ? 'var(--accent-text)' : 'var(--text-muted)',
              borderBottom: `3px solid ${tab === t ? 'var(--accent)' : 'transparent'}`,
              transition: 'all 0.15s',
            }}>
              {t}
            </button>
          ))}
        </div>
        {canCloseDay && tab === 'Today' && <EndOfDay />}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'hidden' }}>
        {tab === 'Today' && <DailySummary />}
        {tab === 'History' && <OrderHistory />}
        {tab === 'Archives' && <MonthlyArchive />}
      </div>
    </div>
  )
}