import { useState, useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import ProductForm from './ProductForm'
import ImportProducts from './ImportProducts'
import Confirm from '../shared/Confirm'
import CategoryManager from '../categories/CategoryManager'
import AttributeManager from '../attributes/AttributeManager'

export default function ProductSetup() {
  const {
    products, addProduct, updateProduct, removeProduct, bulkUpdateProducts,
    bulkDeleteProducts, updateBrandGroup,
    currentStoreId, currentStore, stores, getStock, currentUser,
    categories, suppliers,
  } = useApp()

  const [search, setSearch] = useState('')
  const [filterCatId, setFilterCatId] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [editProduct, setEditProduct] = useState(null)
  const [prefill, setPrefill] = useState({})
  const [showImport, setShowImport] = useState(false)
  const [showCatManager, setShowCatManager] = useState(false)
  const [showAttrManager, setShowAttrManager] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [expandedGroups, setExpandedGroups] = useState(new Set())
  const [selectMode, setSelectMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [bulkAction, setBulkAction] = useState('')
  const [bulkCategoryId, setBulkCategoryId] = useState('')
  const [bulkPrice, setBulkPrice] = useState('')
  const [bulkSupplierId, setBulkSupplierId] = useState('')
  const [showBulkConfirm, setShowBulkConfirm] = useState(false)
  const [editBrandGroup, setEditBrandGroup] = useState(null)
  const [deleteBrandTarget, setDeleteBrandTarget] = useState(null) // { brandName, products }

  const canEdit = currentUser?.role === 'admin' || currentUser?.role === 'manager'

  const storeProducts = useMemo(() => products.filter(p => p.storeId === currentStoreId), [products, currentStoreId])

  const filtered = useMemo(() => {
    return storeProducts.filter(p => {
      const matchCat = filterCatId === 'all' ? true : filterCatId === 'uncategorised' ? !p.categoryId : p.categoryId === filterCatId
      const term = search.toLowerCase()
      const matchSearch = !term || p.brandName?.toLowerCase().includes(term) || (p.flavour || '').toLowerCase().includes(term) || (p.variantLabel || '').toLowerCase().includes(term)
      return matchCat && matchSearch
    })
  }, [storeProducts, filterCatId, search])

  // Group by brandName
  const brandGroups = useMemo(() => {
    const groups = {}
    filtered.forEach(p => {
      const key = p.brandName || 'Unnamed'
      if (!groups[key]) groups[key] = []
      groups[key].push(p)
    })
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b))
  }, [filtered])

  const catCounts = useMemo(() => {
    const counts = { all: storeProducts.length, uncategorised: storeProducts.filter(p => !p.categoryId).length }
    categories.forEach(c => { counts[c.id] = storeProducts.filter(p => p.categoryId === c.id).length })
    return counts
  }, [storeProducts, categories])

  const toggleGroup = (key) => {
    setExpandedGroups(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  const toggleSelect = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const selectAll = () => setSelectedIds(new Set(filtered.map(p => p.id)))
  const clearSelection = () => { setSelectedIds(new Set()); setSelectMode(false) }

  const openAdd = (pre = {}) => { setEditProduct(null); setPrefill(pre); setShowForm(true) }
  const openEdit = (p) => { setEditProduct(p); setPrefill({}); setShowForm(true) }

  const handleSave = (product) => {
    if (editProduct) updateProduct(product.id, product)
    else addProduct(product)
  }

  const handleDelete = () => {
    if (deleteTarget) { removeProduct(deleteTarget.id); setDeleteTarget(null) }
  }

  const applyBulkAction = () => {
    const ids = [...selectedIds]
    if (bulkAction === 'category') bulkUpdateProducts(ids, { categoryId: bulkCategoryId || null })
    if (bulkAction === 'price') bulkUpdateProducts(ids, { price: parseFloat(parseFloat(bulkPrice).toFixed(2)) })
    if (bulkAction === 'supplier') bulkUpdateProducts(ids, { supplierId: bulkSupplierId })
    if (bulkAction === 'delete') bulkDeleteProducts(ids)
    clearSelection()
    setShowBulkConfirm(false)
    setBulkAction('')
    setBulkCategoryId('')
    setBulkPrice('')
    setBulkSupplierId('')
  }

  if (!currentStoreId) {
    return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>No store assigned to this device.</div>
  }

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>

      {/* ── CATEGORY SIDEBAR ─────────────────────────────── */}
      <aside style={{
        width: '210px', minWidth: '210px',
        borderRight: '1px solid var(--border)',
        background: 'var(--bg-secondary)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
      }}>
        <div style={{ padding: '12px 8px 4px', flexShrink: 0 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', padding: '4px 10px', marginBottom: '4px' }}>
            Categories
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '0 8px' }}>
          {[
            { id: 'all', name: 'All Products', count: catCounts.all },
            ...categories.map(c => ({ id: c.id, name: c.name, count: catCounts[c.id] || 0, isBundle: c.isBundle })),
            ...(catCounts.uncategorised > 0 ? [{ id: 'uncategorised', name: 'Uncategorised', count: catCounts.uncategorised, isWarning: true }] : []),
          ].map(item => {
            const active = filterCatId === item.id
            return (
              <button key={item.id} onClick={() => setFilterCatId(item.id)} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '8px 10px', borderRadius: 'var(--radius-md)', border: 'none',
                background: active ? 'var(--accent-glow)' : 'transparent',
                borderLeft: `3px solid ${active ? 'var(--accent)' : 'transparent'}`,
                color: item.isWarning ? 'var(--warning)' : active ? 'var(--accent-text)' : 'var(--text-secondary)',
                cursor: 'pointer', width: '100%', textAlign: 'left', transition: 'all 0.15s',
                marginBottom: '2px',
              }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.78rem', fontWeight: active ? 700 : 500, letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {item.isWarning && '⚠️ '}{item.name}
                  {item.isBundle && <span style={{ fontSize: '0.6rem', opacity: 0.6 }}>B</span>}
                </span>
                <span style={{ fontSize: '0.68rem', padding: '1px 5px', borderRadius: '8px', background: active ? 'var(--accent)' : 'var(--bg-tertiary)', color: active ? 'var(--text-inverse)' : 'var(--text-muted)', fontWeight: 700 }}>
                  {item.count}
                </span>
              </button>
            )
          })}
        </div>

        {canEdit && (
          <div style={{ padding: '8px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowCatManager(true)} style={{ width: '100%', fontSize: '0.72rem' }}>
              ⚙️ Manage Categories
            </button>
          </div>
        )}
      </aside>

      {/* ── MAIN CONTENT ─────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Toolbar */}
        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '10px', background: 'var(--bg-secondary)', flexShrink: 0 }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: '320px' }}>
            <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}>🔍</span>
            <input className="input" style={{ paddingLeft: '36px' }} placeholder="Search brand or flavour..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px', alignItems: 'center' }}>
            {canEdit && !selectMode && (
              <button className="btn btn-ghost btn-sm" onClick={() => setSelectMode(true)} style={{ fontSize: '0.78rem' }}>
                ☑ Select
              </button>
            )}
            {selectMode && (
              <>
                <button className="btn btn-ghost btn-sm" onClick={selectAll} style={{ fontSize: '0.78rem' }}>Select All</button>
                <button className="btn btn-ghost btn-sm" onClick={clearSelection} style={{ fontSize: '0.78rem', color: 'var(--danger)' }}>Cancel</button>
              </>
            )}
            {canEdit && stores.length > 1 && !selectMode && (
              <button className="btn btn-secondary btn-sm" onClick={() => setShowImport(true)}>↓ Import</button>
            )}
            {!selectMode && (
              <button className="btn btn-secondary btn-sm" onClick={() => setShowAttrManager(true)}>🏷 Attributes</button>
            )}
            {canEdit && !selectMode && (
              <button className="btn btn-primary btn-sm" onClick={() => openAdd()}>+ Add Product</button>
            )}
          </div>
        </div>

        {/* Stats */}
        <div style={{ padding: '6px 16px', background: 'var(--bg-primary)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '16px', flexShrink: 0 }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            <strong style={{ color: 'var(--text-primary)' }}>{brandGroups.length}</strong> brand{brandGroups.length !== 1 ? 's' : ''} · <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong> products
          </span>
          {currentStore && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>📍 {currentStore.name}</span>}
        </div>

        {/* Bulk action toolbar */}
        {selectMode && selectedIds.size > 0 && (
          <div style={{
            padding: '10px 16px', background: 'var(--bg-card)',
            borderBottom: '1px solid var(--border-accent)',
            display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0,
          }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-text)', letterSpacing: '0.06em' }}>
              {selectedIds.size} selected
            </span>
            <div style={{ display: 'flex', gap: '6px', marginLeft: '8px', flexWrap: 'wrap' }}>
              <BulkBtn label="Move to Category" onClick={() => { setBulkAction('category'); setShowBulkConfirm(true) }} />
              <BulkBtn label="Update Price" onClick={() => { setBulkAction('price'); setShowBulkConfirm(true) }} />
              <BulkBtn label="Assign Supplier" onClick={() => { setBulkAction('supplier'); setShowBulkConfirm(true) }} />
              <BulkBtn label="Delete" danger onClick={() => { setBulkAction('delete'); setShowBulkConfirm(true) }} />
            </div>
          </div>
        )}

        {/* Product list */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {brandGroups.length === 0 ? (
            <EmptyState canEdit={canEdit} onAdd={() => openAdd()} onImport={() => setShowImport(true)} hasOtherStores={stores.length > 1} hasProducts={storeProducts.length > 0} />
          ) : brandGroups.map(([brandName, brandProducts]) => {
            const expanded = expandedGroups.has(brandName)
            const cat = categories.find(c => c.id === brandProducts[0]?.categoryId)
            const isBundle = cat?.isBundle || false
            const allSelected = brandProducts.every(p => selectedIds.has(p.id))
            const someSelected = brandProducts.some(p => selectedIds.has(p.id))
            // Bundles don't track stock — only the individual items inside them do
            const totalStock = isBundle ? null : brandProducts.reduce((sum, p) => sum + getStock(currentStoreId, p.id), 0)
            const hasLow = !isBundle && brandProducts.some(p => p.minStock > 0 && getStock(currentStoreId, p.id) <= p.minStock)
            const hasTopup = !isBundle && !hasLow && brandProducts.some(p => p.targetStock > 0 && getStock(currentStoreId, p.id) < p.targetStock)

            return (
              <div key={brandName} style={{ borderBottom: '1px solid var(--border)' }}>
                {/* Brand header row */}
                <div
                  style={{
                    display: 'flex', alignItems: 'center', gap: '10px',
                    padding: '12px 16px',
                    background: expanded ? 'var(--bg-secondary)' : 'var(--bg-primary)',
                    cursor: 'pointer', transition: 'background 0.15s',
                    borderLeft: `3px solid ${hasLow ? 'var(--danger)' : hasTopup ? 'var(--warning)' : 'transparent'}`,
                  }}
                  onClick={() => !selectMode && toggleGroup(brandName)}
                >
                  {selectMode && (
                    <div
                      onClick={e => { e.stopPropagation(); brandProducts.forEach(p => toggleSelect(p.id)) }}
                      style={{
                        width: 18, height: 18, borderRadius: '4px', flexShrink: 0,
                        border: `2px solid ${someSelected ? 'var(--accent)' : 'var(--border)'}`,
                        background: allSelected ? 'var(--accent)' : someSelected ? 'var(--accent-glow)' : 'transparent',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: 'white', fontSize: '0.7rem', cursor: 'pointer',
                      }}
                    >
                      {allSelected && '✓'}
                    </div>
                  )}
                  <span style={{ fontSize: '0.9rem', transition: 'transform 0.2s', display: 'inline-block', transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)', color: 'var(--text-muted)' }}>▶</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.04em', color: 'var(--text-primary)' }}>{brandName}</span>
                      {cat && <span className="tag" style={{ fontSize: '0.68rem' }}>{cat.name}</span>}
                      {cat?.isBundle && <span className="badge badge-accent" style={{ fontSize: '0.62rem' }}>Bundle</span>}
                      {hasLow && <span className="badge badge-danger" style={{ fontSize: '0.62rem' }}>Low Stock</span>}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {brandProducts.length} flavour{brandProducts.length !== 1 ? 's' : ''}
                      {!isBundle && totalStock !== null && ` · Total stock: ${totalStock}`}
                      {isBundle && ' · Stock tracked on individual items'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ color: 'var(--accent-text)', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.9rem', marginRight: '4px' }}>
                      ${brandProducts[0]?.price?.toFixed(2)}
                    </span>
                    {canEdit && !selectMode && (
                      <>
                        <button
                          onClick={e => { e.stopPropagation(); openAdd({ brandName, categoryId: brandProducts[0]?.categoryId, price: brandProducts[0]?.price?.toString() }) }}
                          style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '4px 10px', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '0.72rem', fontFamily: 'var(--font-display)', fontWeight: 600, letterSpacing: '0.04em', whiteSpace: 'nowrap', transition: 'all 0.15s' }}
                          title="Add flavour to this brand"
                          onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent-text)' }}
                          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)' }}
                        >
                          + Flavour
                        </button>
                        <button
                          onClick={e => { e.stopPropagation(); openEdit(brandProducts[0]) }}
                          className="btn btn-ghost btn-sm btn-icon"
                          title="Edit brand"
                          style={{ fontSize: '0.85rem' }}
                        >
                          ✏️
                        </button>
                        <button
                          onClick={e => { e.stopPropagation(); setDeleteBrandTarget({ brandName, products: brandProducts }) }}
                          className="btn btn-ghost btn-sm btn-icon"
                          title="Delete entire brand"
                          style={{ fontSize: '0.85rem' }}
                          onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                          onMouseLeave={e => e.currentTarget.style.color = 'inherit'}
                        >
                          🗑️
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Expanded flavour rows */}
                {expanded && brandProducts.map((p, i) => {
                  const stock = getStock(currentStoreId, p.id)
                  const stockStatus = stock <= p.minStock ? 'danger' : stock < p.targetStock ? 'warning' : 'success'
                  const statusColors = { danger: 'var(--danger)', warning: 'var(--warning)', success: 'var(--success)' }
                  const isSelected = selectedIds.has(p.id)
                  const isBundleItem = isBundle

                  return (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '12px',
                        padding: '10px 16px 10px 44px',
                        background: isSelected ? 'var(--accent-glow)' : i % 2 === 0 ? 'var(--bg-card)' : 'var(--bg-primary)',
                        borderTop: '1px solid var(--border-subtle)',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'var(--bg-hover)' }}
                      onMouseLeave={e => { e.currentTarget.style.background = isSelected ? 'var(--accent-glow)' : i % 2 === 0 ? 'var(--bg-card)' : 'var(--bg-primary)' }}
                    >
                      {selectMode && (
                        <div onClick={() => toggleSelect(p.id)} style={{
                          width: 16, height: 16, borderRadius: '3px', flexShrink: 0,
                          border: `2px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
                          background: isSelected ? 'var(--accent)' : 'transparent',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: 'white', fontSize: '0.65rem', cursor: 'pointer',
                        }}>
                          {isSelected && '✓'}
                        </div>
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ color: 'var(--text-primary)', fontSize: '0.88rem' }}>
                          {p.flavour || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No flavour</span>}
                        </span>
                        {p.variantLabel && <VariantTag label={p.variantLabel} />}
                        {p.unitsPerBox > 1 && (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginLeft: '8px' }}>{p.unitsPerBox}/box</span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <span style={{ color: 'var(--accent-text)', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.85rem', minWidth: '52px', textAlign: 'right' }}>
                          ${p.price?.toFixed(2)}
                        </span>
                        <div style={{ textAlign: 'center', minWidth: '60px' }}>
                          {isBundleItem ? (
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>—</span>
                          ) : (
                            <>
                              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', color: statusColors[stockStatus] }}>{stock}</span>
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.68rem', marginLeft: '4px' }}>/ {p.minStock}</span>
                            </>
                          )}
                        </div>
                        {canEdit && !selectMode && (
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button onClick={() => openEdit(p)} className="btn btn-ghost btn-sm btn-icon" title="Edit" style={{ fontSize: '0.8rem' }}>✏️</button>
                            <button onClick={() => setDeleteTarget(p)} className="btn btn-ghost btn-sm btn-icon" title="Delete" style={{ fontSize: '0.8rem' }}
                              onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                              onMouseLeave={e => e.currentTarget.style.color = 'inherit'}
                            >🗑️</button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>

      {/* ── MODALS ──────────────────────────────────────── */}
      {showForm && (
        <ProductForm product={editProduct} prefill={prefill} storeId={currentStoreId}
          onClose={() => { setShowForm(false); setEditProduct(null); setPrefill({}) }}
          onSave={handleSave}
        />
      )}
      {showImport && <ImportProducts toStoreId={currentStoreId} onClose={() => setShowImport(false)} onDone={() => {}} />}
      {showCatManager && <CategoryManager onClose={() => setShowCatManager(false)} />}
      {showAttrManager && <AttributeManager onClose={() => setShowAttrManager(false)} />}
      {deleteTarget && (
        <Confirm title="Delete Product" danger confirmLabel="Delete"
          message={`Delete "${deleteTarget.brandName}${deleteTarget.flavour ? ` — ${deleteTarget.flavour}` : ''}"? This cannot be undone.`}
          onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)}
        />
      )}

      {deleteBrandTarget && (
        <Confirm
          title="Delete Entire Brand"
          danger
          confirmLabel={`Delete All ${deleteBrandTarget.products.length} Products`}
          message={`This will permanently delete "${deleteBrandTarget.brandName}" and all ${deleteBrandTarget.products.length} flavour${deleteBrandTarget.products.length !== 1 ? 's' : ''} under it. This cannot be undone.`}
          onConfirm={() => {
            bulkDeleteProducts(deleteBrandTarget.products.map(p => p.id))
            setDeleteBrandTarget(null)
          }}
          onCancel={() => setDeleteBrandTarget(null)}
        />
      )}

      {/* Bulk action modal */}
      {showBulkConfirm && (
        <div className="modal-overlay">
          <div className="modal animate-scaleIn" style={{ maxWidth: '420px' }}>
            <div style={{ padding: '24px' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: bulkAction === 'delete' ? 'var(--danger)' : 'var(--text-primary)', margin: '0 0 16px' }}>
                {bulkAction === 'category' && `Move ${selectedIds.size} Products`}
                {bulkAction === 'price' && `Update Price for ${selectedIds.size} Products`}
                {bulkAction === 'supplier' && `Assign Supplier to ${selectedIds.size} Products`}
                {bulkAction === 'delete' && `Delete ${selectedIds.size} Products`}
              </h2>

              {bulkAction === 'category' && (
                <div style={{ marginBottom: '16px' }}>
                  <label className="input-label">Move to Category</label>
                  <select className="select" value={bulkCategoryId} onChange={e => setBulkCategoryId(e.target.value)}>
                    <option value="">— Uncategorised —</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              )}
              {bulkAction === 'price' && (
                <div style={{ marginBottom: '16px' }}>
                  <label className="input-label">New Price</label>
                  <div style={{ position: 'relative', maxWidth: '160px' }}>
                    <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>$</span>
                    <input className="input" style={{ paddingLeft: '26px' }} placeholder="0.00" value={bulkPrice} onChange={e => setBulkPrice(e.target.value.replace(/[^0-9.]/g, ''))} inputMode="decimal" />
                  </div>
                </div>
              )}
              {bulkAction === 'supplier' && (
                <div style={{ marginBottom: '16px' }}>
                  <label className="input-label">Assign Supplier</label>
                  <select className="select" value={bulkSupplierId} onChange={e => setBulkSupplierId(e.target.value)}>
                    <option value="">— No supplier —</option>
                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              )}
              {bulkAction === 'delete' && (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '16px' }}>
                  This will permanently delete {selectedIds.size} product{selectedIds.size !== 1 ? 's' : ''}. This cannot be undone.
                </p>
              )}

              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button className="btn btn-secondary btn-sm" onClick={() => { setShowBulkConfirm(false); setBulkAction('') }}>Cancel</button>
                <button
                  className={`btn btn-sm ${bulkAction === 'delete' ? 'btn-danger' : 'btn-primary'}`}
                  onClick={applyBulkAction}
                  disabled={bulkAction === 'price' && !bulkPrice}
                >
                  {bulkAction === 'delete' ? 'Delete All' : 'Apply'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function BulkBtn({ label, onClick, danger }) {
  return (
    <button onClick={onClick} style={{
      padding: '6px 12px', borderRadius: 'var(--radius-md)',
      border: `1px solid ${danger ? 'var(--danger)' : 'var(--border)'}`,
      background: danger ? 'var(--danger-bg)' : 'var(--bg-secondary)',
      color: danger ? 'var(--danger)' : 'var(--text-secondary)',
      fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 700,
      letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer',
      transition: 'all 0.15s',
    }}>
      {label}
    </button>
  )
}

function EmptyState({ canEdit, onAdd, onImport, hasOtherStores, hasProducts }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '60px 40px', textAlign: 'center' }}>
      <div style={{ fontSize: '3.5rem', marginBottom: '16px' }}>📦</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '8px' }}>
        {hasProducts ? 'No products match your search' : 'No products yet'}
      </div>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '28px', maxWidth: '320px', lineHeight: 1.6 }}>
        {hasProducts ? 'Try adjusting your search or category filter.' : canEdit ? 'Add your first product to get started, or import from another store.' : 'No products have been added to this store yet.'}
      </p>
      {canEdit && !hasProducts && (
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-primary" onClick={onAdd}>+ Add Product</button>
          {hasOtherStores && <button className="btn btn-secondary" onClick={onImport}>↓ Import from Store</button>}
        </div>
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