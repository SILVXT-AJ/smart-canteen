import AppShell from '../components/AppShell'
import PlaceholderPage from '../components/PlaceholderPage'

export default function MyOrders() {
  return (
    <AppShell title="My Orders">
      <PlaceholderPage
        title="My Orders"
        stepLabel="Step 4 upcoming"
        description="Newest-first order cards, live status updates, and pending order cancellation will be implemented in Step 4."
        actionTo="/"
        actionLabel="Browse Menu"
      />
    </AppShell>
  )
}
