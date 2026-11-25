import { Navigate, Route, Routes } from 'react-router-dom'
import Cart from './pages/Cart'
import Login from './pages/Login'
import Menu from './pages/Menu'
import MyOrders from './pages/MyOrders'
import Signup from './pages/Signup'
import AdminMenu from './pages/admin/AdminMenu'
import AdminOrders from './pages/admin/AdminOrders'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Menu />} />
      <Route path="/menu" element={<Navigate to="/" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/orders" element={<MyOrders />} />
      <Route path="/admin/orders" element={<AdminOrders />} />
      <Route path="/admin/menu" element={<AdminMenu />} />
    </Routes>
  )
}
