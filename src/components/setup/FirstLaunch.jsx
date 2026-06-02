import { useState } from 'react'
import { useApp } from '../../context/AppContext'

const US_STATES = [
  { name: 'Alabama', abbr: 'AL', rate: 4.0 },
  { name: 'Alaska', abbr: 'AK', rate: 0.0 },
  { name: 'Arizona', abbr: 'AZ', rate: 5.6 },
  { name: 'Arkansas', abbr: 'AR', rate: 6.5 },
  { name: 'California', abbr: 'CA', rate: 7.25 },
  { name: 'Colorado', abbr: 'CO', rate: 2.9 },
  { name: 'Connecticut', abbr: 'CT', rate: 6.35 },
  { name: 'Delaware', abbr: 'DE', rate: 0.0 },
  { name: 'Florida', abbr: 'FL', rate: 6.0 },
  { name: 'Georgia', abbr: 'GA', rate: 4.0 },
  { name: 'Hawaii', abbr: 'HI', rate: 4.0 },
  { name: 'Idaho', abbr: 'ID', rate: 6.0 },
  { name: 'Illinois', abbr: 'IL', rate: 6.25 },
  { name: 'Indiana', abbr: 'IN', rate: 7.0 },
  { name: 'Iowa', abbr: 'IA', rate: 6.0 },
  { name: 'Kansas', abbr: 'KS', rate: 6.5 },
  { name: 'Kentucky', abbr: 'KY', rate: 6.0 },
  { name: 'Louisiana', abbr: 'LA', rate: 4.45 },
  { name: 'Maine', abbr: 'ME', rate: 5.5 },
  { name: 'Maryland', abbr: 'MD', rate: 6.0 },
  { name: 'Massachusetts', abbr: 'MA', rate: 6.25 },
  { name: 'Michigan', abbr: 'MI', rate: 6.0 },
  { name: 'Minnesota', abbr: 'MN', rate: 6.875 },
  { name: 'Mississippi', abbr: 'MS', rate: 7.0 },
  { name: 'Missouri', abbr: 'MO', rate: 4.225 },
  { name: 'Montana', abbr: 'MT', rate: 0.0 },
  { name: 'Nebraska', abbr: 'NE', rate: 5.5 },
  { name: 'Nevada', abbr: 'NV', rate: 6.85 },
  { name: 'New Hampshire', abbr: 'NH', rate: 0.0 },
  { name: 'New Jersey', abbr: 'NJ', rate: 6.625 },
  { name: 'New Mexico', abbr: 'NM', rate: 5.0 },
  { name: 'New York', abbr: 'NY', rate: 4.0 },
  { name: 'North Carolina', abbr: 'NC', rate: 4.75 },
  { name: 'North Dakota', abbr: 'ND', rate: 5.0 },
  { name: 'Ohio', abbr: 'OH', rate: 5.75 },
  { name: 'Oklahoma', abbr: 'OK', rate: 4.5 },
  { name: 'Oregon', abbr: 'OR', rate: 0.0 },
  { name: 'Pennsylvania', abbr: 'PA', rate: 6.0 },
  { name: 'Rhode Island', abbr: 'RI', rate: 7.0 },
  { name: 'South Carolina', abbr: 'SC', rate: 6.0 },
  { name: 'South Dakota', abbr: 'SD', rate: 4.5 },
  { name: 'Tennessee', abbr: 'TN', rate: 7.0 },
  { name: 'Texas', abbr: 'TX', rate: 6.25 },
  { name: 'Utah', abbr: 'UT', rate: 4.85 },
  { name: 'Vermont', abbr: 'VT', rate: 6.0 },
  { name: 'Virginia', abbr: 'VA', rate: 5.3 },
  { name: 'Washington', abbr: 'WA', rate: 6.5 },
  { name: 'West Virginia', abbr: 'WV', rate: 6.0 },
  { name: 'Wisconsin', abbr: 'WI', rate: 5.0 },
  { name: 'Wyoming', abbr: 'WY', rate: 4.0 },
]

const STEPS = ['Welcome', 'Business', 'Admin Account', 'Store Locations', 'Review']

export default function FirstLaunch() {
  const { completeSetup } = useApp()
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState({})

  const [businessName, setBusinessName] = useState('')
  const [adminName, setAdminName] = useState('')
  const [adminPin, setAdminPin] = useState('')
  const [adminPinConfirm, setAdminPinConfirm] = useState('')
  const [stores, setStores] = useState([
    { id: crypto.randomUUID(), name: '', address: '', state: 'NV', taxRate: 6.85 }
  ])

  const addStore = () => {
    setStores(prev => [...prev, { id: crypto.randomUUID(), name: '', address: '', state: 'NV', taxRate: 6.85 }])
  }

  const removeStore = (id) => {
    if (stores.length === 1) return
    setStores(prev => prev.filter(s => s.id !== id))
  }

  const updateStore = (id, field, value) => {
    setStores(prev => prev.map(s => {
      if (s.id !== id) return s
      if (field === 'state') {
        const stateData = US_STATES.find(st => st.abbr === value)
        return { ...s, state: value, taxRate: stateData ? stateData.rate : 0 }
      }
      return { ...s, [field]: value }
    }))
  }

  const validate = () => {
    const errs = {}
    if (step === 1 && !businessName.trim()) errs.businessName = 'Business name is required'
    if (step === 2) {
      if (!adminName.trim()) errs.adminName = 'Name is required'
      if (adminPin.length < 4) errs.adminPin = 'PIN must be at least 4 digits'
      if (!/^\d+$/.test(adminPin)) errs.adminPin = 'PIN must be numbers only'
      if (adminPin !== adminPinConfirm) errs.adminPinConfirm = 'PINs do not match'
    }
    if (step === 3) {
      stores.forEach((s, i) => {
        if (!s.name.trim()) errs[`store_${i}_name`] = 'Store name required'
      })
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const next = () => {
    if (!validate()) return
    setStep(s => s + 1)
  }

  const back = () => setStep(s => s - 1)

  const handleComplete = () => {
    const adminUser = {
      id: crypto.randomUUID(),
      name: adminName,
      role: 'admin',
      pin: adminPin,
      storeId: null,
    }
    completeSetup({ businessName, adminUser, stores })
  }

  return (
    <div
      className="fixed inset-0 flex items-center justify-center dot-grid"
      style={{ background: 'var(--bg-primary)' }}
    >
      {/* Background accent */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: '3px',
        background: 'linear-gradient(90deg, var(--accent), transparent)'
      }} />

      <div className="w-full max-w-lg mx-4 animate-scaleIn">

        {/* Header */}
        <div className="mb-8 text-center">
          <div style={{
            fontFamily: 'var(--font-display)',
            fontSize: '2.8rem',
            fontWeight: 800,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: 'var(--accent-text)',
            lineHeight: 1,
          }}>
            POS SYSTEM
          </div>
          <div style={{
            fontFamily: 'var(--font-body)',
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            marginTop: '4px'
          }}>
            First Time Setup
          </div>
        </div>

        {/* Step indicators */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {STEPS.map((label, i) => (
            <div key={i} className="flex items-center gap-2">
              <div style={{
                width: 28, height: 28,
                borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.75rem',
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                background: i < step ? 'var(--accent)' : i === step ? 'var(--accent-glow)' : 'var(--bg-tertiary)',
                border: `2px solid ${i <= step ? 'var(--accent)' : 'var(--border)'}`,
                color: i < step ? 'var(--text-inverse)' : i === step ? 'var(--accent-text)' : 'var(--text-muted)',
                transition: 'all 0.3s ease',
              }}>
                {i < step ? '✓' : i + 1}
              </div>
              {i < STEPS.length - 1 && (
                <div style={{
                  width: 24, height: 2,
                  background: i < step ? 'var(--accent)' : 'var(--border)',
                  transition: 'background 0.3s ease',
                  borderRadius: 2
                }} />
              )}
            </div>
          ))}
        </div>

        {/* Card */}
        <div className="card" style={{ padding: '32px' }}>

          {/* STEP 0 — Welcome */}
          {step === 0 && (
            <div className="animate-fadeIn text-center">
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🏪</div>
              <h2 style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.6rem', fontWeight: 700,
                letterSpacing: '0.05em', textTransform: 'uppercase',
                color: 'var(--text-primary)', marginBottom: '12px'
              }}>
                Welcome
              </h2>
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '8px' }}>
                Let's get your POS system set up. This will only take a few minutes.
              </p>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                You'll set up your business name, admin account, and store locations.
              </p>
            </div>
          )}

          {/* STEP 1 — Business Name */}
          {step === 1 && (
            <div className="animate-fadeIn">
              <h2 style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.4rem', fontWeight: 700,
                letterSpacing: '0.05em', textTransform: 'uppercase',
                color: 'var(--text-primary)', marginBottom: '4px'
              }}>
                Business Name
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '24px' }}>
                This will appear across the app and on receipts.
              </p>
              <div>
                <label className="input-label">Business / Shop Name</label>
                <input
                  className="input"
                  placeholder="e.g. Vape Street"
                  value={businessName}
                  onChange={e => setBusinessName(e.target.value)}
                  style={{ fontSize: '1.1rem' }}
                />
                {errors.businessName && (
                  <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '6px' }}>
                    {errors.businessName}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* STEP 2 — Admin Account */}
          {step === 2 && (
            <div className="animate-fadeIn">
              <h2 style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.4rem', fontWeight: 700,
                letterSpacing: '0.05em', textTransform: 'uppercase',
                color: 'var(--text-primary)', marginBottom: '4px'
              }}>
                Admin Account
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '24px' }}>
                The admin has full access to all stores and settings.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label className="input-label">Your Name</label>
                  <input
                    className="input"
                    placeholder="e.g. Alex"
                    value={adminName}
                    onChange={e => setAdminName(e.target.value)}
                  />
                  {errors.adminName && <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '6px' }}>{errors.adminName}</p>}
                </div>
                <div>
                  <label className="input-label">Admin PIN</label>
                  <input
                    className="input"
                    type="password"
                    inputMode="numeric"
                    placeholder="4–8 digit PIN"
                    value={adminPin}
                    onChange={e => setAdminPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                    maxLength={8}
                  />
                  {errors.adminPin && <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '6px' }}>{errors.adminPin}</p>}
                </div>
                <div>
                  <label className="input-label">Confirm PIN</label>
                  <input
                    className="input"
                    type="password"
                    inputMode="numeric"
                    placeholder="Re-enter PIN"
                    value={adminPinConfirm}
                    onChange={e => setAdminPinConfirm(e.target.value.replace(/\D/g, '').slice(0, 8))}
                    maxLength={8}
                  />
                  {errors.adminPinConfirm && <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '6px' }}>{errors.adminPinConfirm}</p>}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3 — Store Locations */}
          {step === 3 && (
            <div className="animate-fadeIn">
              <h2 style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.4rem', fontWeight: 700,
                letterSpacing: '0.05em', textTransform: 'uppercase',
                color: 'var(--text-primary)', marginBottom: '4px'
              }}>
                Store Locations
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '20px' }}>
                Add all your locations. You can add more later in settings.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '340px', overflowY: 'auto', paddingRight: '4px' }}>
                {stores.map((store, i) => (
                  <div key={store.id} style={{
                    padding: '16px',
                    background: 'var(--bg-secondary)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border)',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <span style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        letterSpacing: '0.1em',
                        textTransform: 'uppercase',
                        color: 'var(--accent-text)',
                      }}>
                        Store {i + 1}
                      </span>
                      {stores.length > 1 && (
                        <button
                          onClick={() => removeStore(store.id)}
                          style={{
                            background: 'none', border: 'none', cursor: 'pointer',
                            color: 'var(--danger)', fontSize: '0.8rem',
                            fontFamily: 'var(--font-display)', letterSpacing: '0.05em'
                          }}
                        >
                          REMOVE
                        </button>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div>
                        <label className="input-label">Store Name</label>
                        <input
                          className="input"
                          placeholder="e.g. Downtown Las Vegas"
                          value={store.name}
                          onChange={e => updateStore(store.id, 'name', e.target.value)}
                          style={{ padding: '10px 14px', fontSize: '0.9rem' }}
                        />
                        {errors[`store_${i}_name`] && (
                          <p style={{ color: 'var(--danger)', fontSize: '0.75rem', marginTop: '4px' }}>
                            {errors[`store_${i}_name`]}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="input-label">Address (optional)</label>
                        <input
                          className="input"
                          placeholder="123 Main St"
                          value={store.address}
                          onChange={e => updateStore(store.id, 'address', e.target.value)}
                          style={{ padding: '10px 14px', fontSize: '0.9rem' }}
                        />
                      </div>
                      <div>
                        <label className="input-label">State & Sales Tax</label>
                        <select
                          className="select"
                          value={store.state}
                          onChange={e => updateStore(store.id, 'state', e.target.value)}
                          style={{ padding: '10px 14px', fontSize: '0.9rem' }}
                        >
                          {US_STATES.map(s => (
                            <option key={s.abbr} value={s.abbr}>
                              {s.name} — {s.rate}%
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                className="btn btn-secondary"
                onClick={addStore}
                style={{ width: '100%', marginTop: '12px' }}
              >
                + Add Another Store
              </button>
            </div>
          )}

          {/* STEP 4 — Review */}
          {step === 4 && (
            <div className="animate-fadeIn">
              <h2 style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.4rem', fontWeight: 700,
                letterSpacing: '0.05em', textTransform: 'uppercase',
                color: 'var(--text-primary)', marginBottom: '4px'
              }}>
                Review & Confirm
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '20px' }}>
                Everything look right?
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <ReviewRow label="Business" value={businessName} />
                <ReviewRow label="Admin" value={`${adminName} · PIN: ${'•'.repeat(adminPin.length)}`} />
                <div style={{ padding: '12px 16px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                    Stores ({stores.length})
                  </span>
                  <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {stores.map((s, i) => (
                      <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: 'var(--text-primary)', fontSize: '0.9rem' }}>{s.name || `Store ${i + 1}`}</span>
                        <span className="badge badge-accent">{s.state} · {s.taxRate}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{
                marginTop: '20px', padding: '12px 16px',
                background: 'var(--accent-glow)',
                border: '1px solid var(--accent)',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.82rem',
                color: 'var(--accent-text)'
              }}>
                You can add more stores, users, and products after setup from the Admin settings panel.
              </div>
            </div>
          )}

          {/* Navigation buttons */}
          <div style={{
            display: 'flex',
            justifyContent: step === 0 ? 'center' : 'space-between',
            marginTop: '28px',
            gap: '12px'
          }}>
            {step > 0 && (
              <button className="btn btn-secondary" onClick={back} style={{ minWidth: '100px' }}>
                ← Back
              </button>
            )}
            {step < STEPS.length - 1 ? (
              <button className="btn btn-primary" onClick={next} style={{ minWidth: '140px' }}>
                {step === 0 ? 'Get Started →' : 'Continue →'}
              </button>
            ) : (
              <button className="btn btn-primary btn-lg" onClick={handleComplete} style={{ minWidth: '160px' }}>
                Launch System ✓
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <p style={{
          textAlign: 'center', marginTop: '20px',
          color: 'var(--text-muted)', fontSize: '0.75rem',
          fontFamily: 'var(--font-display)', letterSpacing: '0.1em', textTransform: 'uppercase'
        }}>
          All data stored locally on this device
        </p>
      </div>
    </div>
  )
}

function ReviewRow({ label, value }) {
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '12px 16px',
      background: 'var(--bg-secondary)',
      borderRadius: 'var(--radius-md)',
      border: '1px solid var(--border)',
    }}>
      <span style={{
        fontFamily: 'var(--font-display)', fontSize: '0.75rem',
        fontWeight: 700, letterSpacing: '0.1em',
        textTransform: 'uppercase', color: 'var(--text-muted)'
      }}>
        {label}
      </span>
      <span style={{ color: 'var(--text-primary)', fontSize: '0.9rem' }}>{value}</span>
    </div>
  )
}

export { US_STATES }