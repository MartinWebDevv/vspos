import { useState, useEffect, useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import { getWeekLabel } from '../../constants'
import ProductSetup from '../inventory/ProductSetup'
import POS from '../pos/POS'
import Reports from '../reports/Reports'
import LowStock from '../stock/LowStock'
import StockCount from '../stock/StockCount'
import ReceiveShipment from '../stock/ReceiveShipment'
import OrderHistory from '../orders/OrderHistory'
import CustomerDirectory from '../customers/CustomerDirectory'
import OrdererPanel, { getOrdererBadgeCount } from '../fulfilment/OrdererPanel'
import FulfilmentReports from '../fulfilment/FulfilmentReports'
import SupplierManager from '../suppliers/SupplierManager'
import AdminSettings from '../settings/AdminSettings'
import ManagerSettings from '../settings/ManagerSettings'
import OwnerDashboard from '../dashboard2/OwnerDashboard'
import HeldOrders from '../pos/HeldOrders'

// Placeholder screens — we'll build each one out
const PlaceholderScreen = ({ title, description, icon }) => (
  <div style={{
    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    height: '100%', color: 'var(--text-muted)', textAlign: 'center', padding: '40px'
  }}>
    <div style={{ fontSize: '3rem', marginBottom: '16px' }}>{icon}</div>
    <div style={{
      fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 700,
      letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-secondary)',
      marginBottom: '8px'
    }}>{title}</div>
    <div style={{ fontSize: '0.9rem', maxWidth: '300px', lineHeight: 1.6 }}>{description}</div>
    <div style={{
      marginTop: '20px', padding: '8px 16px',
      background: 'var(--accent-glow)', border: '1px solid var(--accent)',
      borderRadius: 'var(--radius-md)', color: 'var(--accent-text)',
      fontSize: '0.8rem', fontFamily: 'var(--font-display)',
      letterSpacing: '0.08em', textTransform: 'uppercase'
    }}>
      Coming Next
    </div>
  </div>
)

// Nav items per role
const NAV_ITEMS = {
  admin: [
    { id: 'pos', label: 'POS', icon: '🛒', screen: 'POS' },
    { id: 'held', label: 'Held Orders', icon: '⏸️', screen: 'Held' },
    { id: 'inventory', label: 'Inventory', icon: '📦', screen: 'Inventory' },
    { id: 'lowstock', label: 'Low Stock', icon: '🔔', screen: 'LowStock' },
    { id: 'stockcount', label: 'Stock Count', icon: '🔢', screen: 'StockCount' },
    { id: 'receive', label: 'Receive Shipment', icon: '📥', screen: 'Receive' },
    { id: 'orders', label: 'Order History', icon: '📋', screen: 'Orders' },
    { id: 'customers', label: 'Customers', icon: '👥', screen: 'Customers' },
    { id: 'reports', label: 'Reports', icon: '📊', screen: 'Reports' },
    { id: 'orderer', label: 'Order Fulfilment', icon: '🧾', screen: 'Orderer' },
    { id: 'fulfilment', label: 'Fulfilment Reports', icon: '📋', screen: 'FulfilmentReports' },
    { id: 'suppliers', label: 'Suppliers', icon: '🏭', screen: 'Suppliers' },
    { id: 'overview', label: 'Owner Dashboard', icon: '📈', screen: 'OwnerDashboard' },
    { id: 'settings', label: 'Settings', icon: '⚙️', screen: 'AdminSettings' },
  ],
  manager: [
    { id: 'pos', label: 'POS', icon: '🛒', screen: 'POS' },
    { id: 'held', label: 'Held Orders', icon: '⏸️', screen: 'Held' },
    { id: 'inventory', label: 'Inventory', icon: '📦', screen: 'Inventory' },
    { id: 'lowstock', label: 'Low Stock', icon: '🔔', screen: 'LowStock' },
    { id: 'stockcount', label: 'Stock Count', icon: '🔢', screen: 'StockCount' },
    { id: 'receive', label: 'Receive Shipment', icon: '📥', screen: 'Receive' },
    { id: 'orders', label: 'Order History', icon: '📋', screen: 'Orders' },
    { id: 'customers', label: 'Customers', icon: '👥', screen: 'Customers' },
    { id: 'reports', label: 'Reports', icon: '📊', screen: 'Reports' },
    { id: 'settings', label: 'Settings', icon: '⚙️', screen: 'ManagerSettings' },
  ],
  employee: [
    { id: 'pos', label: 'POS', icon: '🛒', screen: 'POS' },
    { id: 'held', label: 'Held Orders', icon: '⏸️', screen: 'Held' },
    { id: 'lowstock', label: 'Low Stock', icon: '🔔', screen: 'LowStock' },
    { id: 'stockcount', label: 'Stock Count', icon: '🔢', screen: 'StockCount' },
    { id: 'receive', label: 'Receive Shipment', icon: '📥', screen: 'Receive' },
    { id: 'orders', label: 'Order History', icon: '📋', screen: 'Orders' },
    { id: 'customers', label: 'Customers', icon: '👥', screen: 'Customers' },
  ],
  orderer: [
    { id: 'orderer', label: 'Order Fulfilment', icon: '🧾', screen: 'Orderer' },
    { id: 'lowstock', label: 'Low Stock', icon: '🔔', screen: 'LowStock' },
    { id: 'suppliers', label: 'Suppliers', icon: '🏭', screen: 'Suppliers' },
  ],
}

const SCREEN_META = {
  POS: { title: 'Point of Sale', icon: '🛒', description: 'Take orders and process transactions' },
  Held: { title: 'Held Orders', icon: '⏸️', description: 'Resume or manage paused orders' },
  Inventory: { title: 'Inventory', icon: '📦', description: 'Manage stock levels and products' },
  LowStock: { title: 'Low Stock', icon: '🔔', description: 'Items below minimum threshold' },
  StockCount: { title: 'Stock Count', icon: '🔢', description: 'Audit physical stock levels' },
  Receive: { title: 'Receive Shipment', icon: '📥', description: 'Log incoming deliveries' },
  Orders: { title: 'Order History', icon: '📋', description: 'Browse and refund past transactions' },
  Customers: { title: 'Customers', icon: '👥', description: 'Customer profiles and purchase history' },
  Reports: { title: 'Reports & Analytics', icon: '📊', description: 'Sales data and end of day' },
  Orderer: { title: 'Order Fulfilment', icon: '🧾', description: 'Mark order statuses across all stores' },
  FulfilmentReports: { title: 'Fulfilment Reports', icon: '📋', description: 'View order fulfilment for your store' },
  Suppliers: { title: 'Supplier Management', icon: '🏭', description: 'Manage supplier contacts and product assignments' },
  AdminSettings: { title: 'Admin Settings', icon: '⚙️', description: 'System configuration and user management' },
  ManagerSettings: { title: 'Manager Settings', icon: '⚙️', description: 'Store configuration and product management' },
  OwnerDashboard: { title: 'Owner Dashboard', icon: '📈', description: 'Cross-store overview and analytics' },
  Held: { title: 'Held Orders', icon: '⏸️', description: 'Paused orders waiting to resume' },
}

export default function Dashboard() {
  const {
    currentUser, currentStore, logout, toggleTheme, theme,
    heldOrders, getLowStockItems, currentStoreId, businessName,
    products, categories, getStock, stores, settings, orderReports, addOrderReport,
    inventory, // include inventory so badge recomputes when stock changes
  } = useApp()
  const [activeScreen, setActiveScreen] = useState('pos')
  const [navCollapsed, setNavCollapsed] = useState(false)

  const role = currentUser?.role || 'employee'
  const navItems = NAV_ITEMS[role] || NAV_ITEMS.employee
  const activeItem = navItems.find(n => n.id === activeScreen) || navItems[0]
  const screenKey = activeItem?.screen

  // Recompute on every render — inventory reference changes trigger this
  const heldCount = heldOrders.filter(o => o.storeId === currentStoreId).length
  const lowStockCount = currentStoreId ? getLowStockItems(currentStoreId).filter(i => i.urgent).length : 0
  const ordererBadge = getOrdererBadgeCount(products, categories, getStock, stores)

  // Auto-generate order list on scheduled day (runs once on login)
  useEffect(() => {
    const scheduleDay = settings?.orderScheduleDay
    if (scheduleDay == null) return
    const now = new Date()
    if (now.getDay() !== scheduleDay) return
    const monday = new Date(now)
    monday.setDate(now.getDate() - now.getDay() + 1)
    const weekLabel = getWeekLabel(monday)
    if (orderReports.find(r => r.weekLabel === weekLabel)) return
    const storeOrderData = stores.map(store => {
      const sp = products.filter(p => {
        if (p.storeId !== store.id) return false
        const cat = categories.find(c => c.id === p.categoryId)
        return !cat?.isBundle
      })
      const urgent = sp.filter(p => { const s = getStock(store.id, p.id); return p.minStock > 0 && s <= p.minStock }).map(p => { const s = getStock(store.id, p.id); const u = p.targetStock - s; return { productId: p.id, brandName: p.brandName, flavour: p.flavour, unitsOrdered: u, boxesOrdered: p.unitsPerBox > 1 ? Math.ceil(u / p.unitsPerBox) : null, urgent: true } })
      const topup = sp.filter(p => { const s = getStock(store.id, p.id); return p.targetStock > 0 && s > p.minStock && s < p.targetStock }).map(p => { const s = getStock(store.id, p.id); const u = p.targetStock - s; return { productId: p.id, brandName: p.brandName, flavour: p.flavour, unitsOrdered: u, boxesOrdered: p.unitsPerBox > 1 ? Math.ceil(u / p.unitsPerBox) : null, urgent: false } })
      return { storeId: store.id, storeName: store.name, items: [...urgent, ...topup] }
    })
    addOrderReport({ id: crypto.randomUUID(), weekLabel, generatedAt: now.toISOString(), generatedBy: 'Auto (schedule)', submitted: false, statuses: {}, partialQty: {}, notes: {}, trackingNumbers: [], stores: storeOrderData })
  }, [])

  const getBadge = (id) => {
    if (id === 'held' && heldCount > 0) return heldCount
    if (id === 'lowstock' && lowStockCount > 0) return lowStockCount
    if (id === 'orderer' && ordererBadge > 0) return ordererBadge
    return null
  }

  return (
    <div style={{
      display: 'flex', height: '100vh', overflow: 'hidden',
      background: 'var(--bg-primary)',
      fontFamily: 'var(--font-body)',
    }}>

      {/* ── SIDEBAR ──────────────────────────────────────── */}
      <aside style={{
        width: navCollapsed ? '64px' : '220px',
        minWidth: navCollapsed ? '64px' : '220px',
        background: 'var(--bg-secondary)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        transition: 'width 0.25s ease, min-width 0.25s ease',
        overflow: 'hidden',
        position: 'relative',
        zIndex: 10,
      }}>

        {/* Top accent */}
        <div style={{ height: '3px', background: 'linear-gradient(90deg, var(--accent), transparent)', flexShrink: 0 }} />

        {/* Logo area */}
        <div style={{
          padding: navCollapsed ? '16px 0' : '20px 16px',
          borderBottom: '1px solid var(--border)',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: navCollapsed ? 'center' : 'space-between',
        }}>
          {!navCollapsed && (
            <div>
              <div style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1rem', fontWeight: 800,
                letterSpacing: '0.06em', textTransform: 'uppercase',
                color: 'var(--accent-text)',
                lineHeight: 1,
              }}>
                {businessName}
              </div>
              {currentStore && (
                <div style={{
                  fontSize: '0.72rem', color: 'var(--text-muted)',
                  marginTop: '3px', whiteSpace: 'nowrap',
                  overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '160px'
                }}>
                  📍 {currentStore.name}
                </div>
              )}
            </div>
          )}
          <button
            onClick={() => setNavCollapsed(c => !c)}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--text-muted)', fontSize: '1rem',
              padding: '4px', borderRadius: 'var(--radius-sm)',
              flexShrink: 0,
              transition: 'color 0.2s',
            }}
          >
            {navCollapsed ? '→' : '←'}
          </button>
        </div>

        {/* Nav items */}
        <nav style={{ flex: 1, overflowY: 'auto', padding: '8px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {navItems.map(item => {
            const badge = getBadge(item.id)
            const isActive = activeScreen === item.id
            return (
              <button
                key={item.id}
                onClick={() => setActiveScreen(item.id)}
                title={navCollapsed ? item.label : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: navCollapsed ? '12px 0' : '10px 12px',
                  justifyContent: navCollapsed ? 'center' : 'flex-start',
                  borderRadius: 'var(--radius-md)',
                  border: 'none',
                  background: isActive ? 'var(--accent-glow)' : 'transparent',
                  borderLeft: isActive ? '3px solid var(--accent)' : '3px solid transparent',
                  color: isActive ? 'var(--accent-text)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  width: '100%',
                  position: 'relative',
                  textAlign: 'left',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                }}
                onMouseEnter={e => {
                  if (!isActive) e.currentTarget.style.background = 'var(--bg-hover)'
                }}
                onMouseLeave={e => {
                  if (!isActive) e.currentTarget.style.background = 'transparent'
                }}
              >
                <span style={{ fontSize: '1.1rem', flexShrink: 0 }}>{item.icon}</span>
                {!navCollapsed && (
                  <span style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '0.82rem', fontWeight: 600,
                    letterSpacing: '0.06em', textTransform: 'uppercase',
                  }}>
                    {item.label}
                  </span>
                )}
                {badge && (
                  <span style={{
                    marginLeft: 'auto',
                    minWidth: '18px', height: '18px',
                    borderRadius: '9px',
                    background: 'var(--danger)',
                    color: 'white',
                    fontSize: '0.65rem',
                    fontWeight: 700,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    padding: '0 4px',
                    flexShrink: 0,
                  }}>
                    {badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Bottom — user info & logout */}
        <div style={{
          padding: navCollapsed ? '12px 0' : '12px 16px',
          borderTop: '1px solid var(--border)',
          flexShrink: 0,
        }}>
          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            title={navCollapsed ? (theme === 'dark' ? 'Light mode' : 'Dark mode') : undefined}
            style={{
              display: 'flex', alignItems: 'center',
              gap: '8px',
              justifyContent: navCollapsed ? 'center' : 'flex-start',
              width: '100%', background: 'none', border: 'none',
              cursor: 'pointer', color: 'var(--text-muted)',
              padding: '8px', borderRadius: 'var(--radius-sm)',
              marginBottom: '4px',
              fontSize: '0.78rem',
              fontFamily: 'var(--font-display)',
              letterSpacing: '0.06em', textTransform: 'uppercase',
              transition: 'color 0.2s',
            }}
          >
            <span style={{ fontSize: '1rem' }}>{theme === 'dark' ? '☀️' : '🌙'}</span>
            {!navCollapsed && (theme === 'dark' ? 'Light Mode' : 'Dark Mode')}
          </button>

          {!navCollapsed && (
            <div style={{
              padding: '8px 0',
              marginBottom: '6px',
            }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '2px' }}>Signed in as</div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                {currentUser?.name}
              </div>
              <span className="badge badge-accent" style={{ marginTop: '4px' }}>
                {currentUser?.role}
              </span>
            </div>
          )}

          <button
            onClick={logout}
            title={navCollapsed ? 'Log out' : undefined}
            style={{
              display: 'flex', alignItems: 'center',
              gap: '8px',
              justifyContent: navCollapsed ? 'center' : 'flex-start',
              width: '100%', background: 'none',
              border: '1px solid var(--border)',
              cursor: 'pointer', color: 'var(--text-muted)',
              padding: '8px 10px', borderRadius: 'var(--radius-md)',
              fontSize: '0.78rem',
              fontFamily: 'var(--font-display)',
              letterSpacing: '0.06em', textTransform: 'uppercase',
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.color = 'var(--danger)'
              e.currentTarget.style.borderColor = 'var(--danger)'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.color = 'var(--text-muted)'
              e.currentTarget.style.borderColor = 'var(--border)'
            }}
          >
            <span>🚪</span>
            {!navCollapsed && 'Log Out'}
          </button>
        </div>
      </aside>

      {/* ── MAIN CONTENT ─────────────────────────────────── */}
      <main style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        background: 'var(--bg-primary)',
      }}>
        {/* Top bar */}
        <header style={{
          padding: '0 24px',
          height: '56px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--bg-secondary)',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '1.2rem' }}>{SCREEN_META[screenKey]?.icon}</span>
            <div>
              <span style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1rem', fontWeight: 700,
                letterSpacing: '0.06em', textTransform: 'uppercase',
                color: 'var(--text-primary)',
              }}>
                {SCREEN_META[screenKey]?.title}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {currentStore && (
              <div style={{
                fontSize: '0.78rem', color: 'var(--text-muted)',
                fontFamily: 'var(--font-display)',
                letterSpacing: '0.06em',
              }}>
                📍 {currentStore.name}
              </div>
            )}
            <div style={{
              padding: '4px 10px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.75rem',
              color: 'var(--text-secondary)',
            }}>
              {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </div>
          </div>
        </header>

        {/* Screen content */}
        <div style={{ flex: 1, overflow: 'hidden' }} className="animate-fadeIn" key={screenKey}>
          <ScreenRenderer screen={screenKey} onNavigate={(screen) => setActiveScreen(screen)} />
        </div>
      </main>
    </div>
  )
}

function ScreenRenderer({ screen, onNavigate }) {
  const meta = SCREEN_META[screen] || {}

  switch (screen) {
    case 'POS':
      return <POS />
    case 'Inventory':
      return <ProductSetup />
    case 'Reports':
      return <Reports />
    case 'Orders':
      return <OrderHistory />
    case 'Customers':
      return <CustomerDirectory />
    case 'Orderer':
      return <OrdererPanel />
    case 'FulfilmentReports':
      return <FulfilmentReports />
    case 'Suppliers':
      return <SupplierManager />
    case 'AdminSettings':
      return <AdminSettings />
    case 'ManagerSettings':
      return <ManagerSettings />
    case 'OwnerDashboard':
      return <OwnerDashboard />
    case 'Held':
      return <HeldOrders onNavigate={onNavigate} />
    case 'LowStock':
      return <LowStock />
    case 'StockCount':
      return <StockCount />
    case 'Receive':
      return <ReceiveShipment />
    default:
      return (
        <PlaceholderScreen
          title={meta.title}
          icon={meta.icon}
          description={meta.description}
        />
      )
  }
}