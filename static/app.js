(() => {
  const CART_KEY = 'smart_canteen_cart_v1'
  const MAX_QTY = 20

  const state = {
    user: null,
    authLoading: true,
    menuItems: [],
    popularItems: [],
    menuLoaded: false,
    menuError: '',
    searchQuery: '',
    selectedCategory: 'All',
    cart: readCart(),
    cartError: '',
    cartNote: '',
    placingOrder: false,
    orders: [],
    ordersLoaded: false,
    ordersError: '',
    cancellingId: null,
    adminOrders: [],
    adminOrdersLoaded: false,
    adminOrdersError: '',
    adminOrderFilter: 'all',
    adminBusyOrderId: null,
    adminConfirmCancelId: null,
    adminSummary: null,
    adminSeedingDemo: false,
    adminMenuError: '',
    adminEditingId: null,
    counterTickets: [],
    counterLoaded: false,
    counterError: '',
    toast: '',
    toastTone: 'success',
  }

  let toastTimer = null
  let pollTimer = null

  function esc(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
  }

  function formatRupees(value) {
    const num = Number(value)
    if (!Number.isFinite(num)) return '₹0'
    return Math.abs(num % 1) < 0.001 ? `₹${Math.round(num)}` : `₹${num.toFixed(2)}`
  }

  function formatTime(iso) {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ''
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(d)
  }

  function readCart() {
    try {
      const raw = localStorage.getItem(CART_KEY)
      const parsed = raw ? JSON.parse(raw) : []
      if (!Array.isArray(parsed)) return []
      return parsed
        .filter((x) => x && typeof x.menu_item_id === 'string' && Number.isInteger(x.quantity) && x.quantity > 0)
        .map((x) => ({ menu_item_id: x.menu_item_id, quantity: Math.min(x.quantity, MAX_QTY) }))
    } catch {
      return []
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(state.cart))
    } catch {
      // ignore quota errors
    }
  }

  function cartCount() {
    return state.cart.reduce((sum, line) => sum + line.quantity, 0)
  }

  function getQty(itemId) {
    return state.cart.find((line) => line.menu_item_id === itemId)?.quantity ?? 0
  }

  function setQty(itemId, nextQty) {
    if (!Number.isInteger(nextQty) || nextQty <= 0) {
      state.cart = state.cart.filter((line) => line.menu_item_id !== itemId)
    } else {
      const clamped = Math.min(nextQty, MAX_QTY)
      const exists = state.cart.some((line) => line.menu_item_id === itemId)
      state.cart = exists
        ? state.cart.map((line) => (line.menu_item_id === itemId ? { ...line, quantity: clamped } : line))
        : [...state.cart, { menu_item_id: itemId, quantity: clamped }]
    }
    saveCart()
    render()
  }

  function showToast(msg, tone = 'success') {
    state.toast = msg
    state.toastTone = tone
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      state.toast = ''
      render()
    }, 2800)
    render()
  }

  function friendlyError(err, fallback = 'Something went wrong. Try again.') {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return 'You appear to be offline. Check your connection and try again.'
    }
    const msg = String(err?.message || '').toLowerCase()
    if (!msg) return fallback
    if (msg.includes('failed to fetch') || msg.includes('network')) {
      return 'You appear to be offline. Check your connection and try again.'
    }
    if (msg.includes('invalid login credentials')) return 'Email or password is incorrect.'
    if (msg.includes('not signed in')) return 'Please sign in to continue.'
    if (msg.includes('invalid quantity')) return 'Choose between 1 and 20 of each item.'
    if (msg.includes('no longer available')) return 'An item in your cart is sold out. Remove it and try again.'
    if (msg.includes('cannot be cancelled')) return 'This order can no longer be cancelled.'
    return err.message || fallback
  }

  async function apiFetch(path, options = {}) {
    const headers = { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers }
    const res = await fetch(path, { credentials: 'same-origin', ...options, headers })
    const data = await res.json().catch(() => null)
    if (!res.ok) {
      const err = new Error(data?.error || 'Request failed. Try again.')
      err.status = res.status
      throw err
    }
    return data
  }

  function currentPath() {
    return window.location.pathname || '/'
  }

  function navigate(path) {
    if (currentPath() !== path) {
      window.history.pushState({}, '', path)
    }
    onRouteChange()
  }

  function icon(name) {
    const icons = {
      utensils: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
      bag: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
      orders: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/></svg>',
      search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
      plus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
      minus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
      trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>',
      alert: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>',
      logout: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>',
      staff: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
      board: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/></svg>',
      close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    }
    return icons[name] || ''
  }

  async function loadSession() {
    state.authLoading = true
    render()
    try {
      const data = await apiFetch('/api/auth/me')
      state.user = data?.user ?? null
    } catch {
      state.user = null
    } finally {
      state.authLoading = false
      onRouteChange()
    }
  }

  async function loadMenu() {
    if (!state.user) return
    state.menuError = ''
    try {
      const [items, popular] = await Promise.all([
        apiFetch('/api/menu'),
        apiFetch('/api/menu/popular?days=7&limit=8').catch(() => []),
      ])
      state.menuItems = items
      state.popularItems = popular
      state.menuLoaded = true
    } catch (err) {
      state.menuError = friendlyError(err, 'Could not load the menu. Try again.')
      state.menuLoaded = true
    }
    render()
  }

  async function loadOrders(silent = false) {
    if (!state.user) return
    if (!silent) state.ordersError = ''
    try {
      state.orders = await apiFetch('/api/orders')
      state.ordersLoaded = true
    } catch (err) {
      if (!silent) {
        state.ordersError = friendlyError(err, 'Could not load orders. Try again.')
        state.ordersLoaded = true
      }
    }
    render()
  }

  async function loadAdminOrders(silent = false) {
    if (!state.user || state.user.role !== 'admin') return
    if (!silent) state.adminOrdersError = ''
    try {
      const qs = state.adminOrderFilter !== 'all' ? `?status=${encodeURIComponent(state.adminOrderFilter)}` : ''
      const [orders, summary] = await Promise.all([
        apiFetch(`/api/admin/orders${qs}`),
        apiFetch('/api/admin/summary').catch(() => state.adminSummary),
      ])
      state.adminOrders = orders
      state.adminSummary = summary
      state.adminOrdersLoaded = true
    } catch (err) {
      if (!silent) {
        state.adminOrdersError = friendlyError(err, 'Could not load staff orders.')
        state.adminOrdersLoaded = true
      }
    }
    render()
  }

  async function loadCounter(silent = false) {
    if (!silent) state.counterError = ''
    try {
      state.counterTickets = await apiFetch('/api/counter')
      state.counterLoaded = true
    } catch (err) {
      if (!silent) {
        state.counterError = friendlyError(err, 'Could not load pickup board.')
        state.counterLoaded = true
      }
    }
    render()
  }

  function syncPolling() {
    if (pollTimer) clearInterval(pollTimer)
    const path = currentPath()
    if (path === '/counter') {
      pollTimer = setInterval(() => loadCounter(true), 10000)
      return
    }
    if (!state.user) return
    if (path === '/orders') {
      const hasActive = state.orders.some((o) => ['pending', 'preparing', 'ready'].includes(o.status))
      if (hasActive) {
        pollTimer = setInterval(() => loadOrders(true), 15000)
      }
    } else if (path === '/admin/orders' && state.user.role === 'admin') {
      pollTimer = setInterval(() => loadAdminOrders(true), 15000)
    }
  }

  function onRouteChange() {
    const path = currentPath()
    if (path === '/counter') {
      loadCounter()
    }
    if (!state.authLoading && state.user) {
      if ((path === '/' || path === '/cart' || path === '/admin/menu') && !state.menuLoaded) {
        loadMenu()
      }
      if (path === '/orders') {
        loadOrders()
      }
      if (path === '/admin/orders' && state.user.role === 'admin') {
        loadAdminOrders()
      }
    }
    render()
    syncPolling()
  }

  function renderVeg(isVeg) {
    return `<span class="veg-box ${isVeg ? '' : 'nonveg'}" role="img" aria-label="${isVeg ? 'Vegetarian' : 'Non-vegetarian'}"><span class="veg-dot"></span></span>`
  }

  function renderStepper(itemId, name, qty, disabled = false) {
    return `
      <div class="stepper">
        <button type="button" class="stepper-btn" data-action="dec" data-id="${esc(itemId)}" aria-label="Decrease quantity of ${esc(name)}" ${disabled ? 'disabled' : ''}>${icon('minus')}</button>
        <span class="stepper-qty" aria-live="polite">${qty}</span>
        <button type="button" class="stepper-btn" data-action="inc" data-id="${esc(itemId)}" aria-label="Increase quantity of ${esc(name)}" ${disabled || qty >= MAX_QTY ? 'disabled' : ''}>${icon('plus')}</button>
      </div>
    `
  }

  function renderShell(title, contentHtml, { searchSlot = '' } = {}) {
    const path = currentPath()
    const count = cartCount()
    const initial = esc((state.user?.full_name || state.user?.email || 'S').trim().charAt(0).toUpperCase() || 'S')
    const isAdmin = state.user?.role === 'admin'

    const studentLinks = [
      { to: '/', label: 'Menu', iconName: 'utensils' },
      { to: '/cart', label: 'Cart', iconName: 'bag', badge: count },
      { to: '/orders', label: 'My Orders', iconName: 'orders' },
      { to: '/counter', label: 'Pickup Board', iconName: 'board' },
    ]
    const adminLinks = isAdmin
      ? [
          { to: '/admin/orders', label: 'Staff Orders', iconName: 'staff' },
          { to: '/admin/menu', label: 'Staff Menu', iconName: 'utensils' },
        ]
      : []

    return `
      <div class="shell">
        <aside class="sidebar" aria-label="Primary navigation">
          <div class="sidebar-top">
            <a href="/" data-link="/" class="brand-link">
              <span class="brand-badge">${icon('utensils')}</span>
              <span>Smart Canteen</span>
            </a>
            <nav class="nav-list">
              ${studentLinks
                .map(
                  (n) => `
                  <a href="${n.to}" data-link="${n.to}" class="nav-item ${path === n.to ? 'active' : ''}">
                    <span class="nav-item-left">${icon(n.iconName)}<span>${n.label}</span></span>
                    ${n.badge ? `<span class="count-pill">${n.badge}</span>` : ''}
                  </a>`,
                )
                .join('')}
              ${
                adminLinks.length
                  ? `<div class="nav-section-label">Staff</div>` +
                    adminLinks
                      .map(
                        (n) => `
                        <a href="${n.to}" data-link="${n.to}" class="nav-item ${path === n.to ? 'active' : ''}">
                          <span class="nav-item-left">${icon(n.iconName)}<span>${n.label}</span></span>
                        </a>`,
                      )
                      .join('')
                  : ''
              }
            </nav>
          </div>
          <div class="sidebar-footer">
            ${
              state.user
                ? `<div class="muted" style="padding: 0 12px 6px;">${esc(state.user.full_name || state.user.email)} (${esc(state.user.role)})</div>
                   <button type="button" class="nav-item" data-action="logout">${icon('logout')}<span>Log out</span></button>`
                : `<a href="/login" data-link="/login" class="nav-item">${icon('staff')}<span>Sign in</span></a>`
            }
          </div>
        </aside>

        <div class="main-col">
          <header class="mobile-topbar">
            <a href="/" data-link="/" class="brand-link" style="font-size:16px;padding:0;">
              <span class="brand-badge">${icon('utensils')}</span>
              <span>Smart Canteen</span>
            </a>
            <div class="mobile-topbar-actions">
              <a href="/cart" data-link="/cart" class="icon-btn" aria-label="Cart">
                ${icon('bag')}
                ${count > 0 ? `<span class="badge-dot">${count}</span>` : ''}
              </a>
              <span class="avatar-circle" title="${esc(state.user?.full_name || 'Guest')}">${initial}</span>
            </div>
          </header>

          <div class="page-header">
            <div class="page-header-inner">
              <h1 class="page-title">${esc(title)}</h1>
              <div class="header-right">
                ${searchSlot}
                <span class="avatar-circle avatar-desktop" title="${esc(state.user?.full_name || 'Guest')}">${initial}</span>
              </div>
            </div>
          </div>

          <main class="page-content">${contentHtml}</main>
        </div>

        <nav class="bottom-nav" aria-label="Mobile navigation">
          <div class="bottom-nav-grid">
            ${[
              ...studentLinks.slice(0, 3),
              isAdmin
                ? { to: '/admin/orders', label: 'Staff', iconName: 'staff' }
                : { to: '/counter', label: 'Board', iconName: 'board' },
            ]
              .map(
                (n) => `
                <a href="${n.to}" data-link="${n.to}" class="bottom-tab ${path === n.to ? 'active' : ''}">
                  <span class="bottom-tab-icon">
                    ${icon(n.iconName)}
                    ${n.badge ? `<span class="badge-dot" style="top:-6px;right:-10px;">${n.badge}</span>` : ''}
                  </span>
                  <span>${n.label === 'My Orders' ? 'Orders' : n.label}</span>
                </a>`,
              )
              .join('')}
          </div>
        </nav>
      </div>
      ${
        state.toast
          ? `<div class="toast" role="status" aria-live="polite">
              <span>${esc(state.toast)}</span>
              <button type="button" class="icon-btn" style="width:36px;height:36px;border:none;background:transparent;" data-action="dismiss-toast" aria-label="Dismiss notification">${icon('close')}</button>
            </div>`
          : ''
      }
    `
  }

  function renderAuthPage(mode) {
    if (!state.authLoading && state.user) {
      navigate('/')
      return ''
    }
    const isSignup = mode === 'signup'
    return `
      <main class="auth-page">
        <div class="auth-wrap">
          <a href="/" data-link="/" class="brand-link" style="margin:0 auto;">
            <span class="brand-badge">${icon('utensils')}</span>
            <span>Smart Canteen</span>
          </a>
          <div class="card">
            <h1 class="page-title" style="margin-bottom:6px;">${isSignup ? 'Create account' : 'Log in'}</h1>
            <p class="muted" style="margin:0 0 18px;">${
              isSignup
                ? 'Sign up as a student to browse dishes and place canteen orders.'
                : 'Sign in with your student or staff account.'
            }</p>
            <div id="auth-error"></div>
            <form id="auth-form" class="auth-form" data-mode="${mode}">
              ${
                isSignup
                  ? `<div class="field">
                      <label class="field-label" for="auth-name">Full name</label>
                      <input id="auth-name" class="input" name="fullName" type="text" required placeholder="Aarav Sharma" />
                    </div>`
                  : ''
              }
              <div class="field">
                <label class="field-label" for="auth-email">Email</label>
                <input id="auth-email" class="input" name="email" type="email" required placeholder="student@college.edu" />
              </div>
              <div class="field">
                <label class="field-label" for="auth-password">Password</label>
                <input id="auth-password" class="input" name="password" type="password" required minlength="6" placeholder="${isSignup ? 'At least 6 characters' : 'Enter your password'}" />
              </div>
              <button type="submit" class="btn btn-primary" style="width:100%;">${isSignup ? 'Create account' : 'Log in'}</button>
              <button type="button" class="btn btn-secondary" data-action="guest-login" style="width:100%;">Continue as Guest Student</button>
            </form>
            <p class="muted" style="text-align:center;margin:18px 0 0;">
              ${
                isSignup
                  ? `Already have an account? <a href="/login" data-link="/login" style="color:var(--heat);font-weight:500;">Log in</a>`
                  : `New student? <a href="/signup" data-link="/signup" style="color:var(--heat);font-weight:500;">Create an account</a>`
              }
            </p>
            ${
              !isSignup
                ? `<p class="muted" style="text-align:center;margin:8px 0 0;">Demo staff: admin@canteen.local / admin1234</p>`
                : ''
            }
          </div>
        </div>
      </main>
    `
  }

  function renderMenuPage() {
    const searchSlot = `
      <div class="search-wrap">
        <label for="menu-search" class="sr-only">Search menu items</label>
        <span class="search-icon">${icon('search')}</span>
        <input id="menu-search" class="input search-input" type="search" value="${esc(state.searchQuery)}" placeholder="Search dishes..." />
        ${state.searchQuery ? `<button type="button" class="search-clear" data-action="clear-search" aria-label="Clear search">${icon('close')}</button>` : ''}
      </div>
    `

    if (state.authLoading || (state.user && !state.menuLoaded)) {
      const skel = `
        <div class="stack">
          <div class="chips-row">${Array.from({ length: 4 }).map(() => `<div class="skeleton" style="width:96px;height:44px;"></div>`).join('')}</div>
          <div class="menu-grid">${Array.from({ length: 4 }).map(() => `<div class="skeleton" style="height:260px;"></div>`).join('')}</div>
        </div>`
      return renderShell('Menu', skel, { searchSlot })
    }

    if (!state.user) {
      return renderShell(
        'Menu',
        `<div class="empty-state">
          <div class="empty-icon">${icon('utensils')}</div>
          <h2 style="margin:0;font-size:18px;">Sign in to browse the menu</h2>
          <p class="muted" style="margin:0;max-width:340px;">Sign in with your student account or continue as a guest to view today's dishes and place orders.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:8px;">
            <a href="/login" data-link="/login" class="btn btn-primary">Sign in</a>
            <button type="button" class="btn btn-outline" data-action="guest-login">Continue as Guest</button>
          </div>
        </div>`,
        { searchSlot },
      )
    }

    if (state.menuError) {
      return renderShell(
        'Menu',
        `<div class="alert-error" role="alert">
          <div style="display:flex;gap:10px;align-items:flex-start;">${icon('alert')}<div><strong>Could not load menu</strong><div class="muted">${esc(state.menuError)}</div></div></div>
          <button type="button" class="btn btn-outline btn-sm" data-action="retry-menu">Try again</button>
        </div>`,
        { searchSlot },
      )
    }

    const categories = ['All', ...new Set(state.menuItems.map((i) => i.category).filter(Boolean))]
    const q = state.searchQuery.trim().toLowerCase()
    const filtered = state.menuItems.filter((item) => {
      const catOk = state.selectedCategory === 'All' || item.category === state.selectedCategory
      const qOk = !q || item.name.toLowerCase().includes(q)
      return catOk && qOk
    })
    const showPopular = state.popularItems.length > 0 && !q && state.selectedCategory === 'All'

    const body = `
      <div class="stack">
        <div class="chips-row" role="tablist" aria-label="Menu categories">
          ${categories
            .map(
              (cat) => `
              <button type="button" role="tab" aria-selected="${state.selectedCategory === cat}" class="chip ${state.selectedCategory === cat ? 'active' : ''}" data-action="select-cat" data-cat="${esc(cat)}">
                ${esc(cat)}
              </button>`,
            )
            .join('')}
        </div>

        ${
          showPopular
            ? `<section>
                <div class="section-head"><h2 class="section-title">Popular This Week</h2></div>
                <div class="popular-row">
                  ${state.popularItems
                    .map((item) => {
                      const qty = getQty(item.id)
                      return `
                        <article class="popular-card ${item.is_available ? '' : 'sold-out'}">
                          <div class="popular-thumb">
                            ${item.image_url ? `<img src="${esc(item.image_url)}" alt="${esc(item.name)}" class="dish-img" loading="lazy" />` : icon('utensils')}
                          </div>
                          <div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:8px;">
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                              <span class="pill pill-popular">Popular</span>
                              ${renderVeg(item.is_veg)}
                            </div>
                            <strong style="font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(item.name)}</strong>
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                              <span class="price" style="font-size:14px;">${formatRupees(item.price)}</span>
                              ${
                                !item.is_available
                                  ? `<span class="muted">Sold out</span>`
                                  : qty > 0
                                    ? renderStepper(item.id, item.name, qty)
                                    : `<button type="button" class="btn btn-primary btn-sm" data-action="add-item" data-id="${esc(item.id)}" data-name="${esc(item.name)}">Add</button>`
                              }
                            </div>
                          </div>
                        </article>`
                    })
                    .join('')}
                </div>
              </section>`
            : ''
        }

        <section>
          <div class="section-head">
            <h2 class="section-title">${esc(state.selectedCategory === 'All' ? 'All Items' : state.selectedCategory)}</h2>
            <span class="muted">${filtered.length} ${filtered.length === 1 ? 'item' : 'items'}</span>
          </div>
          ${
            filtered.length === 0
              ? `<div class="empty-state">
                  <div class="empty-icon">${icon('search')}</div>
                  <h3 style="margin:0;">No matching dishes</h3>
                  <p class="muted" style="margin:0;">Try another search term or switch back to all categories.</p>
                  <button type="button" class="btn btn-primary" data-action="clear-filters">Clear filters</button>
                </div>`
              : `<div class="menu-grid">
                  ${filtered
                    .map((item) => {
                      const qty = getQty(item.id)
                      return `
                        <article class="menu-card ${item.is_available ? '' : 'sold-out'}">
                          <div class="menu-thumb">
                            ${item.image_url ? `<img src="${esc(item.image_url)}" alt="${esc(item.name)}" class="dish-img" loading="lazy" />` : icon('utensils')}
                            ${!item.is_available ? `<span class="pill pill-completed sold-out-pill">Sold out</span>` : ''}
                          </div>
                          <div class="menu-body">
                            <div>
                              <div class="menu-title-row">
                                <h3 class="menu-title">${esc(item.name)}</h3>
                                ${renderVeg(item.is_veg)}
                              </div>
                              ${item.description ? `<p class="menu-desc">${esc(item.description)}</p>` : ''}
                            </div>
                            <div class="menu-footer">
                              <span class="price">${formatRupees(item.price)}</span>
                              ${
                                !item.is_available
                                  ? `<button type="button" class="btn btn-primary btn-sm" disabled>Sold out</button>`
                                  : qty > 0
                                    ? renderStepper(item.id, item.name, qty)
                                    : `<button type="button" class="btn btn-primary btn-sm" data-action="add-item" data-id="${esc(item.id)}" data-name="${esc(item.name)}">Add</button>`
                              }
                            </div>
                          </div>
                        </article>`
                    })
                    .join('')}
                </div>`
          }
        </section>
      </div>
    `
    return renderShell('Menu', body, { searchSlot })
  }

  function renderCartPage() {
    if (!state.user) {
      return renderShell(
        'Cart',
        `<div class="empty-state">
          <div class="empty-icon">${icon('bag')}</div>
          <h2 style="margin:0;font-size:18px;">Sign in to checkout</h2>
          <p class="muted" style="margin:0;">Your cart stays saved here. Sign in to place an order.</p>
          <a href="/login" data-link="/login" class="btn btn-primary">Sign in</a>
        </div>`,
      )
    }

    if (state.cart.length === 0) {
      return renderShell(
        'Cart',
        `<div class="empty-state">
          <div class="empty-icon">${icon('bag')}</div>
          <h2 style="margin:0;font-size:18px;">Your cart is empty</h2>
          <p class="muted" style="margin:0;">Add dishes from the canteen menu to start your order.</p>
          <a href="/" data-link="/" class="btn btn-primary">Browse menu</a>
        </div>`,
      )
    }

    const menuMap = new Map(state.menuItems.map((i) => [i.id, i]))
    const lines = state.cart
      .map((line) => (menuMap.has(line.menu_item_id) ? { ...line, item: menuMap.get(line.menu_item_id) } : null))
      .filter(Boolean)

    const total = lines.reduce((s, l) => s + l.item.price * l.quantity, 0)
    const count = lines.reduce((s, l) => s + l.quantity, 0)
    const hasSoldOut = lines.some((l) => !l.item.is_available)

    const body = `
      <div class="cart-layout">
        <div class="cart-list">
          ${state.cartError ? `<div class="alert-error" role="alert"><span>${icon('alert')} ${esc(state.cartError)}</span></div>` : ''}
          ${lines
            .map(
              ({ item, quantity }) => `
              <div class="cart-line">
                <div class="cart-line-left">
                  <div class="popular-thumb" style="width:64px;height:64px;">
                    ${item.image_url ? `<img src="${esc(item.image_url)}" alt="${esc(item.name)}" class="dish-img" />` : icon('utensils')}
                  </div>
                  <div style="min-width:0;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      ${renderVeg(item.is_veg)}
                      <strong style="font-size:14px;">${esc(item.name)}</strong>
                    </div>
                    <div class="muted">${formatRupees(item.price)} each</div>
                    ${!item.is_available ? `<div style="color:var(--heat);font-size:12px;font-weight:500;">Sold out — remove to order</div>` : ''}
                  </div>
                </div>
                <div class="cart-line-right">
                  ${renderStepper(item.id, item.name, quantity, state.placingOrder)}
                  <span class="price" style="min-width:64px;text-align:right;">${formatRupees(item.price * quantity)}</span>
                  <button type="button" class="icon-btn" style="border:none;background:transparent;" data-action="remove-item" data-id="${esc(item.id)}" aria-label="Remove ${esc(item.name)}" ${state.placingOrder ? 'disabled' : ''}>${icon('trash')}</button>
                </div>
              </div>`,
            )
            .join('')}
        </div>

        <div class="card">
          <h2 class="section-title" style="margin-bottom:16px;">Order summary</h2>
          <div class="field" style="margin-bottom:16px;">
            <div style="display:flex;justify-content:space-between;">
              <label for="cart-note" class="field-label">Note for canteen (optional)</label>
              <span id="cart-note-count" class="muted">${state.cartNote.length}/200</span>
            </div>
            <textarea id="cart-note" class="textarea" maxlength="200" placeholder="Less spicy, no onions, etc." ${state.placingOrder ? 'disabled' : ''}>${esc(state.cartNote)}</textarea>
          </div>
          <div style="border-top:1px solid var(--flame-border);padding-top:14px;display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">
            <div style="display:flex;justify-content:space-between;" class="muted"><span>Items</span><span>${count}</span></div>
            <div style="display:flex;justify-content:space-between;font-weight:600;"><span>Total</span><span>${formatRupees(total)}</span></div>
            <span class="muted" style="font-size:12px;">Final total is calculated by the server when placed.</span>
          </div>
          <button type="button" class="btn btn-primary" style="width:100%;" data-action="place-order" ${state.placingOrder || hasSoldOut || lines.length === 0 ? 'disabled' : ''}>
            ${state.placingOrder ? 'Placing order...' : 'Place order'}
          </button>
        </div>
      </div>
    `
    return renderShell('Cart', body)
  }

  function renderOrdersPage() {
    if (!state.user) {
      return renderShell(
        'My Orders',
        `<div class="empty-state">
          <div class="empty-icon">${icon('orders')}</div>
          <h2 style="margin:0;font-size:18px;">Sign in to view your orders</h2>
          <a href="/login" data-link="/login" class="btn btn-primary">Sign in</a>
        </div>`,
      )
    }

    if (!state.ordersLoaded) {
      return renderShell(
        'My Orders',
        `<div class="orders-list">${Array.from({ length: 3 }).map(() => `<div class="skeleton" style="height:160px;"></div>`).join('')}</div>`,
      )
    }

    if (state.ordersError) {
      return renderShell(
        'My Orders',
        `<div class="alert-error" role="alert">
          <span>${icon('alert')} ${esc(state.ordersError)}</span>
          <button type="button" class="btn btn-outline btn-sm" data-action="refresh-orders">Try again</button>
        </div>`,
      )
    }

    if (state.orders.length === 0) {
      return renderShell(
        'My Orders',
        `<div class="empty-state">
          <div class="empty-icon">${icon('orders')}</div>
          <h2 style="margin:0;font-size:18px;">No orders yet</h2>
          <p class="muted" style="margin:0;">Once you place an order from the menu, track its status here.</p>
          <a href="/" data-link="/" class="btn btn-primary">Browse menu</a>
        </div>`,
      )
    }

    const body = `
      <div class="orders-list">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="muted">Newest orders first</span>
          <button type="button" class="btn btn-outline btn-sm" data-action="refresh-orders">Refresh</button>
        </div>
        ${state.orders
          .map(
            (order) => `
            <article class="card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                <div>
                  <h2 style="margin:0;font-size:16px;">Order #${order.order_number}</h2>
                  <span class="muted">${esc(formatTime(order.created_at))}</span>
                </div>
                <span class="pill pill-${esc(order.status)}">${esc(order.status)}</span>
              </div>
              <ul class="order-items-list">
                ${(order.order_items || [])
                  .map(
                    (l) => `
                    <li class="order-line">
                      <span><strong>${l.quantity}×</strong> ${esc(l.item_name)}</span>
                      <span class="muted">${formatRupees(l.unit_price * l.quantity)}</span>
                    </li>`,
                  )
                  .join('')}
              </ul>
              ${order.note ? `<div class="note-box">Note: ${esc(order.note)}</div>` : ''}
              <div class="order-footer">
                <div><span class="muted">Total </span><span class="price">${formatRupees(order.total)}</span></div>
                ${
                  order.status === 'pending'
                    ? `<button type="button" class="btn btn-destructive btn-sm" data-action="cancel-order" data-id="${esc(order.id)}" ${state.cancellingId === order.id ? 'disabled' : ''}>
                        ${state.cancellingId === order.id ? 'Cancelling...' : 'Cancel order'}
                      </button>`
                    : ''
                }
              </div>
            </article>`,
          )
          .join('')}
      </div>
    `
    return renderShell('My Orders', body)
  }

  function waitingMinutes(iso) {
    const ms = Date.now() - new Date(iso).getTime()
    return Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 60000) : 0
  }

  function renderAdminOrdersPage() {
    if (!state.user || state.user.role !== 'admin') {
      return renderShell('Staff Orders', `<div class="empty-state"><h2>Admin access required</h2><a href="/" data-link="/" class="btn btn-primary">Back to Menu</a></div>`)
    }
    const statuses = ['all', 'pending', 'preparing', 'ready', 'completed', 'cancelled']
    const nextAction = {
      pending: [{ status: 'preparing', label: 'Start preparing', cls: 'btn-primary' }, { status: 'cancelled', label: 'Cancel', cls: 'btn-destructive' }],
      preparing: [{ status: 'ready', label: 'Mark ready', cls: 'btn-primary' }, { status: 'cancelled', label: 'Cancel', cls: 'btn-destructive' }],
      ready: [{ status: 'completed', label: 'Mark completed', cls: 'btn-primary' }],
    }
    const s = state.adminSummary
    const kpiHtml = s
      ? `
        <section class="kpi-grid" aria-label="Today's summary">
          <div class="kpi-card">
            <span class="kpi-label">Today's revenue</span>
            <span class="kpi-value">${formatRupees(s.revenue_today)}</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Active queue</span>
            <span class="kpi-value">${s.active_count}</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Completed today</span>
            <span class="kpi-value">${s.completed_today}</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Top dish today</span>
            <span class="kpi-value" style="font-size:17px;">${s.top_dish ? `${esc(s.top_dish.name)} (${s.top_dish.quantity})` : 'No orders yet'}</span>
          </div>
        </section>
      `
      : ''

    const batches = s?.prep_batches || []
    const prepHtml = batches.length
      ? `
        <section class="prep-strip" aria-label="Prep queue">
          <strong style="font-size:14px;">Prep queue</strong>
          ${batches.map((b) => `<span class="prep-chip"><strong>${b.quantity}×</strong> ${esc(b.item_name)}</span>`).join('')}
        </section>
      `
      : ''

    const body = `
      <div class="stack">
        ${kpiHtml}
        ${prepHtml}
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div class="chips-row">
            ${statuses.map((st) => `<button type="button" class="chip ${state.adminOrderFilter === st ? 'active' : ''}" data-action="admin-filter" data-status="${st}" style="text-transform:capitalize;">${st}</button>`).join('')}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <a href="/counter" data-link="/counter" class="btn btn-outline btn-sm">Pickup board</a>
            <a href="/api/admin/orders.csv" download="canteen-orders.csv" class="btn btn-outline btn-sm">Export CSV</a>
            <button type="button" class="btn btn-secondary btn-sm" data-action="admin-seed-demo" ${state.adminSeedingDemo ? 'disabled' : ''}>${state.adminSeedingDemo ? 'Seeding...' : 'Seed demo orders'}</button>
            <button type="button" class="btn btn-outline btn-sm" data-action="refresh-admin-orders">Refresh</button>
          </div>
        </div>
        ${state.adminOrdersError ? `<div class="alert-error" role="alert"><span>${esc(state.adminOrdersError)}</span></div>` : ''}
        ${
          state.adminOrders.length === 0
            ? `<div class="empty-state">
                <h2 style="margin:0;font-size:18px;">No orders in queue</h2>
                <p class="muted" style="margin:0;">Seed sample orders for a live demo or wait for student orders.</p>
              </div>`
            : `<div class="orders-list">
                ${state.adminOrders
                  .map((o) => {
                    const mins = waitingMinutes(o.created_at)
                    const isLate = o.status === 'pending' && mins >= 5
                    const confirmingCancel = state.adminConfirmCancelId === o.id
                    return `
                    <article class="card">
                      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                        <div>
                          <h3 style="margin:0;font-size:16px;">Order #${o.order_number} · ${esc(o.customer_name || o.customer_email)}</h3>
                          <span class="muted">${esc(o.customer_email)} · ${esc(formatTime(o.created_at))}</span>
                        </div>
                        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                          ${isLate ? `<span class="pill pill-waiting">Waiting ${mins}m</span>` : ''}
                          <span class="pill pill-${esc(o.status)}">${esc(o.status)}</span>
                        </div>
                      </div>
                      <ul class="order-items-list">
                        ${(o.order_items || []).map((l) => `<li class="order-line"><span><strong>${l.quantity}×</strong> ${esc(l.item_name)}</span><span>${formatRupees(l.unit_price * l.quantity)}</span></li>`).join('')}
                      </ul>
                      ${o.note ? `<div class="note-box">Note: ${esc(o.note)}</div>` : ''}
                      <div class="order-footer">
                        <span class="price">Total ${formatRupees(o.total)}</span>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                          ${
                            confirmingCancel
                              ? `<span class="muted">Cancel #${o.order_number}?</span>
                                 <button type="button" class="btn btn-destructive btn-sm" data-action="admin-status" data-id="${esc(o.id)}" data-status="cancelled" ${state.adminBusyOrderId === o.id ? 'disabled' : ''}>Confirm cancel</button>
                                 <button type="button" class="btn btn-outline btn-sm" data-action="admin-abort-cancel">Keep</button>`
                              : (nextAction[o.status] || [])
                                  .map((a) =>
                                    a.status === 'cancelled'
                                      ? `<button type="button" class="btn ${a.cls} btn-sm" data-action="admin-ask-cancel" data-id="${esc(o.id)}" ${state.adminBusyOrderId === o.id ? 'disabled' : ''}>${a.label}</button>`
                                      : `<button type="button" class="btn ${a.cls} btn-sm" data-action="admin-status" data-id="${esc(o.id)}" data-status="${a.status}" ${state.adminBusyOrderId === o.id ? 'disabled' : ''}>${a.label}</button>`,
                                  )
                                  .join('')
                          }
                        </div>
                      </div>
                    </article>`
                  })
                  .join('')}
              </div>`
        }
      </div>
    `
    return renderShell('Staff Orders', body)
  }

  function renderCounterPage() {
    if (!state.counterLoaded) {
      return renderShell(
        'Pickup Board',
        `<div class="counter-board">
          <div class="skeleton" style="height:240px;"></div>
          <div class="skeleton" style="height:240px;"></div>
        </div>`,
      )
    }

    if (state.counterError) {
      return renderShell(
        'Pickup Board',
        `<div class="alert-error" role="alert">
          <span>${icon('alert')} ${esc(state.counterError)}</span>
          <button type="button" class="btn btn-outline btn-sm" data-action="refresh-counter">Try again</button>
        </div>`,
      )
    }

    const preparing = state.counterTickets.filter((t) => t.status === 'preparing')
    const ready = state.counterTickets.filter((t) => t.status === 'ready')

    const renderTickets = (list, isReady) =>
      list.length
        ? `<div class="counter-tickets">
            ${list
              .map(
                (t) => `
                <div class="counter-ticket ${isReady ? 'counter-ticket-ready' : ''}">
                  <span class="counter-ticket-num">#${t.order_number}</span>
                  <span class="muted">${t.item_count} ${t.item_count === 1 ? 'item' : 'items'}</span>
                </div>`,
              )
              .join('')}
          </div>`
        : `<p class="muted" style="margin:0;">${isReady ? 'No orders waiting at the counter.' : 'No orders currently cooking.'}</p>`

    const body = `
      <div class="stack">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <span class="muted">Live canteen pickup status (refreshes every 10s)</span>
          <button type="button" class="btn btn-outline btn-sm" data-action="refresh-counter">Refresh</button>
        </div>
        <div class="counter-board">
          <section class="counter-col" aria-label="Preparing orders">
            <div class="counter-col-head">
              <h2 class="section-title" style="margin:0;">Preparing</h2>
              <span class="pill pill-preparing">${preparing.length}</span>
            </div>
            ${renderTickets(preparing, false)}
          </section>
          <section class="counter-col" aria-label="Ready for pickup">
            <div class="counter-col-head">
              <h2 class="section-title" style="margin:0;">Ready for pickup</h2>
              <span class="pill pill-ready">${ready.length}</span>
            </div>
            ${renderTickets(ready, true)}
          </section>
        </div>
      </div>
    `
    return renderShell('Pickup Board', body)
  }

  function renderAdminMenuPage() {
    if (!state.user || state.user.role !== 'admin') {
      return renderShell('Staff Menu', `<div class="empty-state"><h2>Admin access required</h2><a href="/" data-link="/" class="btn btn-primary">Back to Menu</a></div>`)
    }
    const editing = state.menuItems.find((i) => i.id === state.adminEditingId) || null
    const body = `
      <div class="stack">
        <div class="card">
          <h2 class="section-title" style="margin-bottom:14px;">${editing ? `Edit ${esc(editing.name)}` : 'Add new dish'}</h2>
          ${state.adminMenuError ? `<div class="alert-error" style="margin-bottom:14px;" role="alert"><span>${esc(state.adminMenuError)}</span></div>` : ''}
          <form id="admin-dish-form" class="auth-form">
            <div class="admin-form-grid">
              <div class="field">
                <label class="field-label" for="dish-name">Dish name</label>
                <input id="dish-name" class="input" name="name" required value="${esc(editing?.name || '')}" placeholder="Masala Dosa" />
              </div>
              <div class="field">
                <label class="field-label" for="dish-price">Price (₹)</label>
                <input id="dish-price" class="input" name="price" type="number" min="0" step="0.01" required value="${editing ? esc(editing.price) : ''}" placeholder="45" />
              </div>
              <div class="field">
                <label class="field-label" for="dish-cat">Category</label>
                <input id="dish-cat" class="input" name="category" required value="${esc(editing?.category || '')}" placeholder="Breakfast" />
              </div>
              <div class="field">
                <label class="field-label" for="dish-img">Image URL (optional)</label>
                <input id="dish-img" class="input" name="image_url" value="${esc(editing?.image_url || '')}" placeholder="/static/images/menu/masala-dosa.jpg" />
              </div>
            </div>
            <div class="field">
              <label class="field-label" for="dish-desc">Description</label>
              <textarea id="dish-desc" class="textarea" name="description" placeholder="Short description...">${esc(editing?.description || '')}</textarea>
            </div>
            <div style="display:flex;gap:20px;flex-wrap:wrap;">
              <label class="checkbox-row"><input type="checkbox" name="is_veg" ${editing ? (editing.is_veg ? 'checked' : '') : 'checked'} /> Vegetarian</label>
              <label class="checkbox-row"><input type="checkbox" name="is_available" ${editing ? (editing.is_available ? 'checked' : '') : 'checked'} /> Available</label>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button type="submit" class="btn btn-primary">${editing ? 'Save changes' : 'Add dish'}</button>
              ${editing ? `<button type="button" class="btn btn-outline" data-action="admin-cancel-edit">Cancel</button>` : ''}
            </div>
          </form>
        </div>

        <div class="orders-list">
          ${state.menuItems
            .map(
              (item) => `
              <div class="cart-line">
                <div class="cart-line-left">
                  <div style="min-width:0;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      ${renderVeg(item.is_veg)}
                      <strong>${esc(item.name)}</strong>
                      <span class="pill ${item.is_available ? 'pill-ready' : 'pill-cancelled'}">${item.is_available ? 'Available' : 'Sold out'}</span>
                    </div>
                    <div class="muted">${esc(item.category)} · ${formatRupees(item.price)}</div>
                  </div>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-outline btn-sm" data-action="admin-toggle-avail" data-id="${esc(item.id)}">${item.is_available ? 'Mark sold out' : 'Mark available'}</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-action="admin-edit-dish" data-id="${esc(item.id)}">Edit</button>
                  <button type="button" class="btn btn-destructive btn-sm" data-action="admin-delete-dish" data-id="${esc(item.id)}">Delete</button>
                </div>
              </div>`,
            )
            .join('')}
        </div>
      </div>
    `
    return renderShell('Staff Menu', body)
  }

  function render() {
    const app = document.getElementById('app')
    const activeEl = document.activeElement
    const activeId = activeEl?.id || null
    const selStart = activeEl?.selectionStart ?? null
    const selEnd = activeEl?.selectionEnd ?? null

    const path = currentPath()
    let html = ''
    if (path === '/login') html = renderAuthPage('login')
    else if (path === '/signup') html = renderAuthPage('signup')
    else if (path === '/cart') html = renderCartPage()
    else if (path === '/orders') html = renderOrdersPage()
    else if (path === '/admin/orders') html = renderAdminOrdersPage()
    else if (path === '/admin/menu') html = renderAdminMenuPage()
    else if (path === '/counter') html = renderCounterPage()
    else html = renderMenuPage()

    app.innerHTML = html

    if (activeId) {
      const nextEl = document.getElementById(activeId)
      if (nextEl) {
        nextEl.focus()
        if (typeof selStart === 'number' && typeof nextEl.setSelectionRange === 'function') {
          try {
            nextEl.setSelectionRange(selStart, selEnd)
          } catch {
            // ignore non-text inputs
          }
        }
      }
    }
  }

  document.addEventListener('click', async (e) => {
    const link = e.target.closest('a[data-link]')
    if (link) {
      e.preventDefault()
      navigate(link.getAttribute('data-link'))
      return
    }

    const btn = e.target.closest('[data-action]')
    if (!btn) return
    const action = btn.getAttribute('data-action')
    const id = btn.getAttribute('data-id')

    if (action === 'add-item') {
      setQty(id, 1)
      showToast(`Added ${btn.getAttribute('data-name')} to cart`)
    } else if (action === 'inc') {
      setQty(id, getQty(id) + 1)
    } else if (action === 'dec') {
      setQty(id, getQty(id) - 1)
    } else if (action === 'remove-item') {
      setQty(id, 0)
    } else if (action === 'select-cat') {
      state.selectedCategory = btn.getAttribute('data-cat')
      render()
    } else if (action === 'clear-search') {
      state.searchQuery = ''
      render()
    } else if (action === 'clear-filters') {
      state.searchQuery = ''
      state.selectedCategory = 'All'
      render()
    } else if (action === 'retry-menu') {
      state.menuLoaded = false
      loadMenu()
    } else if (action === 'dismiss-toast') {
      state.toast = ''
      render()
    } else if (action === 'logout') {
      try {
        await apiFetch('/api/auth/logout', { method: 'POST' })
      } finally {
        state.user = null
        state.menuLoaded = false
        state.ordersLoaded = false
        navigate('/login')
      }
    } else if (action === 'guest-login') {
      btn.disabled = true
      try {
        const res = await apiFetch('/api/auth/guest', { method: 'POST' })
        state.user = res.user
        navigate('/')
      } catch (err) {
        showToast(friendlyError(err, 'Could not start guest session.'), 'error')
      } finally {
        btn.disabled = false
      }
    } else if (action === 'place-order') {
      if (state.placingOrder) return
      const menuIds = new Set(state.menuItems.map((i) => i.id))
      const checkoutItems = state.cart.filter((l) => menuIds.has(l.menu_item_id))
      if (checkoutItems.length === 0) return

      state.placingOrder = true
      state.cartError = ''
      render()
      try {
        await apiFetch('/api/orders', {
          method: 'POST',
          body: JSON.stringify({ items: checkoutItems, note: state.cartNote.trim() || null }),
        })
        state.cart = []
        state.cartNote = ''
        saveCart()
        showToast('Order placed!')
        navigate('/orders')
      } catch (err) {
        state.cartError = friendlyError(err, 'Could not place your order. Try again.')
      } finally {
        state.placingOrder = false
        render()
      }
    } else if (action === 'refresh-orders') {
      loadOrders()
    } else if (action === 'cancel-order') {
      if (state.cancellingId) return
      state.cancellingId = id
      render()
      try {
        await apiFetch(`/api/orders/${encodeURIComponent(id)}/cancel`, { method: 'POST' })
        state.orders = state.orders.map((o) => (o.id === id ? { ...o, status: 'cancelled' } : o))
        showToast('Order cancelled')
      } catch (err) {
        showToast(friendlyError(err, 'Could not cancel this order.'), 'error')
      } finally {
        state.cancellingId = null
        render()
      }
    } else if (action === 'admin-filter') {
      state.adminOrderFilter = btn.getAttribute('data-status')
      loadAdminOrders()
    } else if (action === 'refresh-admin-orders') {
      loadAdminOrders()
    } else if (action === 'refresh-counter') {
      loadCounter()
    } else if (action === 'admin-seed-demo') {
      if (state.adminSeedingDemo) return
      state.adminSeedingDemo = true
      render()
      try {
        await apiFetch('/api/admin/demo-orders', { method: 'POST' })
        await loadAdminOrders(true)
        showToast('Added 3 demo orders')
      } catch (err) {
        showToast(friendlyError(err, 'Could not seed demo orders.'), 'error')
      } finally {
        state.adminSeedingDemo = false
        render()
      }
    } else if (action === 'admin-ask-cancel') {
      state.adminConfirmCancelId = id
      render()
    } else if (action === 'admin-abort-cancel') {
      state.adminConfirmCancelId = null
      render()
    } else if (action === 'admin-status') {
      const status = btn.getAttribute('data-status')
      state.adminBusyOrderId = id
      state.adminConfirmCancelId = null
      render()
      try {
        await apiFetch(`/api/admin/orders/${encodeURIComponent(id)}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        })
        await loadAdminOrders(true)
        showToast(`Order marked ${status}`)
      } catch (err) {
        showToast(friendlyError(err, 'Could not update status.'), 'error')
      } finally {
        state.adminBusyOrderId = null
        render()
      }
    } else if (action === 'admin-edit-dish') {
      state.adminEditingId = id
      state.adminMenuError = ''
      render()
    } else if (action === 'admin-cancel-edit') {
      state.adminEditingId = null
      state.adminMenuError = ''
      render()
    } else if (action === 'admin-toggle-avail') {
      const dish = state.menuItems.find((i) => i.id === id)
      if (!dish) return
      try {
        await apiFetch(`/api/admin/menu/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ is_available: !dish.is_available }),
        })
        await loadMenu()
        showToast(`${dish.name} updated`)
      } catch (err) {
        showToast(friendlyError(err, 'Could not update dish.'), 'error')
      }
    } else if (action === 'admin-delete-dish') {
      try {
        await apiFetch(`/api/admin/menu/${encodeURIComponent(id)}`, { method: 'DELETE' })
        if (state.adminEditingId === id) state.adminEditingId = null
        await loadMenu()
        showToast('Dish deleted')
      } catch (err) {
        showToast(friendlyError(err, 'Could not delete dish.'), 'error')
      }
    }
  })

  document.addEventListener('input', (e) => {
    if (e.target.id === 'menu-search') {
      state.searchQuery = e.target.value
      render()
    } else if (e.target.id === 'cart-note') {
      state.cartNote = e.target.value.slice(0, 200)
      const countEl = document.getElementById('cart-note-count')
      if (countEl) countEl.textContent = `${state.cartNote.length}/200`
    }
  })

  document.addEventListener('submit', async (e) => {
    if (e.target.id === 'auth-form') {
      e.preventDefault()
      const mode = e.target.getAttribute('data-mode')
      const fd = new FormData(e.target)
      const submitBtn = e.target.querySelector('button[type="submit"]')
      const errBox = document.getElementById('auth-error')
      submitBtn.disabled = true
      errBox.innerHTML = ''
      try {
        const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login'
        const payload = Object.fromEntries(fd.entries())
        const res = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(payload) })
        state.user = res.user
        navigate('/')
      } catch (err) {
        errBox.innerHTML = `<div class="alert-error" role="alert" style="margin-bottom:14px;"><span>${icon('alert')} ${esc(friendlyError(err, 'Authentication failed.'))}</span></div>`
        submitBtn.disabled = false
      }
    } else if (e.target.id === 'admin-dish-form') {
      e.preventDefault()
      const fd = new FormData(e.target)
      const payload = {
        name: fd.get('name'),
        price: Number(fd.get('price')),
        category: fd.get('category'),
        image_url: fd.get('image_url') || null,
        description: fd.get('description') || '',
        is_veg: fd.get('is_veg') === 'on',
        is_available: fd.get('is_available') === 'on',
      }
      state.adminMenuError = ''
      try {
        if (state.adminEditingId) {
          await apiFetch(`/api/admin/menu/${encodeURIComponent(state.adminEditingId)}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
          state.adminEditingId = null
          showToast('Dish saved')
        } else {
          await apiFetch('/api/admin/menu', { method: 'POST', body: JSON.stringify(payload) })
          showToast('Dish added')
        }
        await loadMenu()
      } catch (err) {
        state.adminMenuError = friendlyError(err, 'Could not save dish.')
        render()
      }
    }
  })

  window.addEventListener('popstate', onRouteChange)
  loadSession()
})()
