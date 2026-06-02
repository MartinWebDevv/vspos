import { useState } from 'react'
import { useApp } from '../../context/AppContext'

export default function Login() {
  const { login, users, businessName, theme, toggleTheme, stores, currentStoreId, currentStore } = useApp()

  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [shake, setShake] = useState(false)

  const triggerError = () => {
    setError('Invalid PIN. Try again.')
    setShake(true)
    setPin('')
    setTimeout(() => setShake(false), 600)
  }

  const tryLogin = (pinStr) => {
    const match = users.find(u => u.pin === pinStr)
    if (match) { login(match); return true }
    return false
  }

  const handleDigit = (d) => {
    if (pin.length >= 8) return
    const next = pin + d
    setPin(next)
    setError('')

    // Auto-submit on match (min 4 digits)
    if (next.length >= 4 && tryLogin(next)) return

    // Max length with no match
    if (next.length === 8 && !users.find(u => u.pin === next)) triggerError()
  }

  const handleDelete = () => { setPin(p => p.slice(0, -1)); setError('') }

  const handleSubmit = () => {
    if (pin.length < 4) return
    if (!tryLogin(pin)) triggerError()
  }

  const handleKeyPress = (e) => {
    if (e.key >= '0' && e.key <= '9') handleDigit(e.key)
    if (e.key === 'Backspace') handleDelete()
    if (e.key === 'Enter') handleSubmit()
  }

  const QUICK_AMOUNTS = [1, 5, 10, 20]

  const dots = Array.from({ length: 8 }, (_, i) => (
    <div key={i} style={{
      width: i < 4 ? 14 : 10, height: i < 4 ? 14 : 10,
      borderRadius: '50%',
      background: i < pin.length ? 'var(--accent)' : 'var(--bg-tertiary)',
      border: `2px solid ${i < pin.length ? 'var(--accent)' : 'var(--border)'}`,
      transition: 'all 0.12s',
    }} />
  ))

  return (
    <div
      style={{ display: 'flex', height: '100vh', background: 'var(--bg-primary)', alignItems: 'center', justifyContent: 'center' }}
      onKeyDown={handleKeyPress}
      tabIndex={0}
      autoFocus
    >
      <div style={{ width: '340px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px' }}>

        {/* Header */}
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-primary)', marginBottom: '4px' }}>
            {businessName || 'VapeStreet POS'}
          </div>
          {currentStore && (
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              📍 {currentStore.name}
            </div>
          )}
        </div>

        {/* PIN dots */}
        <div style={{
          display: 'flex', gap: '10px', alignItems: 'center', justifyContent: 'center',
          padding: '20px 32px',
          background: 'var(--bg-card)', border: `1px solid ${error ? 'var(--danger)' : 'var(--border)'}`,
          borderRadius: 'var(--radius-lg)',
          transform: shake ? 'translateX(0)' : 'none',
          animation: shake ? 'shake 0.4s ease' : 'none',
          width: '100%',
        }}>
          {dots}
        </div>

        {error && (
          <div style={{ color: 'var(--danger)', fontSize: '0.82rem', textAlign: 'center', marginTop: '-12px' }}>
            {error}
          </div>
        )}

        {/* Numpad */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', width: '100%' }}>
          {['1','2','3','4','5','6','7','8','9'].map(d => (
            <NumKey key={d} label={d} onClick={() => handleDigit(d)} />
          ))}
          <NumKey label="⌫" onClick={handleDelete} secondary />
          <NumKey label="0" onClick={() => handleDigit('0')} />
          <NumKey label="→" onClick={handleSubmit} primary />
        </div>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.78rem', marginTop: '-8px' }}
        >
          {theme === 'dark' ? '☀️ Light mode' : '🌙 Dark mode'}
        </button>
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(8px); }
          60% { transform: translateX(-6px); }
          80% { transform: translateX(6px); }
        }
      `}</style>
    </div>
  )
}

function NumKey({ label, onClick, primary, secondary }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '18px', borderRadius: 'var(--radius-lg)', cursor: 'pointer',
        border: `1px solid ${primary ? 'var(--accent)' : 'var(--border)'}`,
        background: primary ? 'var(--accent)' : secondary ? 'var(--bg-secondary)' : 'var(--bg-card)',
        color: primary ? 'var(--text-inverse)' : 'var(--text-primary)',
        fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 700,
        transition: 'all 0.12s', userSelect: 'none',
      }}
      onMouseEnter={e => { if (!primary) e.currentTarget.style.background = 'var(--bg-hover)' }}
      onMouseLeave={e => { if (!primary) e.currentTarget.style.background = secondary ? 'var(--bg-secondary)' : 'var(--bg-card)' }}
    >
      {label}
    </button>
  )
}