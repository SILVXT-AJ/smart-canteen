import AppShell from '../components/AppShell'
import PlaceholderPage from '../components/PlaceholderPage'

export default function Cart() {
  return (
    <AppShell title="Cart">
      <PlaceholderPage
        title="Your Cart"
        stepLabel="Step 3 upcoming"
        description="Item quantity steppers, optional kitchen notes, and order placement will be implemented in Step 3."
        actionTo="/"
        actionLabel="Back to Menu"
      />
    </AppShell>
  )
}
