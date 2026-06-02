import { useState } from 'react'
import { useApp } from '../../context/AppContext'
import Modal from '../shared/Modal'
import Confirm from '../shared/Confirm'

// Can be used inline (inside settings tabs) or as a standalone modal
export default function AttributeManager({ onClose, inline = false }) {
  const { attributes, addAttribute, updateAttribute, removeAttribute } = useApp()
  const [showForm, setShowForm] = useState(false)
  const [editAttr, setEditAttr] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [showImport, setShowImport] = useState(false)
  const [name, setName] = useState('')
  const [valueInput, setValueInput] = useState('')
  const [values, setValues] = useState([])
  const [nameError, setNameError] = useState('')

  const openAdd = () => {
    setEditAttr(null); setName(''); setValues([]); setValueInput(''); setNameError('')
    setShowForm(true)
  }
  const openEdit = (attr) => {
    setEditAttr(attr); setName(attr.name); setValues([...attr.values]); setValueInput(''); setNameError('')
    setShowForm(true)
  }
  const addValue = () => {
    const t = valueInput.trim()
    if (!t || values.includes(t)) { setValueInput(''); return }
    setValues(p => [...p, t]); setValueInput('')
  }
  const removeValue = (v) => setValues(p => p.filter(x => x !== v))

  const handleSave = () => {
    if (!name.trim()) { setNameError('Attribute name is required'); return }
    const payload = { name: name.trim(), values }
    if (editAttr) updateAttribute(editAttr.id, payload)
    else addAttribute({ id: crypto.randomUUID(), ...payload })
    setShowForm(false)
  }

  const content = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: '8px' }}>
        <button className="btn btn-primary btn-sm" onClick={openAdd} style={{ flex: 1 }}>+ New Attribute</button>
        <button className="btn btn-secondary btn-sm" onClick={() => setShowImport(true)}>↓ Import</button>
      </div>

      {/* List */}
      {attributes.length === 0 ? (
        <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
          No attributes yet. Create your first one above — e.g. "Nicotine Strength" with values "0mg, 3mg, 6mg, 50mg".
        </div>
      ) : attributes.map(attr => (
        <div key={attr.id} style={{ padding: '12px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{attr.name}</span>
            <div style={{ display: 'flex', gap: '4px' }}>
              <button onClick={() => openEdit(attr)} className="btn btn-ghost btn-sm btn-icon">✏️</button>
              <button onClick={() => setDeleteTarget(attr)} className="btn btn-ghost btn-sm btn-icon"
                onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                onMouseLeave={e => e.currentTarget.style.color = 'inherit'}
              >🗑️</button>
            </div>
          </div>
          {attr.values.length > 0 ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
              {attr.values.map(v => (
                <span key={v} className="tag" style={{ fontSize: '0.72rem' }}>{v}</span>
              ))}
            </div>
          ) : (
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No values defined yet</span>
          )}
        </div>
      ))}

      {/* Inline form */}
      {showForm && (
        <div style={{ padding: '16px', border: '1px solid var(--border-accent)', borderRadius: 'var(--radius-md)', background: 'var(--accent-glow)' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent-text)', marginBottom: '12px' }}>
            {editAttr ? 'Edit Attribute' : 'New Attribute'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <label className="input-label">Name</label>
              <input className="input" placeholder="e.g. Nicotine Strength" value={name}
                onChange={e => { setName(e.target.value); setNameError('') }}
                onKeyDown={e => e.key === 'Enter' && document.getElementById('attr-val-input')?.focus()}
                autoFocus
              />
              {nameError && <p style={{ color: 'var(--danger)', fontSize: '0.75rem', marginTop: '4px' }}>{nameError}</p>}
            </div>
            <div>
              <label className="input-label">Values <span style={{ color: 'var(--text-muted)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(press Enter to add each one)</span></label>
              <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
                <input id="attr-val-input" className="input" placeholder="e.g. 50mg"
                  value={valueInput}
                  onChange={e => setValueInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addValue() } }}
                  style={{ flex: 1 }}
                />
                <button className="btn btn-secondary btn-sm" onClick={addValue}>Add</button>
              </div>
              {values.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {values.map(v => (
                    <div key={v} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '3px 8px 3px 10px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '100px', fontSize: '0.78rem', color: 'var(--text-primary)' }}>
                      {v}
                      <button onClick={() => removeValue(v)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '1rem', lineHeight: 1, padding: '0 0 0 2px' }}
                        onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                        onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                      >×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="btn btn-primary btn-sm" onClick={handleSave}>{editAttr ? 'Save Changes' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}

      {showImport && <ImportModal onClose={() => setShowImport(false)} />}

      {deleteTarget && (
        <Confirm title="Delete Attribute" danger confirmLabel="Delete"
          message={`Delete "${deleteTarget.name}"? Products using this attribute will lose it.`}
          onConfirm={() => { removeAttribute(deleteTarget.id); setDeleteTarget(null) }}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  )

  if (inline) return content
  return <Modal title="Manage Attributes" onClose={onClose} maxWidth="520px">{content}</Modal>
}

function ImportModal({ onClose }) {
  const { attributes, addAttribute } = useApp()
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [mode, setMode] = useState('all') // 'all' | 'select'
  const [done, setDone] = useState(false)
  const [count, setCount] = useState(0)

  const toggle = (id) => setSelectedIds(prev => {
    const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n
  })

  const handleImport = () => {
    // Since attributes are global there's nothing to import from other stores
    // This is a template importer — shows current attributes as a review/restore tool
    // In practice, admin uses this to confirm/duplicate attribute sets
    const toImport = mode === 'all' ? attributes : attributes.filter(a => selectedIds.has(a.id))
    // Already exists — nothing to duplicate; just close
    setCount(toImport.length); setDone(true)
  }

  if (done) return (
    <Modal title="Attributes Ready" onClose={onClose} maxWidth="360px">
      <div style={{ textAlign: 'center', padding: '16px 0' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>✅</div>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
          {count} attribute{count !== 1 ? 's' : ''} confirmed — all are already active globally.
        </p>
        <button className="btn btn-primary btn-sm" onClick={onClose}>Done</button>
      </div>
    </Modal>
  )

  return (
    <Modal title="Import Attributes" onClose={onClose} maxWidth="480px">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          Attributes are global across all stores — they don't need to be imported per location. Any attribute you create here is immediately available when building products at any store.
        </p>
        {attributes.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '260px', overflowY: 'auto' }}>
            {attributes.map(attr => (
              <div key={attr.id} style={{ padding: '10px 12px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '0.88rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '4px' }}>{attr.name}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                  {attr.values.map(v => <span key={v} className="tag" style={{ fontSize: '0.7rem' }}>{v}</span>)}
                </div>
              </div>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '8px', borderTop: '1px solid var(--border)' }}>
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </Modal>
  )
}