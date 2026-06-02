import { useApp } from './context/AppContext'
import FirstLaunch from './components/setup/FirstLaunch'
import Login from './components/auth/Login'
import Dashboard from './components/dashboard/Dashboard'

export default function App() {
  const { data, currentUser } = useApp()

  // Not set up yet — show first launch wizard
  if (!data.setup) return <FirstLaunch />

  // Set up but not logged in — show PIN login
  if (!currentUser) return <Login />

  // Logged in — show main dashboard
  return <Dashboard />
}