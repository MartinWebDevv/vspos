import { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { US_STATES } from '../../constants'
import Modal from '../shared/Modal'
import Confirm from '../shared/Confirm'

const TABS = ['Stores', 'Users', 'Device', 'System']

export default function AdminSettings() {
  const [tab, setTab] = useState('Stores')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div style={{ display: 'flex', padding: '0 20px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '14px 20px', border: 'none', background: 'none', cursor: 'pointer',
            fontFamily: 'var(--font-display)', fontSize: '0.82rem', fontWeight: 700,
            letterSpacing: '0.08em', textTransform: 'uppercase',
            color: tab === t ? 'var(--accent-text)' : 'var(--text-muted)',
            borderBottom: `3px solid ${tab === t ? 'var(--accent)' : 'transparent'}`,
            transition: 'all 0.15s',
          }}>{t}</button>
        ))}
      </div>
      <div style={{ flex: 1, overflow: 'hidden' }}>
        {tab === 'Stores' && <StoresTab />}
        {tab === 'Users' && <UsersTab />}
        {tab === 'Device' && <DeviceTab />}
        {tab === 'System' && <SystemTab />}
      </div>
    </div>
  )
}

// ── STORES TAB ─────────────────────────────────────────────
function StoresTab() {
  const { stores, addStore, updateStore, removeStore } = useApp()
  const [showForm, setShowForm] = useState(false)
  const [editStore, setEditStore] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [form, setForm] = useState({ name: '', address: '', state: 'NV', taxRate: 8.375 })
  const [errors, setErrors] = useState({})

  const openAdd = () => { setEditStore(null); setForm({ name: '', address: '', state: 'NV', taxRate: 8.375 }); setErrors({}); setShowForm(true) }
  const openEdit = (s) => { setEditStore(s); setForm({ name: s.name, address: s.address || '', state: s.state || 'NV', taxRate: s.taxRate || 8.375 }); setErrors({}); setShowForm(true) }

  const handleSave = () => {
    const errs = {}
    if (!form.name.trim()) errs.name = 'Store name is required'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    if (editStore) updateStore(editStore.id, { ...form, name: form.name.trim(), taxRate: parseFloat(form.taxRate) })
    else addStore({ id: crypto.randomUUID(), ...form, name: form.name.trim(), taxRate: parseFloat(form.taxRate) })
    setShowForm(false)
  }

  const setField = (f, v) => { setForm(prev => ({ ...prev, [f]: v })); setErrors(e => ({ ...e, [f]: undefined })) }
  const handleStateChange = (abbr) => {
    const st = US_STATES.find(s => s.abbr === abbr)
    setForm(prev => ({ ...prev, state: abbr, taxRate: st ? st.rate : prev.taxRate }))
  }

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '20px' }}>
      <div style={{ maxWidth: '680px', margin: '0 auto' }}>
        <SectionHeader title="Store Locations" action={<button className="btn btn-primary btn-sm" onClick={openAdd}>+ Add Store</button>} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '16px' }}>
          {stores.map(s => (
            <div key={s.id} style={{ padding: '14px 16px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>📍 {s.name}</div>
                {s.address && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>{s.address}</div>}
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {s.state} · Tax: {s.taxRate}%
                  <span style={{ marginLeft: '8px', fontSize: '0.68rem', color: 'var(--warning)' }}>Verify rate for your city/county</span>
                </div>
              </div>
              <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(s)}>✏️</button>
              <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setDeleteTarget(s)}
                onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                onMouseLeave={e => e.currentTarget.style.color = 'inherit'}
              >🗑️</button>
            </div>
          ))}
          {stores.length === 0 && <EmptyNote text="No stores yet. Add your first location above." />}
        </div>
      </div>

      {showForm && (
        <Modal title={editStore ? 'Edit Store' : 'Add Store'} onClose={() => setShowForm(false)} maxWidth="480px">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <Field label="Store Name *" error={errors.name}>
              <input className="input" placeholder="e.g. Downtown Las Vegas" value={form.name} onChange={e => setField('name', e.target.value)} autoFocus />
            </Field>
            <Field label="Address (optional)">
              <input className="input" placeholder="123 Main St" value={form.address} onChange={e => setField('address', e.target.value)} />
            </Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <Field label="State">
                <select className="select" value={form.state} onChange={e => handleStateChange(e.target.value)}>
                  {US_STATES.map(s => <option key={s.abbr} value={s.abbr}>{s.name}</option>)}
                </select>
              </Field>
              <Field label="Tax Rate (%)">
                <input className="input" placeholder="8.375" value={form.taxRate} onChange={e => setField('taxRate', e.target.value)} inputMode="decimal" />
              </Field>
            </div>
            <div style={{ padding: '8px 12px', background: 'var(--warning-bg)', border: '1px solid var(--warning)', borderRadius: 'var(--radius-md)', fontSize: '0.78rem', color: 'var(--warning)' }}>
              ⚠️ Tax rates vary by city and county. The rate above is an average — verify the exact rate for your location.
            </div>
            <ModalActions onCancel={() => setShowForm(false)} onSave={handleSave} label={editStore ? 'Save Changes' : 'Add Store'} />
          </div>
        </Modal>
      )}
      {deleteTarget && (
        <Confirm title="Delete Store" danger confirmLabel="Delete" message={`Delete "${deleteTarget.name}"? This cannot be undone. All store data will remain but the location will be removed.`} onConfirm={() => { removeStore(deleteTarget.id); setDeleteTarget(null) }} onCancel={() => setDeleteTarget(null)} />
      )}
    </div>
  )
}

// ── USERS TAB ──────────────────────────────────────────────
function UsersTab() {
  const { users, addUser, updateUser, removeUser, stores, currentUser } = useApp()
  const [showForm, setShowForm] = useState(false)
  const [editUser, setEditUser] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [form, setForm] = useState({ name: '', role: 'manager', pin: '', pinConfirm: '', storeId: '' })
  const [errors, setErrors] = useState({})

  const ROLES = ['manager', 'employee', 'orderer']

  const openAdd = () => { setEditUser(null); setForm({ name: '', role: 'manager', pin: '', pinConfirm: '', storeId: '' }); setErrors({}); setShowForm(true) }
  const openEdit = (u) => { setEditUser(u); setForm({ name: u.name, role: u.role, pin: '', pinConfirm: '', storeId: u.storeId || '' }); setErrors({}); setShowForm(true) }

  const setField = (f, v) => { setForm(prev => ({ ...prev, [f]: v })); setErrors(e => ({ ...e, [f]: undefined })) }

  const handleSave = () => {
    const errs = {}
    if (!form.name.trim()) errs.name = 'Name is required'
    if (!editUser) {
      if (form.pin.length < 4) errs.pin = 'PIN must be at least 4 digits'
      if (!/^\d+$/.test(form.pin)) errs.pin = 'PIN must be numbers only'
      if (form.pin !== form.pinConfirm) errs.pinConfirm = 'PINs do not match'
      if (users.find(u => u.pin === form.pin)) errs.pin = 'This PIN is already in use'
    } else if (form.pin) {
      if (form.pin.length < 4) errs.pin = 'PIN must be at least 4 digits'
      if (!/^\d+$/.test(form.pin)) errs.pin = 'PIN must be numbers only'
      if (form.pin !== form.pinConfirm) errs.pinConfirm = 'PINs do not match'
      if (users.find(u => u.pin === form.pin && u.id !== editUser.id)) errs.pin = 'This PIN is already in use'
    }
    setErrors(errs)
    if (Object.keys(errs).length > 0) return

    const userData = {
      name: form.name.trim(),
      role: form.role,
      storeId: form.role === 'orderer' ? null : form.storeId || null,
      ...(form.pin ? { pin: form.pin } : {}),
    }

    if (editUser) updateUser(editUser.id, userData)
    else addUser({ id: crypto.randomUUID(), pin: form.pin, ...userData })
    setShowForm(false)
  }

  const nonAdminUsers = users.filter(u => u.role !== 'admin')
  const roleColors = { manager: 'var(--info)', employee: 'var(--success)', orderer: 'var(--accent-text)' }

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '20px' }}>
      <div style={{ maxWidth: '680px', margin: '0 auto' }}>
        <SectionHeader title="User Accounts" action={<button className="btn btn-primary btn-sm" onClick={openAdd}>+ Add User</button>} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '16px' }}>
          {/* Admin user — editable for name and PIN only */}
          {users.filter(u => u.role === 'admin').map(u => (
            <div key={u.id} style={{ padding: '12px 16px', background: 'var(--bg-card)', border: '1px solid var(--border-accent)', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{u.name}</span>
                  <span className="badge badge-accent" style={{ fontSize: '0.65rem' }}>Admin</span>
                  {u.id === currentUser?.id && <span className="badge badge-success" style={{ fontSize: '0.65rem' }}>You</span>}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>Full system access · All stores</div>
              </div>
              <button className="btn btn-ghost btn-sm btn-icon" title="Edit name or PIN" onClick={() => openEdit(u)}>✏️</button>
            </div>
          ))}

          {nonAdminUsers.length === 0 && <EmptyNote text="No users yet. Add managers, employees, or orderers above." />}

          {nonAdminUsers.map(u => {
            const store = stores.find(s => s.id === u.storeId)
            return (
              <div key={u.id} style={{ padding: '12px 16px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{u.name}</span>
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.65rem', fontWeight: 700, padding: '2px 7px', borderRadius: '4px', background: `${roleColors[u.role]}22`, color: roleColors[u.role], border: `1px solid ${roleColors[u.role]}44` }}>
                      {u.role}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {u.role === 'orderer' ? 'All stores' : store ? `📍 ${store.name}` : 'No store assigned'}
                  </div>
                </div>
                <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(u)}>✏️</button>
                <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setDeleteTarget(u)}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'inherit'}
                >🗑️</button>
              </div>
            )
          })}
        </div>
      </div>

      {showForm && (
        <Modal title={editUser ? (editUser.role === 'admin' ? 'Edit Admin Account' : 'Edit User') : 'Add User'} onClose={() => setShowForm(false)} maxWidth="460px">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <Field label="Name *" error={errors.name}>
              <input className="input" placeholder="e.g. Sarah" value={form.name} onChange={e => setField('name', e.target.value)} autoFocus />
            </Field>
            {/* Role and store — hidden when editing admin */}
            {editUser?.role !== 'admin' && (
              <Field label="Role">
                <div style={{ display: 'flex', gap: '6px' }}>
                  {ROLES.map(r => (
                    <button key={r} onClick={() => setField('role', r)} style={{
                      flex: 1, padding: '8px', borderRadius: 'var(--radius-md)',
                      border: `1px solid ${form.role === r ? 'var(--accent)' : 'var(--border)'}`,
                      background: form.role === r ? 'var(--accent)' : 'var(--bg-secondary)',
                      color: form.role === r ? 'var(--text-inverse)' : 'var(--text-secondary)',
                      fontFamily: 'var(--font-display)', fontSize: '0.75rem', fontWeight: 700,
                      letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer',
                    }}>{r}</button>
                  ))}
                </div>
              </Field>
            )}
            {editUser?.role !== 'admin' && form.role !== 'orderer' && (
              <Field label="Store">
                <select className="select" value={form.storeId} onChange={e => setField('storeId', e.target.value)}>
                  <option value="">— No store assigned —</option>
                  {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
            )}
            <Field label={editUser ? 'New PIN (leave blank to keep current)' : 'PIN *'} error={errors.pin}>
              <input className="input" type="password" inputMode="numeric" placeholder="4–8 digits" value={form.pin} onChange={e => setField('pin', e.target.value.replace(/\D/g, '').slice(0, 8))} maxLength={8} />
            </Field>
            {form.pin && (
              <Field label="Confirm PIN" error={errors.pinConfirm}>
                <input className="input" type="password" inputMode="numeric" placeholder="Re-enter PIN" value={form.pinConfirm} onChange={e => setField('pinConfirm', e.target.value.replace(/\D/g, '').slice(0, 8))} maxLength={8} />
              </Field>
            )}
            <ModalActions onCancel={() => setShowForm(false)} onSave={handleSave} label={editUser ? 'Save Changes' : 'Add User'} />
          </div>
        </Modal>
      )}
      {deleteTarget && (
        <Confirm title="Remove User" danger confirmLabel="Remove" message={`Remove "${deleteTarget.name}" from the system? They will no longer be able to log in.`} onConfirm={() => { removeUser(deleteTarget.id); setDeleteTarget(null) }} onCancel={() => setDeleteTarget(null)} />
      )}
    </div>
  )
}

// ── DEVICE TAB ─────────────────────────────────────────────
function DeviceTab() {
  const { stores, currentStoreId, assignDeviceStore } = useApp()
  const [selected, setSelected] = useState(currentStoreId || '')
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    assignDeviceStore(selected)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '20px' }}>
      <div style={{ maxWidth: '500px', margin: '0 auto' }}>
        <SectionHeader title="Device Assignment" />
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6, margin: '12px 0 20px' }}>
          Assign this iPad/device to a store location. Only admins can change this setting. The assigned store determines which inventory, orders, and reports this device uses.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
          {stores.map(s => (
            <button key={s.id} onClick={() => { setSelected(s.id); setSaved(false) }} style={{
              padding: '14px 16px', borderRadius: 'var(--radius-lg)', cursor: 'pointer',
              border: `2px solid ${selected === s.id ? 'var(--accent)' : 'var(--border)'}`,
              background: selected === s.id ? 'var(--accent-glow)' : 'var(--bg-card)',
              textAlign: 'left', transition: 'all 0.15s',
              display: 'flex', alignItems: 'center', gap: '12px',
            }}>
              <span style={{ fontSize: '1.2rem' }}>{selected === s.id ? '📍' : '🏪'}</span>
              <div>
                <div style={{ fontWeight: 600, color: selected === s.id ? 'var(--accent-text)' : 'var(--text-primary)', fontSize: '0.95rem' }}>{s.name}</div>
                {s.address && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.address}</div>}
              </div>
              {selected === s.id && <span style={{ marginLeft: 'auto', color: 'var(--accent-text)', fontSize: '1.2rem' }}>✓</span>}
            </button>
          ))}
          {stores.length === 0 && <EmptyNote text="No stores set up yet. Add stores in the Stores tab first." />}
        </div>
        <button className="btn btn-primary" onClick={handleSave} disabled={!selected || selected === currentStoreId} style={{ width: '100%', opacity: (!selected || selected === currentStoreId) && !saved ? 0.6 : 1 }}>
          {saved ? '✓ Device Assigned' : 'Assign This Device'}
        </button>
        {selected === currentStoreId && !saved && <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '8px' }}>This device is already assigned to this store.</p>}
      </div>
    </div>
  )
}

// ── SYSTEM TAB ─────────────────────────────────────────────
function SystemTab() {
  const { settings, updateSettings, businessName, updateData, resetAll } = useApp()
  const [showReset, setShowReset] = useState(false)
  const [editName, setEditName] = useState(false)
  const [newName, setNewName] = useState(businessName)

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '20px' }}>
      <div style={{ maxWidth: '500px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>

        {/* Business name */}
        <SettingCard title="Business Name" description="Displayed throughout the app and on receipts.">
          {editName ? (
            <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
              <input className="input" value={newName} onChange={e => setNewName(e.target.value)} autoFocus />
              <button className="btn btn-primary btn-sm" onClick={() => { updateData({ businessName: newName }); setEditName(false) }}>Save</button>
              <button className="btn btn-secondary btn-sm" onClick={() => setEditName(false)}>Cancel</button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '10px' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>{businessName}</span>
              <button className="btn btn-secondary btn-sm" onClick={() => setEditName(true)}>Edit</button>
            </div>
          )}
        </SettingCard>

        {/* Order schedule */}
        <SettingCard title="Auto-Generate Order List" description="Automatically generate the weekly order list for the orderer on a set day each week. Admin and managers can also generate it manually from the Low Stock screen at any time.">
          <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <select className="select" style={{ maxWidth: '180px' }} value={settings?.orderScheduleDay ?? 1} onChange={e => updateSettings({ orderScheduleDay: parseInt(e.target.value) })}>
              {['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((d, i) => (
                <option key={i} value={i}>{d}</option>
              ))}
            </select>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>each week</span>
          </div>
        </SettingCard>

        {/* Age verification */}
        <SettingCard title="Age Verification at Checkout" description="When enabled, staff must confirm they have checked the customer's ID before payment can be processed. Required for Tobacco 21 compliance. The verification is logged on each order.">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '12px' }}>
            <span style={{ fontSize: '0.85rem', color: settings?.ageVerification ? 'var(--success)' : 'var(--text-muted)' }}>
              {settings?.ageVerification ? '● Required at checkout' : '○ Disabled'}
            </span>
            <Toggle value={settings?.ageVerification} onChange={v => updateSettings({ ageVerification: v })} />
          </div>
        </SettingCard>

        {/* Off-book toggle */}
        <SettingCard title="Off-Book Transactions" description="When enabled, staff can mark sales as off-book at checkout. These are tracked separately and excluded from store totals.">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '12px' }}>
            <span style={{ fontSize: '0.85rem', color: settings?.offBookEnabled ? 'var(--success)' : 'var(--text-muted)' }}>
              {settings?.offBookEnabled ? '● Enabled' : '○ Disabled'}
            </span>
            <Toggle value={settings?.offBookEnabled} onChange={v => updateSettings({ offBookEnabled: v })} />
          </div>
        </SettingCard>

        {/* Theme */}
        <SettingCard title="App Theme" description="Switch between dark and light mode. Applies to all users on this device.">
          <div style={{ marginTop: '10px' }}>
            <ThemeToggleInline />
          </div>
        </SettingCard>

        {/* Danger zone */}
        <div style={{ padding: '16px', background: 'var(--danger-bg)', border: '1px solid var(--danger)', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--danger)', marginBottom: '8px' }}>Danger Zone</div>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '12px', lineHeight: 1.5 }}>
            Reset all app data. This permanently deletes all stores, products, orders, users, and settings. Cannot be undone.
          </p>
          <button className="btn btn-danger btn-sm" onClick={() => setShowReset(true)}>Reset All Data</button>
        </div>
      </div>

      {showReset && (
        <Confirm title="Reset All Data" danger confirmLabel="Yes, Delete Everything" message="This will permanently erase all stores, products, inventory, orders, users, and settings. The app will return to first-launch state. This absolutely cannot be undone." onConfirm={resetAll} onCancel={() => setShowReset(false)} />
      )}
    </div>
  )
}

function ThemeToggleInline() {
  const { theme, toggleTheme } = useApp()
  return (
    <div style={{ display: 'flex', gap: '8px' }}>
      {['dark', 'light'].map(t => (
        <button key={t} onClick={() => t !== theme && toggleTheme()} style={{
          flex: 1, padding: '10px', borderRadius: 'var(--radius-md)', cursor: 'pointer',
          border: `2px solid ${theme === t ? 'var(--accent)' : 'var(--border)'}`,
          background: theme === t ? 'var(--accent-glow)' : 'var(--bg-secondary)',
          color: theme === t ? 'var(--accent-text)' : 'var(--text-muted)',
          fontFamily: 'var(--font-display)', fontSize: '0.8rem', fontWeight: 700,
          letterSpacing: '0.06em', textTransform: 'uppercase',
          transition: 'all 0.15s',
        }}>
          {t === 'dark' ? '🌙 Dark' : '☀️ Light'}
        </button>
      ))}
    </div>
  )
}

// ── SHARED HELPERS ─────────────────────────────────────────
function SectionHeader({ title, action }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-primary)' }}>{title}</div>
        <div style={{ height: '3px', background: 'linear-gradient(90deg, var(--accent), transparent)', borderRadius: '2px', marginTop: '4px' }} />
      </div>
      {action}
    </div>
  )
}

function SettingCard({ title, description, children }) {
  return (
    <div style={{ padding: '16px 18px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)' }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.82rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-primary)', marginBottom: '4px' }}>{title}</div>
      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{description}</div>
      {children}
    </div>
  )
}

function Field({ label, error, children }) {
  return (
    <div>
      <label className="input-label">{label}</label>
      {children}
      {error && <p style={{ color: 'var(--danger)', fontSize: '0.78rem', marginTop: '4px' }}>{error}</p>}
    </div>
  )
}

function ModalActions({ onCancel, onSave, label }) {
  return (
    <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '8px', borderTop: '1px solid var(--border)' }}>
      <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
      <button className="btn btn-primary" onClick={onSave}>{label}</button>
    </div>
  )
}

function Toggle({ value, onChange }) {
  return (
    <div onClick={() => onChange(!value)} style={{ width: 44, height: 24, borderRadius: '12px', background: value ? 'var(--accent)' : 'var(--bg-tertiary)', border: `2px solid ${value ? 'var(--accent)' : 'var(--border)'}`, position: 'relative', cursor: 'pointer', transition: 'all 0.2s', flexShrink: 0 }}>
      <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'white', position: 'absolute', top: '1px', left: value ? '22px' : '1px', transition: 'left 0.2s' }} />
    </div>
  )
}

function EmptyNote({ text }) {
  return <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>{text}</div>
}