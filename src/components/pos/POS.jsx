import { useState, useMemo, useCallback, useEffect } from 'react'
import { useApp } from '../../context/AppContext'
import Cart from './Cart'
import BundlePicker from './BundlePicker'
import AttributePicker from './AttributePicker'
import VariantPicker from './VariantPicker'
import CheckoutModal from './CheckoutModal'
import HoldModal from './HoldModal'
import CustomerModal from './CustomerModal'

export default function POS() {
  const { products, categories, attributes, getStock, currentStoreId, currentUser, heldOrders, removeHeldOrder, settings, pendingResume, setPendingResume } = useApp()

  const [search, setSearch] = useState('')
  const [filterCatId, setFilterCatId] = useState('all')
  const [cartItems, setCartItems] = useState([])
  const [orderDiscount, setOrderDiscount] = useState({ type: 'none', value: '' })
  const [bundleProduct, setBundleProduct] = useState(null)
  const [attributeProduct, setAttributeProduct] = useState(null)
  const [variantGroup, setVariantGroup] = useState(null) // { flavour, brandName, variants: Product[] }
  const [showCheckout, setShowCheckout] = useState(false)
  const [showHold, setShowHold] = useState(false)
  const [showCustomer, setShowCustomer] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  // Persists across transactions for the session — staff don't re-type name every sale
  const [servedBy, setServedBy] = useState(currentUser?.name || '')

  // Pick up any order resumed from the Held Orders screen
  useEffect(() => {
    if (pendingResume) {
      setCartItems(pendingResume.items || [])
      setOrderDiscount(pendingResume.discount || { type: 'none', value: '' })
      setSelectedCustomer(pendingResume.customer || null)
      setPendingResume(null)
    }
  }, [pendingResume, setPendingResume])

  // ── Store products ─────────────────────────────────────
  const storeProducts = useMemo(() =>
    products.filter(p => p.storeId === currentStoreId),
    [products, currentStoreId]
  )

  // ── Filtered product grid ──────────────────────────────
  const filtered = useMemo(() => {
    return storeProducts.filter(p => {
      const cat = categories.find(c => c.id === p.categoryId)
      if (filterCatId !== 'all' && p.categoryId !== filterCatId) return false
      const term = search.toLowerCase()
      if (term && !p.brandName?.toLowerCase().includes(term) && !(p.flavour || '').toLowerCase().includes(term) && !(p.variantLabel || '').toLowerCase().includes(term)) return false
      return true
    })
  }, [storeProducts, categories, filterCatId, search])

  // Group by brand for display
  // Products sharing brandName + flavour + variantAttrId are variants — grouped as one tile
  const brandGroups = useMemo(() => {
    const groups = {}
    filtered.forEach(p => {
      const brandKey = `${p.brandName}__${p.categoryId}`
      if (!groups[brandKey]) groups[brandKey] = { brandName: p.brandName, categoryId: p.categoryId, flavourGroups: {} }

      // Within the brand, group by flavour
      const flavourKey = p.variantAttrId ? `${p.flavour}__VARIANT__${p.variantAttrId}` : p.id
      if (!groups[brandKey].flavourGroups[flavourKey]) {
        groups[brandKey].flavourGroups[flavourKey] = {
          isVariantGroup: !!p.variantAttrId,
          variantAttrId: p.variantAttrId || null,
          flavour: p.flavour,
          brandName: p.brandName,
          categoryId: p.categoryId,
          variants: [],         // all variant products under this flavour
          singleProduct: null,  // for non-variant products
        }
      }
      if (p.variantAttrId) {
        groups[brandKey].flavourGroups[flavourKey].variants.push(p)
      } else {
        groups[brandKey].flavourGroups[flavourKey].singleProduct = p
      }
    })
    return Object.values(groups)
      .sort((a, b) => a.brandName.localeCompare(b.brandName))
      .map(g => ({ ...g, flavourEntries: Object.values(g.flavourGroups) }))
  }, [filtered])

  // ── Cart helpers ───────────────────────────────────────
  const addToCart = useCallback((product, bundleItems = null) => {
    setCartItems(prev => {
      const key = bundleItems ? null : product.id
      if (key) {
        const existing = prev.find(i => i.productId === key && !i.bundleItems)
        if (existing) return prev.map(i => i.productId === key && !i.bundleItems ? { ...i, qty: i.qty + 1 } : i)
      }
      return [...prev, {
        id: crypto.randomUUID(),
        productId: product.id,
        brandName: product.brandName,
        flavour: product.flavour,
        variantLabel: product.variantLabel || null,
        price: product.price,
        qty: 1,
        itemDiscount: { type: 'none', value: '' },
        bundleItems,
      }]
    })
  }, [])

  const updateQty = useCallback((id, qty) => {
    if (qty <= 0) {
      setCartItems(prev => prev.filter(i => i.id !== id))
    } else {
      setCartItems(prev => prev.map(i => i.id === id ? { ...i, qty } : i))
    }
  }, [])

  const removeItem = useCallback((id) => {
    setCartItems(prev => prev.filter(i => i.id !== id))
  }, [])

  const updateItemDiscount = useCallback((id, discount) => {
    setCartItems(prev => prev.map(i => i.id === id ? { ...i, itemDiscount: discount } : i))
  }, [])

  const clearCart = useCallback(() => {
    setCartItems([])
    setOrderDiscount({ type: 'none', value: '' })
    setSelectedCustomer(null)
  }, [])

  // Resume held order is now handled via pendingResume in context
  // (set by HeldOrders screen, consumed by useEffect above)

  // Handle product tap
  const handleProductTap = useCallback((product) => {
    const cat = categories.find(c => c.id === product.categoryId)
    if (cat?.isBundle) {
      setBundleProduct(product)
    } else {
      addToCart(product)
    }
  }, [categories, addToCart])

  const handleFlavourTap = useCallback((entry) => {
    if (entry.isVariantGroup) {
      setVariantGroup({ flavour: entry.flavour, brandName: entry.brandName, variants: entry.variants })
    } else {
      handleProductTap(entry.singleProduct)
    }
  }, [handleProductTap])

  const storeHeldOrders = heldOrders.filter(o => o.storeId === currentStoreId)

  if (!currentStoreId) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
        No store assigned to this device.
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden', background: 'var(--bg-primary)' }}>

      {/* ── LEFT: Product browser ─────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRight: '1px solid var(--border)' }}>

        {/* Search + category bar */}
        <div style={{ padding: '10px 12px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          <div style={{ position: 'relative', marginBottom: '8px' }}>
            <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}>🔍</span>
            <input
              className="input"
              style={{ paddingLeft: '36px' }}
              placeholder="Search brand or flavour..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {/* Category pills */}
          <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '2px' }}>
            {[{ id: 'all', name: 'All' }, ...categories].map(cat => {
              const active = filterCatId === cat.id
              return (
                <button key={cat.id} onClick={() => setFilterCatId(cat.id)} style={{
                  padding: '5px 12px', borderRadius: '100px', flexShrink: 0,
                  border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                  background: active ? 'var(--accent)' : 'var(--bg-tertiary)',
                  color: active ? 'var(--text-inverse)' : 'var(--text-secondary)',
                  fontFamily: 'var(--font-display)', fontSize: '0.75rem', fontWeight: 600,
                  letterSpacing: '0.04em', textTransform: 'uppercase',
                  cursor: 'pointer', transition: 'all 0.15s',
                }}>
                  {cat.name}
                </button>
              )
            })}
          </div>
        </div>

        {/* Product grid */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>
          {storeProducts.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', textAlign: 'center' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>📦</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '6px' }}>No Products Yet</div>
              <div style={{ fontSize: '0.85rem' }}>Add products in the Inventory screen first.</div>
            </div>
          ) : brandGroups.length === 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              No products match your search.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {brandGroups.map(group => {
                const cat = categories.find(c => c.id === group.categoryId)
                return (
                  <div key={`${group.brandName}__${group.categoryId}`} style={{
                    background: 'var(--bg-card)', border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-lg)', overflow: 'hidden',
                  }}>
                    {/* Brand header */}
                    <div style={{
                      padding: '8px 12px', background: 'var(--bg-secondary)',
                      borderBottom: '1px solid var(--border)',
                      display: 'flex', alignItems: 'center', gap: '8px',
                    }}>
                      <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.88rem', fontWeight: 700, letterSpacing: '0.04em', color: 'var(--text-primary)' }}>
                        {group.brandName}
                      </span>
                      {cat && <span className="tag" style={{ fontSize: '0.65rem' }}>{cat.name}</span>}
                      {cat?.isBundle && <span className="badge badge-accent" style={{ fontSize: '0.6rem' }}>Bundle</span>}
                    </div>

                    {/* Flavour tiles */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '1px', background: 'var(--border)' }}>
                      {group.flavourEntries.map(entry => {
                        const p = entry.singleProduct
                        const isVariant = entry.isVariantGroup

                        // For variant groups: combined stock across all variants
                        const totalStock = isVariant
                          ? entry.variants.reduce((s, v) => s + getStock(currentStoreId, v.id), 0)
                          : getStock(currentStoreId, p?.id)
                        const outOfStock = !cat?.isBundle && totalStock <= 0
                        // For variants: low stock if ANY variant is at or below its minStock
                        const lowStock = !cat?.isBundle && !outOfStock && (
                          isVariant
                            ? entry.variants.some(v => v.minStock > 0 && getStock(currentStoreId, v.id) <= v.minStock)
                            : p && p.minStock > 0 && totalStock <= p.minStock
                        )

                        return (
                          <button
                            key={isVariant ? `variant__${entry.flavour}__${entry.variantAttrId}` : p?.id}
                            onClick={() => !outOfStock && handleFlavourTap(entry)}
                            style={{
                              background: outOfStock ? 'var(--bg-tertiary)' : 'var(--bg-card)',
                              border: 'none',
                              borderTop: lowStock ? '2px solid var(--warning)' : outOfStock ? 'none' : 'none',
                              padding: '10px 12px',
                              cursor: outOfStock ? 'not-allowed' : 'pointer',
                              textAlign: 'left', transition: 'background 0.15s',
                              opacity: outOfStock ? 0.5 : 1,
                              display: 'flex', flexDirection: 'column', gap: '4px',
                            }}
                            onMouseEnter={e => { if (!outOfStock) e.currentTarget.style.background = 'var(--bg-hover)' }}
                            onMouseLeave={e => { e.currentTarget.style.background = outOfStock ? 'var(--bg-tertiary)' : 'var(--bg-card)' }}
                          >
                            {/* Flavour name */}
                            <div style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                              {entry.flavour || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No flavour</span>}
                            </div>

                            {/* Variant indicator */}
                            {isVariant && (
                              <div style={{ fontSize: '0.62rem', padding: '1px 5px', borderRadius: '3px', background: 'var(--accent-glow)', color: 'var(--accent-text)', border: '1px solid var(--border-accent)', fontWeight: 600, display: 'inline-block', alignSelf: 'flex-start' }}>
                                {entry.variants.length} variants ›
                              </div>
                            )}

                            {/* Price + stock */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
                              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.88rem', color: 'var(--accent-text)' }}>
                                ${(isVariant ? entry.variants[0]?.price : p?.price)?.toFixed(2)}
                              </span>
                              {!cat?.isBundle && (
                                <span style={{ fontSize: '0.68rem', color: lowStock ? 'var(--danger)' : outOfStock ? 'var(--danger)' : 'var(--text-muted)' }}>
                                  {outOfStock ? 'Out' : `${totalStock} left`}
                                </span>
                              )}
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Held orders strip */}
        {storeHeldOrders.length > 0 && (
          <div style={{ padding: '8px 10px', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Held Orders
            </div>
            <div style={{ display: 'flex', gap: '6px', overflowX: 'auto' }}>
              {storeHeldOrders.map(held => (
                <button key={held.id} onClick={() => {
                  removeHeldOrder(held.id)
                  setPendingResume(held)
                }} style={{
                  padding: '6px 12px', borderRadius: 'var(--radius-md)', flexShrink: 0,
                  border: '1px solid var(--warning)', background: 'var(--warning-bg)',
                  color: 'var(--warning)', cursor: 'pointer',
                  fontFamily: 'var(--font-display)', fontSize: '0.72rem', fontWeight: 600,
                  letterSpacing: '0.04em', textTransform: 'uppercase',
                  transition: 'all 0.15s',
                }}>
                  ⏸ {held.title || `Order ${held.id.slice(0, 4).toUpperCase()}`}
                  <span style={{ marginLeft: '6px', opacity: 0.7 }}>{held.items.length} items</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── RIGHT: Cart ───────────────────────────────── */}
      <Cart
        items={cartItems}
        orderDiscount={orderDiscount}
        customer={selectedCustomer}
        onUpdateQty={updateQty}
        onRemoveItem={removeItem}
        onUpdateItemDiscount={updateItemDiscount}
        onOrderDiscountChange={setOrderDiscount}
        onHold={() => setShowHold(true)}
        onCustomer={() => setShowCustomer(true)}
        onCheckout={() => setShowCheckout(true)}
        onClearCustomer={() => setSelectedCustomer(null)}
        currentStoreId={currentStoreId}
      />

      {/* ── MODALS ───────────────────────────────────── */}
      {bundleProduct && (
        <BundlePicker
          product={bundleProduct}
          storeProducts={storeProducts}
          categories={categories}
          getStock={getStock}
          currentStoreId={currentStoreId}
          onConfirm={(bundleItems) => { addToCart(bundleProduct, bundleItems); setBundleProduct(null) }}
          onClose={() => setBundleProduct(null)}
        />
      )}

      {variantGroup && (
        <VariantPicker
          flavour={variantGroup.flavour}
          brandName={variantGroup.brandName}
          variants={variantGroup.variants}
          getStock={getStock}
          currentStoreId={currentStoreId}
          onSelect={(variant) => { addToCart(variant); setVariantGroup(null) }}
          onClose={() => setVariantGroup(null)}
        />
      )}

      {showCheckout && (
        <CheckoutModal
          items={cartItems}
          orderDiscount={orderDiscount}
          customer={selectedCustomer}
          currentStoreId={currentStoreId}
          offBookEnabled={settings?.offBookEnabled}
          servedBy={servedBy}
          onServedByChange={setServedBy}
          onClose={() => setShowCheckout(false)}
          onComplete={clearCart}
        />
      )}

      {showHold && (
        <HoldModal
          items={cartItems}
          orderDiscount={orderDiscount}
          customer={selectedCustomer}
          currentStoreId={currentStoreId}
          onClose={() => setShowHold(false)}
          onHeld={clearCart}
        />
      )}

      {showCustomer && (
        <CustomerModal
          selected={selectedCustomer}
          onSelect={(c) => { setSelectedCustomer(c); setShowCustomer(false) }}
          onClose={() => setShowCustomer(false)}
        />
      )}
    </div>
  )
}