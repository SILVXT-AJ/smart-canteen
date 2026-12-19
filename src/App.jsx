import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'
import { Skeleton } from './components/ui/skeleton'
import { useAuth } from './context/auth-context'
import Cart from './pages/Cart'
import Login from './pages/Login'
import Menu from './pages/Menu'
import MyOrders from './pages/MyOrders'
import Signup from './pages/Signup'
import AdminMenu from './pages/admin/AdminMenu'
import AdminOrders from './pages/admin/AdminOrders'

function AdminRoute({ children }) {
  const { user, isAuthenticated, loading } = useAuth()

  if (loading) {
    return (
      <AppShell title="Staff Portal">
        <div className="flex flex-col gap-4" aria-busy="true" aria-label="Checking permissions">
          <Skeleton className="h-12 w-48 rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      </AppShell>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Menu />} />
      <Route path="/menu" element={<Navigate to="/" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/orders" element={<MyOrders />} />
      <Route
        path="/admin/orders"
        element={
          <AdminRoute>
            <AdminOrders />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/menu"
        element={
          <AdminRoute>
            <AdminMenu />
          </AdminRoute>
        }
      />
    </Routes>
  )
}
