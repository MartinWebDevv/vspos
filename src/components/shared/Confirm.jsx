export default function Confirm({ title, message, onConfirm, onCancel, danger = false, confirmLabel = 'Confirm' }) {
  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onCancel?.() }}>
      <div className="modal animate-scaleIn" style={{ maxWidth: '400px' }}>
        <div style={{ padding: '28px 24px 24px' }}>
          <h2 style={{
            fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700,
            letterSpacing: '0.08em', textTransform: 'uppercase',
            color: danger ? 'var(--danger)' : 'var(--text-primary)', margin: '0 0 12px',
          }}>{title}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, margin: '0 0 24px' }}>
            {message}
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary btn-sm" onClick={onCancel}>Cancel</button>
            <button className={`btn btn-sm ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}