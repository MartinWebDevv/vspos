import { useState } from 'react'
import { useApp } from '../../context/AppContext'
import Modal from '../shared/Modal'
import Confirm from '../shared/Confirm'

export default function CategoryManager({ onClose, inline = false }) {
  const { categories, products, addCategory, updateCategory, removeCategory } = useApp()
  const [showForm, setShowForm] = useState(false)
  const [editCat, setEditCat] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [name, setName] = useState('')
  const [isBundle, setIsBundle] = useState(false)
  const [error, setError] = useState('')

  const openAdd = () => { setEditCat(null); setName(''); setIsBundle(false); setError(''); setShowForm(true) }
  const openEdit = (cat) => { setEditCat(cat); setName(cat.name); setIsBundle(cat.isBundle); setError(''); setShowForm(true) }

  const handleSave = () => {
    if (!name.trim()) { setError('Category name is required'); return }
    if (!editCat && categories.find(c => c.name.toLowerCase() === name.trim().toLowerCase())) {
      setError('A category with this name already exists'); return
    }
    if (editCat) {
      updateCategory(editCat.id, { name: name.trim(), isBundle })
    } else {
      addCategory({ id: crypto.randomUUID(), name: name.trim(), isBundle })
    }
    setShowForm(false)
  }

  const handleDelete = () => {
    if (deleteTarget) { removeCategory(deleteTarget.id); setDeleteTarget(null) }
  }

  const getProductCount = (catId) => products.filter(p => p.categoryId === catId).length

  const content = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
      {/* Add button */}
      <div style={{ padding: inline ? '0 0 12px' : '0 0 16px', borderBottom: '1px solid var(--border)', marginBottom: '8px' }}>
        <button className="btn btn-primary btn-sm" onClick={openAdd} style={{ width: '100%' }}>
          + New Category
        </button>
      </div>

      {/* Category list */}
      {categories.length === 0 ? (
        <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          No categories yet. Create your first one above.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {categories.map(cat => {
            const count = getProductCount(cat.id)
            return (
              <div key={cat.id} style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                padding: '10px 12px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)',
                background: 'var(--bg-secondary)',
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 500, fontSize: '0.9rem' }}>{cat.name}</span>
                    {cat.isBundle && (
                      <span className="badge badge-accent" style={{ fontSize: '0.65rem' }}>Bundle</span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {count} product{count !== 1 ? 's' : ''}
                  </div>
                </div>
                <button onClick={() => openEdit(cat)} className="btn btn-ghost btn-sm btn-icon" title="Edit">✏️</button>
                <button
                  onClick={() => setDeleteTarget(cat)}
                  className="btn btn-ghost btn-sm btn-icon"
                  title="Delete"
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'inherit'}
                >🗑️</button>
              </div>
            )
          })}
        </div>
      )}

      {/* Inline form */}
      {showForm && (
        <div style={{
          marginTop: '12px', padding: '16px',
          border: '1px solid var(--border-accent)',
          borderRadius: 'var(--radius-md)',
          background: 'var(--accent-glow)',
        }}>
          <div style={{
            fontFamily: 'var(--font-display)', fontSize: '0.75rem', fontWeight: 700,
            letterSpacing: '0.1em', textTransform: 'uppercase',
            color: 'var(--accent-text)', marginBottom: '12px'
          }}>
            {editCat ? 'Edit Category' : 'New Category'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <label className="input-label">Category Name</label>
              <input
                className="input"
                placeholder="e.g. Disposables"
                value={name}
                onChange={e => { setName(e.target.value); setError('') }}
                autoFocus
                onKeyDown={e => { if (e.key === 'Enter') handleSave() }}
              />
              {error && <p style={{ color: 'var(--danger)', fontSize: '0.78rem', marginTop: '4px' }}>{error}</p>}
            </div>
            <div style={{
              display: 'flex', alignItems: 'center', gap: '10px',
              padding: '10px 12px',
              background: 'var(--bg-secondary)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border)',
              cursor: 'pointer',
            }} onClick={() => setIsBundle(b => !b)}>
              <div style={{
                width: 36, height: 20, borderRadius: '10px',
                background: isBundle ? 'var(--accent)' : 'var(--bg-tertiary)',
                border: `2px solid ${isBundle ? 'var(--accent)' : 'var(--border)'}`,
                position: 'relative', transition: 'all 0.2s', flexShrink: 0,
              }}>
                <div style={{
                  width: 14, height: 14, borderRadius: '50%',
                  background: 'white',
                  position: 'absolute', top: '1px',
                  left: isBundle ? '18px' : '1px',
                  transition: 'left 0.2s',
                }} />
              </div>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                  Bundle Category
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Products in this category can contain multiple items
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="btn btn-primary btn-sm" onClick={handleSave}>
                {editCat ? 'Save' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )

  if (deleteTarget) {
    const count = getProductCount(deleteTarget.id)
    return (
      <Confirm
        title="Delete Category"
        danger
        confirmLabel="Delete"
        message={count > 0
          ? `"${deleteTarget.name}" has ${count} product${count !== 1 ? 's' : ''}. They will become Uncategorised until reassigned. Continue?`
          : `Delete "${deleteTarget.name}"? This cannot be undone.`
        }
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    )
  }

  if (inline) return content

  return (
    <Modal title="Manage Categories" onClose={onClose} maxWidth="480px">
      {content}
    </Modal>
  )
}