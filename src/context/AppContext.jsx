import { createContext, useContext, useState, useEffect, useCallback } from 'react'

const AppContext = createContext(null)

export const useApp = () => {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}

const STORAGE_KEY = 'vapepos_data'

const defaultData = {
  setup: false,
  businessName: '',
  theme: 'dark',
  users: [],
  stores: [],
  categories: [],  // { id, name, isBundle, bundleCategories? }
  attributes: [],  // { id, name, values: string[] } — global, not per-store
  products: [],    // { id, storeId, brandName, flavour, categoryId, price, unitsPerBox, minStock, targetStock, supplierId, bundleCount?, attributes?: { [attrId]: string } }
  suppliers: [],
  inventory: {},   // { [storeId_productId]: count }
  orders: [],
  heldOrders: [],
  orderReports: [],
  customers: [],
  stockCounts: [],
  monthlyArchives: [],
  settings: { offBookEnabled: false, orderScheduleDay: 1, ageVerification: false }
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultData
    return { ...defaultData, ...JSON.parse(raw) }
  } catch { return defaultData }
}

function saveData(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)) }
  catch (e) { console.error('Storage error:', e) }
}

export function AppProvider({ children }) {
  const [data, setData] = useState(loadData)
  const [currentUser, setCurrentUser] = useState(null)
  const [currentStoreId, setCurrentStoreId] = useState(null)
  const [theme, setTheme] = useState(() => loadData().theme || 'dark')
  const [pendingResume, setPendingResume] = useState(null)

  useEffect(() => { saveData(data) }, [data])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    setData(prev => { const next = { ...prev, theme }; saveData(next); return next })
  }, [theme])

  useEffect(() => {
    const deviceStore = localStorage.getItem('vapepos_device_store')
    if (deviceStore) setCurrentStoreId(deviceStore)
  }, [])

  const toggleTheme = useCallback(() => setTheme(t => t === 'dark' ? 'light' : 'dark'), [])

  const updateData = useCallback((partial) => {
    setData(prev => { const next = { ...prev, ...partial }; saveData(next); return next })
  }, [])

  // ── SETUP ──────────────────────────────────────────────
  const completeSetup = useCallback(({ businessName, adminUser, stores }) => {
    const newData = { ...defaultData, setup: true, businessName, theme, users: [adminUser], stores, settings: { offBookEnabled: false, orderScheduleDay: 1, ageVerification: false } }
    setData(newData); saveData(newData)
    setCurrentUser(adminUser)
    if (stores.length > 0) {
      setCurrentStoreId(stores[0].id)
      localStorage.setItem('vapepos_device_store', stores[0].id)
    }
  }, [theme])

  // ── AUTH ───────────────────────────────────────────────
  const login = useCallback((user) => setCurrentUser(user), [])
  const logout = useCallback(() => setCurrentUser(null), [])

  const currentStore = data.stores.find(s => s.id === currentStoreId) || null

  const assignDeviceStore = useCallback((storeId) => {
    setCurrentStoreId(storeId)
    localStorage.setItem('vapepos_device_store', storeId)
  }, [])

  // ── STORES ─────────────────────────────────────────────
  const addStore = useCallback((store) => updateData({ stores: [...data.stores, store] }), [data.stores, updateData])
  const updateStore = useCallback((id, partial) => updateData({ stores: data.stores.map(s => s.id === id ? { ...s, ...partial } : s) }), [data.stores, updateData])
  const removeStore = useCallback((id) => updateData({ stores: data.stores.filter(s => s.id !== id) }), [data.stores, updateData])

  // ── USERS ──────────────────────────────────────────────
  const addUser = useCallback((user) => updateData({ users: [...data.users, user] }), [data.users, updateData])
  const updateUser = useCallback((id, partial) => updateData({ users: data.users.map(u => u.id === id ? { ...u, ...partial } : u) }), [data.users, updateData])
  const removeUser = useCallback((id) => updateData({ users: data.users.filter(u => u.id !== id) }), [data.users, updateData])

  // ── ATTRIBUTES ─────────────────────────────────────────
  // Global — admin/manager defines types (e.g. "Nicotine Strength") with
  // user-defined value sets (e.g. ["0mg","3mg","50mg"]). Products tag one
  // value per attribute: product.attributes = { [attrId]: "50mg" }
  const addAttribute = useCallback((attr) =>
    updateData({ attributes: [...(data.attributes || []), attr] }),
    [data.attributes, updateData])

  const updateAttribute = useCallback((id, partial) =>
    updateData({ attributes: (data.attributes || []).map(a => a.id === id ? { ...a, ...partial } : a) }),
    [data.attributes, updateData])

  const removeAttribute = useCallback((id) => {
    // Strip this attribute from all products that reference it
    const updatedProducts = data.products.map(p => {
      if (!p.attributes?.[id]) return p
      const { [id]: _removed, ...rest } = p.attributes
      return { ...p, attributes: rest }
    })
    updateData({ attributes: (data.attributes || []).filter(a => a.id !== id), products: updatedProducts })
  }, [data.attributes, data.products, updateData])

  // ── CATEGORIES ─────────────────────────────────────────
  const addCategory = useCallback((cat) => updateData({ categories: [...data.categories, cat] }), [data.categories, updateData])
  const updateCategory = useCallback((id, partial) => updateData({ categories: data.categories.map(c => c.id === id ? { ...c, ...partial } : c) }), [data.categories, updateData])
  const removeCategory = useCallback((id) => {
    const updatedProducts = data.products.map(p => p.categoryId === id ? { ...p, categoryId: null } : p)
    updateData({ categories: data.categories.filter(c => c.id !== id), products: updatedProducts })
  }, [data.categories, data.products, updateData])

  // ── PRODUCTS ───────────────────────────────────────────
  const addProduct = useCallback((product) => {
    const products = [...data.products, product]
    const inventory = { ...data.inventory, [`${product.storeId}_${product.id}`]: product.currentStock || 0 }
    updateData({ products, inventory })
  }, [data.products, data.inventory, updateData])

  // Batch add — avoids stale closure bug when adding multiple products
  const addProducts = useCallback((newProducts) => {
    const products = [...data.products, ...newProducts]
    const inventory = { ...data.inventory }
    newProducts.forEach(p => { inventory[`${p.storeId}_${p.id}`] = p.currentStock || 0 })
    updateData({ products, inventory })
  }, [data.products, data.inventory, updateData])

  const updateProduct = useCallback((id, partial) =>
    updateData({ products: data.products.map(p => p.id === id ? { ...p, ...partial } : p) }),
    [data.products, updateData])

  const removeProduct = useCallback((id) =>
    updateData({ products: data.products.filter(p => p.id !== id) }),
    [data.products, updateData])

  const bulkUpdateProducts = useCallback((ids, partial) =>
    updateData({ products: data.products.map(p => ids.includes(p.id) ? { ...p, ...partial } : p) }),
    [data.products, updateData])

  const bulkDeleteProducts = useCallback((ids) => {
    const newInventory = { ...data.inventory }
    ids.forEach(id => { data.stores.forEach(s => { delete newInventory[`${s.id}_${id}`] }) })
    updateData({ products: data.products.filter(p => !ids.includes(p.id)), inventory: newInventory })
  }, [data.products, data.inventory, data.stores, updateData])

  const updateBrandGroup = useCallback((storeId, brandName, partial) =>
    updateData({ products: data.products.map(p => p.storeId === storeId && p.brandName === brandName ? { ...p, ...partial } : p) }),
    [data.products, updateData])

  const importProducts = useCallback((fromStoreId, toStoreId, productIds) => {
    const source = productIds
      ? data.products.filter(p => p.storeId === fromStoreId && productIds.includes(p.id))
      : data.products.filter(p => p.storeId === fromStoreId)
    const newProducts = source.map(p => ({ ...p, id: crypto.randomUUID(), storeId: toStoreId }))
    const newInventory = { ...data.inventory }
    newProducts.forEach(p => { newInventory[`${toStoreId}_${p.id}`] = 0 })
    updateData({ products: [...data.products, ...newProducts], inventory: newInventory })
    return newProducts.length
  }, [data.products, data.inventory, updateData])

  // ── INVENTORY ──────────────────────────────────────────
  const getStock = useCallback((storeId, productId) => data.inventory[`${storeId}_${productId}`] ?? 0, [data.inventory])
  const setStock = useCallback((storeId, productId, count) =>
    updateData({ inventory: { ...data.inventory, [`${storeId}_${productId}`]: Math.max(0, count) } }),
    [data.inventory, updateData])
  const adjustStock = useCallback((storeId, productId, delta) => {
    const key = `${storeId}_${productId}`
    updateData({ inventory: { ...data.inventory, [key]: Math.max(0, (data.inventory[key] ?? 0) + delta) } })
  }, [data.inventory, updateData])

  // ── ORDERS ─────────────────────────────────────────────
  const addOrder = useCallback((order) => {
    const newInventory = { ...data.inventory }
    order.items.forEach(item => {
      const key = `${order.storeId}_${item.productId}`
      newInventory[key] = Math.max(0, (newInventory[key] ?? 0) - item.qty)
      if (item.bundleItems) {
        item.bundleItems.forEach(bi => {
          const bkey = `${order.storeId}_${bi.productId}`
          newInventory[bkey] = Math.max(0, (newInventory[bkey] ?? 0) - 1)
        })
      }
    })
    updateData({ orders: [...data.orders, order], inventory: newInventory })
  }, [data.orders, data.inventory, updateData])

  const refundOrder = useCallback((orderId) => {
    const order = data.orders.find(o => o.id === orderId)
    if (!order) return
    const newInventory = { ...data.inventory }
    order.items.forEach(item => {
      // Restore top-level product stock
      const key = `${order.storeId}_${item.productId}`
      newInventory[key] = (newInventory[key] ?? 0) + item.qty
      // Restore each individual item inside a bundle
      if (item.bundleItems) {
        item.bundleItems.forEach(bi => {
          const bkey = `${order.storeId}_${bi.productId}`
          newInventory[bkey] = (newInventory[bkey] ?? 0) + 1
        })
      }
    })
    updateData({
      orders: data.orders.map(o => o.id === orderId ? { ...o, refunded: true, refundedAt: new Date().toISOString() } : o),
      inventory: newInventory
    })
  }, [data.orders, data.inventory, updateData])

  // ── HELD ORDERS ────────────────────────────────────────
  const addHeldOrder = useCallback((order) => updateData({ heldOrders: [...data.heldOrders, order] }), [data.heldOrders, updateData])
  const removeHeldOrder = useCallback((id) => updateData({ heldOrders: data.heldOrders.filter(o => o.id !== id) }), [data.heldOrders, updateData])
  const clearHeldOrders = useCallback((storeId) => updateData({ heldOrders: data.heldOrders.filter(o => o.storeId !== storeId) }), [data.heldOrders, updateData])

  // ── SUPPLIERS ──────────────────────────────────────────
  const addSupplier = useCallback((supplier) => updateData({ suppliers: [...data.suppliers, supplier] }), [data.suppliers, updateData])
  const updateSupplier = useCallback((id, partial) => updateData({ suppliers: data.suppliers.map(s => s.id === id ? { ...s, ...partial } : s) }), [data.suppliers, updateData])
  const removeSupplier = useCallback((id) => updateData({ suppliers: data.suppliers.filter(s => s.id !== id) }), [data.suppliers, updateData])

  // ── CUSTOMERS ──────────────────────────────────────────
  const addCustomer = useCallback((customer) => updateData({ customers: [...data.customers, customer] }), [data.customers, updateData])
  const updateCustomer = useCallback((id, partial) => updateData({ customers: data.customers.map(c => c.id === id ? { ...c, ...partial } : c) }), [data.customers, updateData])

  // ── SETTINGS ───────────────────────────────────────────
  const updateSettings = useCallback((partial) => updateData({ settings: { ...data.settings, ...partial } }), [data.settings, updateData])

  // ── STOCK COUNTS ───────────────────────────────────────
  const addStockCount = useCallback((count) => updateData({ stockCounts: [...data.stockCounts, count] }), [data.stockCounts, updateData])

  // ── ORDER REPORTS ──────────────────────────────────────
  const addOrderReport = useCallback((report) => updateData({ orderReports: [...data.orderReports, report] }), [data.orderReports, updateData])
  const updateOrderReport = useCallback((id, partial) =>
    updateData({ orderReports: data.orderReports.map(r => r.id === id ? { ...r, ...partial } : r) }),
    [data.orderReports, updateData])

  // ── LOW STOCK HELPER ───────────────────────────────────
  const getLowStockItems = useCallback((storeId) => {
    return data.products
      .filter(p => p.storeId === storeId)
      .map(p => {
        const stock = getStock(storeId, p.id)
        const cat = data.categories.find(c => c.id === p.categoryId)
        if (cat?.isBundle) return null
        const urgent = p.minStock > 0 && stock <= p.minStock
        const topup = !urgent && p.targetStock > 0 && stock < p.targetStock
        return urgent || topup ? { ...p, stock, urgent, topup } : null
      })
      .filter(Boolean)
  }, [data.products, data.categories, getStock])

  const resetAll = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem('vapepos_device_store')
    window.location.reload()
  }, [])

  const value = {
    data, currentUser, currentStore, currentStoreId, theme,
    toggleTheme, updateData, completeSetup,
    login, logout,
    stores: data.stores, addStore, updateStore, removeStore, assignDeviceStore,
    users: data.users, addUser, updateUser, removeUser,
    attributes: data.attributes || [], addAttribute, updateAttribute, removeAttribute,
    categories: data.categories, addCategory, updateCategory, removeCategory,
    products: data.products, addProduct, addProducts, updateProduct, removeProduct,
    bulkUpdateProducts, bulkDeleteProducts, updateBrandGroup, importProducts,
    inventory: data.inventory, getStock, setStock, adjustStock,
    orders: data.orders, addOrder, refundOrder,
    heldOrders: data.heldOrders, addHeldOrder, removeHeldOrder, clearHeldOrders,
    suppliers: data.suppliers, addSupplier, updateSupplier, removeSupplier,
    customers: data.customers, addCustomer, updateCustomer,
    settings: data.settings, updateSettings,
    stockCounts: data.stockCounts, addStockCount,
    orderReports: data.orderReports, addOrderReport, updateOrderReport,
    getLowStockItems,
    businessName: data.businessName,
    resetAll,
    pendingResume, setPendingResume,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}