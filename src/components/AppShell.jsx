import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth-context'
import { useCart } from '../context/cart-context'
import BottomNav from './BottomNav'
import Sidebar from './Sidebar'
import TopBar from './TopBar'

/**
 * Student layout shell pairing a 240px desktop sidebar with a mobile sticky header
 * and fixed bottom navigation bar.
 */
export default function AppShell({ title, searchSlot, children }) {
  const navigate = useNavigate()
  const { user, isAuthenticated, userInitial, displayName, signOut } = useAuth()
  const { totalCount } = useCart()
  const isAdmin = user?.role === 'admin'

  async function handleSignOut() {
    try {
      await signOut()
      navigate('/login')
    } catch {
      navigate('/login')
    }
  }

  return (
    <div className="flex min-h-screen bg-brioche text-flame">
      <Sidebar
        cartCount={totalCount}
        isAuthenticated={isAuthenticated}
        isAdmin={isAdmin}
        onSignOut={handleSignOut}
        onNavigateLogin={() => navigate('/login')}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          title={title}
          searchSlot={searchSlot}
          cartCount={totalCount}
          userInitial={userInitial}
          userLabel={displayName}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:py-8 lg:pb-12">
          {children}
        </main>
      </div>

      <BottomNav cartCount={totalCount} isAdmin={isAdmin} />
    </div>
  )
}
