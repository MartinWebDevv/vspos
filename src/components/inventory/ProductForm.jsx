import { useState } from 'react'
import { useApp } from '../../context/AppContext'
import Modal from '../shared/Modal'
import CategoryManager from '../categories/CategoryManager'

const newFlavour = (price, minStock, targetStock) => ({
  id: crypto.randomUUID(),
  flavour: '',
  price: price || '',
  minStock: minStock ?? 5,
  targetStock: targetStock ?? 20,
})

export default function ProductForm({ product, storeId, onClose, onSave, onSaveMultiple, prefill = {} }) {
  const { suppliers, categories, attributes, addProducts } = useApp()
  const [showCatManager, setShowCatManager] = useState(false)

  const [brandName, setBrandName] = useState(product?.brandName || prefill.brandName || '')
  const [categoryId, setCategoryId] = useState(product?.categoryId || prefill.categoryId || '')
  const [unitsPerBox, setUnitsPerBox] = useState(product?.unitsPerBox ?? 1)
  const [supplierId, setSupplierId] = useState(product?.supplierId || '')
  const [costPrice, setCostPrice] = useState(product?.costPrice?.toString() || '')
  const [bundleCount, setBundleCount] = useState(product?.bundleCount ?? 2)
  const [bundleCategories, setBundleCategories] = useState(product?.bundleCategories ?? [])
  const [basePrice, setBasePrice] = useState(product?.price?.toString() || prefill.price || '')
  const [baseMin, setBaseMin] = useState(product?.minStock ?? 5)
  const [baseTarget, setBaseTarget] = useState(product?.targetStock ?? 20)
  // variantConfig: { [attrId]: string[] } — which values of each attribute apply to this product
  // e.g. { 'nic-strength-id': ['0mg', '3mg', '6mg'] }
  // Each selected value will create a separate product entry (variant)
  const [variantConfig, setVariantConfig] = useState(() => {
    // If editing, reconstruct from product's variantAttrId + variantLabel
    if (product?.variantAttrId && product?.variantLabel) {
      return { [product.variantAttrId]: [product.variantLabel] }
    }
    return {}
  })
  const [flavours, setFlavours] = useState(() => {
    if (product) {
      return [{ id: crypto.randomUUID(), flavour: product.flavour || '', price: product.price?.toString() || '', minStock: product.minStock ?? 5, targetStock: product.targetStock ?? 20 }]
    }
    return [newFlavour(prefill.price || '', 5, 20)]
  })
  const [errors, setErrors] = useState({})

  const selectedCat = categories.find(c => c.id === categoryId)
  const isBundle = selectedCat?.isBundle || false
  const nonBundleCats = categories.filter(c => !c.isBundle)
  const isEditing = !!product

  const addFlavour = () => setFlavours(f => [...f, newFlavour(basePrice, baseMin, baseTarget)])
  const removeFlavour = (id) => setFlavours(f => f.filter(fl => fl.id !== id))
  const updateFlavour = (id, field, value) => {
    setFlavours(f => f.map(fl => fl.id === id ? { ...fl, [field]: value } : fl))
    setErrors(e => ({ ...e, [`flavour_${id}_${field}`]: undefined }))
  }
  const applyBaseToAll = () => {
    setFlavours(f => f.map(fl => ({ ...fl, price: basePrice, minStock: baseMin, targetStock: baseTarget })))
  }
  const toggleBundleCat = (catId) => {
    setBundleCategories(prev => prev.includes(catId) ? prev.filter(c => c !== catId) : [...prev, catId])
  }

  const validate = () => {
    const errs = {}
    if (!brandName.trim()) errs.brandName = 'Brand name is required'
    if (!categoryId) errs.categoryId = 'Please select a category'
    if (isBundle && bundleCategories.length === 0) errs.bundleCategories = 'Select at least one category'
    flavours.forEach(fl => {
      if (!fl.price || isNaN(parseFloat(fl.price)) || parseFloat(fl.price) < 0)
        errs[`flavour_${fl.id}_price`] = 'Valid price required'
      if (parseInt(fl.minStock) > parseInt(fl.targetStock))
        errs[`flavour_${fl.id}_targetStock`] = 'Target > minimum'
    })
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSave = () => {
    if (!validate()) return

    // Build list of variants — each attrId+value combo
    // e.g. Nicotine Strength: ['0mg','3mg','6mg'] → 3 variants
    // Multiple attrs → cartesian product (rare but supported)
    const variantEntries = Object.entries(variantConfig).filter(([, vals]) => vals.length > 0)

    const buildBase = (fl) => ({
      brandName: brandName.trim(), categoryId,
      flavour: fl.flavour,
      price: parseFloat(parseFloat(fl.price).toFixed(2)),
      minStock: parseInt(fl.minStock) || 0,
      targetStock: parseInt(fl.targetStock) || 0,
      unitsPerBox: parseInt(unitsPerBox) || 1,
      supplierId,
      bundleCount: parseInt(bundleCount) || 2,
      bundleCategories,
      storeId,
      costPrice: costPrice ? parseFloat(parseFloat(costPrice).toFixed(2)) : null,
    })

    if (isEditing) {
      const fl = flavours[0]
      onSave({
        ...product,
        ...buildBase(fl),
        variantAttrId: product.variantAttrId || null,
        variantLabel: product.variantLabel || null,
      })
    } else {
      // For each flavour × each variant value → one product
      const newProducts = []
      flavours.forEach(fl => {
        if (variantEntries.length === 0) {
          // No variants — single product per flavour
          newProducts.push({ id: crypto.randomUUID(), ...buildBase(fl), variantAttrId: null, variantLabel: null })
        } else {
          // One product per variant value
          // For now support single attribute variants (most common case)
          const [attrId, vals] = variantEntries[0]
          vals.forEach(val => {
            newProducts.push({
              id: crypto.randomUUID(),
              ...buildBase(fl),
              variantAttrId: attrId,
              variantLabel: val,
            })
          })
        }
      })
      addProducts(newProducts)
    }
    onClose()
  }

  const inp = { padding: '8px 10px', fontSize: '0.85rem' }

  // If category manager is open, show it instead (clean stack — no overlap)
  if (showCatManager) {
    return <CategoryManager onClose={() => setShowCatManager(false)} />
  }

  return (
    <Modal title={isEditing ? 'Edit Product' : 'Add Product'} onClose={onClose} maxWidth="620px">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

        {/* Brand Name */}
        <div>
          <label className="input-label">Brand Name *</label>
          <input className="input" placeholder="e.g. Fogger Kits" value={brandName} autoFocus
            onChange={e => { setBrandName(e.target.value); setErrors(er => ({ ...er, brandName: undefined })) }} />
          {errors.brandName && <Err>{errors.brandName}</Err>}
        </div>

        {/* Category */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <label className="input-label" style={{ margin: 0 }}>Category *</label>
            <button onClick={() => setShowCatManager(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-text)', fontSize: '0.72rem', fontFamily: 'var(--font-display)', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              + Manage Categories
            </button>
          </div>
          {categories.length === 0 ? (
            <div style={{ padding: '12px', background: 'var(--bg-secondary)', border: '1px dashed var(--border)', borderRadius: 'var(--radius-md)', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              No categories yet.{' '}
              <button onClick={() => setShowCatManager(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-text)', fontWeight: 600 }}>
                Create one first →
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {categories.map(cat => {
                const active = categoryId === cat.id
                return (
                  <button key={cat.id} onClick={() => { setCategoryId(cat.id); setBundleCategories([]) }} style={{
                    padding: '6px 14px', borderRadius: '100px',
                    border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                    background: active ? 'var(--accent)' : 'var(--bg-secondary)',
                    color: active ? 'var(--text-inverse)' : 'var(--text-secondary)',
                    fontFamily: 'var(--font-display)', fontSize: '0.78rem', fontWeight: 600,
                    letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', transition: 'all 0.15s',
                    display: 'flex', alignItems: 'center', gap: '5px',
                  }}>
                    {cat.name}
                    {cat.isBundle && <span style={{ opacity: 0.7, fontSize: '0.62rem' }}>BUNDLE</span>}
                  </button>
                )
              })}
            </div>
          )}
          {errors.categoryId && <Err>{errors.categoryId}</Err>}
        </div>

        {/* Bundle config */}
        {isBundle && (
          <div style={{ padding: '14px', background: 'var(--accent-glow)', border: '1px solid var(--accent)', borderRadius: 'var(--radius-md)' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent-text)', marginBottom: '10px' }}>Bundle Configuration</div>
            <div style={{ marginBottom: '12px' }}>
              <label className="input-label">Number of Items in Bundle</label>
              <input className="input" type="number" min="2" max="20" value={bundleCount} onChange={e => setBundleCount(e.target.value)} style={{ maxWidth: '110px', ...inp }} />
            </div>
            <div>
              <label className="input-label" style={{ marginBottom: '6px', display: 'block' }}>Staff Can Pick From *</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {nonBundleCats.map(cat => {
                  const sel = bundleCategories.includes(cat.id)
                  return (
                    <button key={cat.id} onClick={() => toggleBundleCat(cat.id)} style={{
                      padding: '5px 12px', borderRadius: '100px',
                      border: `1px solid ${sel ? 'var(--accent)' : 'var(--border)'}`,
                      background: sel ? 'var(--accent)' : 'var(--bg-secondary)',
                      color: sel ? 'var(--text-inverse)' : 'var(--text-secondary)',
                      fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 600,
                      letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', transition: 'all 0.15s',
                    }}>{cat.name}</button>
                  )
                })}
              </div>
              {errors.bundleCategories && <Err>{errors.bundleCategories}</Err>}
            </div>
          </div>
        )}

        {/* Apply to all defaults bar — only when multiple flavours */}
        {!isEditing && flavours.length > 1 && (
          <div style={{ padding: '12px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>
              Defaults — Apply to All Flavours
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px 70px 70px auto', gap: '8px', alignItems: 'flex-end' }}>
              <div />
              <div>
                <label className="input-label" style={{ fontSize: '0.62rem' }}>Price</label>
                <PriceInput value={basePrice} onChange={setBasePrice} style={inp} />
              </div>
              <div>
                <label className="input-label" style={{ fontSize: '0.62rem' }}>Min 🔴</label>
                <input className="input" style={inp} type="number" min="0" value={baseMin} onChange={e => setBaseMin(parseInt(e.target.value) || 0)} />
              </div>
              <div>
                <label className="input-label" style={{ fontSize: '0.62rem' }}>Target 🟡</label>
                <input className="input" style={inp} type="number" min="0" value={baseTarget} onChange={e => setBaseTarget(parseInt(e.target.value) || 0)} />
              </div>
              <button onClick={applyBaseToAll} style={{ padding: '8px 10px', borderRadius: 'var(--radius-md)', border: '1px solid var(--accent)', background: 'var(--accent-glow)', color: 'var(--accent-text)', cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: 'var(--font-display)', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', marginTop: '18px' }}>
                Apply All
              </button>
            </div>
          </div>
        )}

        {/* Flavours */}
        <div>
          <label className="input-label">Flavours</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {/* Column headers */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px 70px 70px 28px', gap: '6px', padding: '0 2px' }}>
              {['Flavour (optional)', 'Price', 'Min 🔴', 'Target 🟡', ''].map((h, i) => (
                <div key={i} style={{ fontFamily: 'var(--font-display)', fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{h}</div>
              ))}
            </div>

            {flavours.map(fl => (
              <div key={fl.id} style={{ display: 'grid', gridTemplateColumns: '1fr 90px 70px 70px 28px', gap: '6px', alignItems: 'flex-start' }}>
                <input className="input" style={inp} placeholder="e.g. Blueberry Ice" value={fl.flavour}
                  onChange={e => updateFlavour(fl.id, 'flavour', e.target.value)} />
                <div>
                  <PriceInput value={fl.price} onChange={v => updateFlavour(fl.id, 'price', v)} style={inp} />
                  {errors[`flavour_${fl.id}_price`] && <Err small>{errors[`flavour_${fl.id}_price`]}</Err>}
                </div>
                <input className="input" style={inp} type="number" min="0" value={fl.minStock}
                  onChange={e => updateFlavour(fl.id, 'minStock', parseInt(e.target.value) || 0)} />
                <div>
                  <input className="input" style={inp} type="number" min="0" value={fl.targetStock}
                    onChange={e => updateFlavour(fl.id, 'targetStock', parseInt(e.target.value) || 0)} />
                  {errors[`flavour_${fl.id}_targetStock`] && <Err small>{errors[`flavour_${fl.id}_targetStock`]}</Err>}
                </div>
                <button onClick={() => removeFlavour(fl.id)} disabled={flavours.length === 1}
                  style={{ background: 'none', border: 'none', cursor: flavours.length === 1 ? 'default' : 'pointer', color: flavours.length === 1 ? 'var(--border)' : 'var(--text-muted)', fontSize: '1.1rem', lineHeight: 1, padding: '8px 0', transition: 'color 0.15s' }}
                  onMouseEnter={e => { if (flavours.length > 1) e.currentTarget.style.color = 'var(--danger)' }}
                  onMouseLeave={e => { e.currentTarget.style.color = flavours.length === 1 ? 'var(--border)' : 'var(--text-muted)' }}
                >×</button>
              </div>
            ))}
          </div>

          {!isEditing && (
            <button onClick={addFlavour} style={{
              marginTop: '8px', display: 'flex', alignItems: 'center', gap: '6px',
              background: 'none', border: '1px dashed var(--border)', borderRadius: 'var(--radius-md)',
              color: 'var(--text-muted)', cursor: 'pointer', padding: '8px 14px', width: '100%',
              fontFamily: 'var(--font-display)', fontSize: '0.75rem', fontWeight: 600,
              letterSpacing: '0.06em', textTransform: 'uppercase', transition: 'all 0.15s',
            }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent-text)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-muted)' }}
            >
              + Add Another Flavour
            </button>
          )}
        </div>

        {/* Units per box + supplier + cost price */}
        {!isBundle && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
            <div>
              <label className="input-label">Units per Box</label>
              <input className="input" style={inp} type="number" min="1" value={unitsPerBox} onChange={e => setUnitsPerBox(e.target.value)} />
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '3px' }}>1 = sold individually</p>
            </div>
            <div>
              <label className="input-label">Supplier <span style={{ color: 'var(--text-muted)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span></label>
              <select className="select" style={inp} value={supplierId} onChange={e => setSupplierId(e.target.value)}>
                <option value="">— No supplier —</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Cost Price <span style={{ color: 'var(--text-muted)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span></label>
              <PriceInput value={costPrice} onChange={setCostPrice} style={inp} />
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '3px' }}>Used for margin reports</p>
            </div>
          </div>
        )}

        {/* Summary */}
        {!isEditing && flavours.length > 1 && (
          <div style={{ padding: '10px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Creating <strong style={{ color: 'var(--accent-text)' }}>{flavours.length} products</strong> under <strong style={{ color: 'var(--text-primary)' }}>{brandName || 'this brand'}</strong>
          </div>
        )}

        {/* Variants — pick attribute type then which values apply */}
        {/* When editing a variant product, show read-only info only — variant structure
            is changed by creating/deleting products, not through the edit form */}
        {attributes.length > 0 && !isBundle && (
          isEditing && product?.variantAttrId ? (
            <div style={{ padding: '10px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)' }}>
              <label className="input-label" style={{ marginBottom: '4px', display: 'block' }}>Variant</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  {(() => {
                    const attr = attributes.find(a => a.id === product.variantAttrId)
                    return attr ? `${attr.name}: ` : ''
                  })()}
                </span>
                <span style={{
                  fontSize: '0.82rem', padding: '2px 10px', borderRadius: '100px',
                  background: 'var(--accent-glow)', color: 'var(--accent-text)',
                  border: '1px solid var(--border-accent)', fontWeight: 700,
                }}>
                  {product.variantLabel}
                </span>
              </div>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                To add or remove variants, create or delete products from the inventory screen.
              </p>
            </div>
          ) : !isEditing && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <label className="input-label">
                Variants <span style={{ color: 'var(--text-muted)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span>
              </label>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px', lineHeight: 1.5 }}>
                Select an attribute type, then choose which values apply. Each value becomes a separate inventory item with its own stock count.
              </p>
            </div>

            {/* Step 1 — pick attribute type */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {attributes.map(attr => {
                const isSelected = !!variantConfig[attr.id]
                return (
                  <button key={attr.id}
                    onClick={() => setVariantConfig(prev => {
                      if (prev[attr.id]) { const { [attr.id]: _, ...rest } = prev; return rest }
                      return { ...prev, [attr.id]: [] }
                    })}
                    style={{
                      padding: '6px 14px', borderRadius: '100px', cursor: 'pointer', fontSize: '0.82rem',
                      border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
                      background: isSelected ? 'var(--accent)' : 'var(--bg-secondary)',
                      color: isSelected ? 'var(--text-inverse)' : 'var(--text-secondary)',
                      fontFamily: 'var(--font-display)', fontWeight: 600, letterSpacing: '0.04em',
                      transition: 'all 0.12s',
                    }}
                  >
                    {isSelected ? '✓ ' : ''}{attr.name}
                  </button>
                )
              })}
            </div>

            {/* Step 2 — pick which values from each selected attribute */}
            {Object.entries(variantConfig).map(([attrId, selectedVals]) => {
              const attr = attributes.find(a => a.id === attrId)
              if (!attr) return null
              const variantCount = selectedVals.length * flavours.length
              return (
                <div key={attrId} style={{ padding: '12px 14px', background: 'var(--accent-glow)', border: '1px solid var(--border-accent)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent-text)', marginBottom: '8px' }}>
                    {attr.name} — which values apply to this product?
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {attr.values.map(val => {
                      const active = selectedVals.includes(val)
                      return (
                        <button key={val}
                          onClick={() => setVariantConfig(prev => ({
                            ...prev,
                            [attrId]: active
                              ? prev[attrId].filter(v => v !== val)
                              : [...(prev[attrId] || []), val]
                          }))}
                          style={{
                            padding: '5px 12px', borderRadius: '100px', cursor: 'pointer', fontSize: '0.82rem',
                            border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                            background: active ? 'var(--accent)' : 'var(--bg-card)',
                            color: active ? 'var(--text-inverse)' : 'var(--text-secondary)',
                            fontWeight: active ? 700 : 400,
                            transition: 'all 0.12s',
                          }}
                        >
                          {active ? '✓ ' : ''}{val}
                        </button>
                      )
                    })}
                  </div>
                  {selectedVals.length > 0 && (
                    <div style={{ marginTop: '8px', fontSize: '0.75rem', color: 'var(--accent-text)', fontStyle: 'italic' }}>
                      {variantCount} product{variantCount !== 1 ? 's' : ''} will be created ({selectedVals.length} variant{selectedVals.length !== 1 ? 's' : ''} × {flavours.length} flavour{flavours.length !== 1 ? 's' : ''})
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          ) // end !isEditing branch
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '8px', borderTop: '1px solid var(--border)' }}>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>
            {isEditing ? 'Save Changes' : (() => {
              const variantVals = Object.values(variantConfig).flat()
              const total = variantVals.length > 0 ? flavours.length * variantVals.length : flavours.length
              return total > 1 ? `Add ${total} Products` : 'Add Product'
            })()}
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ── Small helpers ──────────────────────────────────────────
function PriceInput({ value, onChange, style }) {
  return (
    <div style={{ position: 'relative' }}>
      <span style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '0.85rem', pointerEvents: 'none' }}>$</span>
      <input className="input" style={{ paddingLeft: '20px', ...style }} placeholder="0.00" value={value}
        onChange={e => onChange(e.target.value.replace(/[^0-9.]/g, ''))} inputMode="decimal" />
    </div>
  )
}

function Err({ children, small }) {
  return <p style={{ color: 'var(--danger)', fontSize: small ? '0.68rem' : '0.78rem', marginTop: '3px' }}>{children}</p>
}