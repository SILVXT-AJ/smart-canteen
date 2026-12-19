import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { createDb } from './db.js'
import { createApiServer } from './index.js'
import { promoteAdmin } from './promote-admin.js'

function makeTempDbPath() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'smart-canteen-test-'))
  return { dir, dbPath: path.join(dir, 'test.db') }
}

async function startTestServer() {
  const { dir, dbPath } = makeTempDbPath()
  const db = createDb(dbPath)
  const server = createApiServer(db, { sessionSecret: 'test-secret-for-unit-suite' })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  const baseUrl = `http://127.0.0.1:${address.port}`

  return {
    baseUrl,
    db,
    async close() {
      await new Promise((resolve) => server.close(resolve))
      db.close()
      fs.rmSync(dir, { recursive: true, force: true })
    },
  }
}

async function apiRequest(baseUrl, pathname, { method = 'GET', body, cookie } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (cookie) headers.Cookie = cookie

  const res = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const setCookie = res.headers.get('set-cookie')
  const nextCookie = setCookie ? setCookie.split(';')[0] : cookie
  const json = res.status === 204 ? null : await res.json().catch(() => null)
  return { status: res.status, json, cookie: nextCookie, setCookie }
}

test('database initializes schema and seeds menu_items', () => {
  const { dir, dbPath } = makeTempDbPath()
  const db = createDb(dbPath)
  try {
    const rows = db.prepare('SELECT id, name, price, is_veg, is_available FROM menu_items').all()
    assert.equal(rows.length, 5)
    assert.ok(rows.some((r) => r.name === 'Masala Dosa' && r.price === 45))
  } finally {
    db.close()
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('signup forces student role and login/me/logout manage session cookie', async () => {
  const ctx = await startTestServer()
  try {
    const signup = await apiRequest(ctx.baseUrl, '/api/auth/signup', {
      method: 'POST',
      body: {
        email: 'aarav@college.edu',
        password: 'password123',
        fullName: 'Aarav Sharma',
        role: 'admin',
      },
    })
    assert.equal(signup.status, 201)
    assert.equal(signup.json.user.role, 'student')
    assert.ok(signup.cookie?.startsWith('sc_session='))

    const me = await apiRequest(ctx.baseUrl, '/api/auth/me', { cookie: signup.cookie })
    assert.equal(me.status, 200)
    assert.equal(me.json.user.email, 'aarav@college.edu')

    const logout = await apiRequest(ctx.baseUrl, '/api/auth/logout', {
      method: 'POST',
      cookie: signup.cookie,
    })
    assert.equal(logout.status, 200)

    const meAfter = await apiRequest(ctx.baseUrl, '/api/auth/me')
    assert.equal(meAfter.json.user, null)

    const badLogin = await apiRequest(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'aarav@college.edu', password: 'wrongpassword' },
    })
    assert.equal(badLogin.status, 401)
  } finally {
    await ctx.close()
  }
})

test('placeOrder computes authoritative prices server-side, validates qty 1..20, and cancelOrder only cancels own pending orders', async () => {
  const ctx = await startTestServer()
  try {
    const studentA = await apiRequest(ctx.baseUrl, '/api/auth/signup', {
      method: 'POST',
      body: { email: 's1@college.edu', password: 'password123', fullName: 'Student One' },
    })
    const studentB = await apiRequest(ctx.baseUrl, '/api/auth/signup', {
      method: 'POST',
      body: { email: 's2@college.edu', password: 'password123', fullName: 'Student Two' },
    })

    // Mark Filter Coffee sold out to verify availability enforcement
    ctx.db
      .prepare('UPDATE menu_items SET is_available = 0 WHERE id = ?')
      .run('11111111-1111-4111-8111-111111111104')

    const unauthMenu = await apiRequest(ctx.baseUrl, '/api/menu')
    assert.equal(unauthMenu.status, 401)

    const menuRes = await apiRequest(ctx.baseUrl, '/api/menu', { cookie: studentA.cookie })
    assert.equal(menuRes.status, 200)
    assert.equal(menuRes.json.length, 5)
    assert.equal(typeof menuRes.json[0].is_veg, 'boolean')

    // Reject unavailable item
    const soldOutOrder = await apiRequest(ctx.baseUrl, '/api/orders', {
      method: 'POST',
      cookie: studentA.cookie,
      body: { items: [{ menu_item_id: '11111111-1111-4111-8111-111111111104', quantity: 1 }] },
    })
    assert.equal(soldOutOrder.status, 400)
    assert.match(soldOutOrder.json.error, /no longer available/i)

    // Reject quantity > 20
    const tooMany = await apiRequest(ctx.baseUrl, '/api/orders', {
      method: 'POST',
      cookie: studentA.cookie,
      body: { items: [{ menu_item_id: '11111111-1111-4111-8111-111111111101', quantity: 21 }] },
    })
    assert.equal(tooMany.status, 400)
    assert.match(tooMany.json.error, /invalid quantity/i)

    // Valid order: client tries passing tampered unit_price = 1, server must ignore it (2 * 45 = 90)
    const placed = await apiRequest(ctx.baseUrl, '/api/orders', {
      method: 'POST',
      cookie: studentA.cookie,
      body: {
        items: [
          { menu_item_id: '11111111-1111-4111-8111-111111111101', quantity: 2, price: 1 },
        ],
        note: '  No onions please  ',
      },
    })
    assert.equal(placed.status, 201)
    assert.ok(placed.json.id)

    // Popular items should reflect Masala Dosa = 2
    const popular = await apiRequest(ctx.baseUrl, '/api/menu/popular?days=7&limit=8', {
      cookie: studentA.cookie,
    })
    assert.equal(popular.status, 200)
    assert.equal(popular.json[0].name, 'Masala Dosa')
    assert.equal(popular.json[0].times_ordered, 2)

    // Orders list shows total 90 and status pending
    const orders = await apiRequest(ctx.baseUrl, '/api/orders', { cookie: studentA.cookie })
    assert.equal(orders.status, 200)
    assert.equal(orders.json.length, 1)
    assert.equal(orders.json[0].total, 90)
    assert.equal(orders.json[0].status, 'pending')
    assert.equal(orders.json[0].note, 'No onions please')
    assert.equal(orders.json[0].order_items[0].unit_price, 45)

    // Student B cannot cancel Student A's order
    const otherCancel = await apiRequest(
      ctx.baseUrl,
      `/api/orders/${placed.json.id}/cancel`,
      { method: 'POST', cookie: studentB.cookie },
    )
    assert.equal(otherCancel.status, 400)

    // Student A cancels pending order
    const cancelled = await apiRequest(
      ctx.baseUrl,
      `/api/orders/${placed.json.id}/cancel`,
      { method: 'POST', cookie: studentA.cookie },
    )
    assert.equal(cancelled.status, 200)

    // Cancelling again fails cleanly
    const cancelAgain = await apiRequest(
      ctx.baseUrl,
      `/api/orders/${placed.json.id}/cancel`,
      { method: 'POST', cookie: studentA.cookie },
    )
    assert.equal(cancelAgain.status, 400)

    // Huge days param should clamp instead of throwing Date RangeError 500
    const hugeDays = await apiRequest(ctx.baseUrl, '/api/menu/popular?days=999999999&limit=8', {
      cookie: studentA.cookie,
    })
    assert.equal(hugeDays.status, 200)

    // Duplicate menu_item_id lines summing > 20 must be rejected
    const dupTooMany = await apiRequest(ctx.baseUrl, '/api/orders', {
      method: 'POST',
      cookie: studentA.cookie,
      body: {
        items: [
          { menu_item_id: '11111111-1111-4111-8111-111111111101', quantity: 12 },
          { menu_item_id: '11111111-1111-4111-8111-111111111101', quantity: 10 },
        ],
      },
    })
    assert.equal(dupTooMany.status, 400)
    assert.match(dupTooMany.json.error, /invalid quantity/i)

    // Note > 200 chars is truncated to 200 chars, and non-pending orders cannot be cancelled
    const longNote = 'a'.repeat(250)
    const secondOrder = await apiRequest(ctx.baseUrl, '/api/orders', {
      method: 'POST',
      cookie: studentA.cookie,
      body: {
        items: [{ menu_item_id: '11111111-1111-4111-8111-111111111101', quantity: 1 }],
        note: longNote,
      },
    })
    assert.equal(secondOrder.status, 201)
    ctx.db.prepare("UPDATE orders SET status = 'preparing' WHERE id = ?").run(secondOrder.json.id)

    const cancelPreparing = await apiRequest(
      ctx.baseUrl,
      `/api/orders/${secondOrder.json.id}/cancel`,
      { method: 'POST', cookie: studentA.cookie },
    )
    assert.equal(cancelPreparing.status, 400)

    const ordersAfter = await apiRequest(ctx.baseUrl, '/api/orders', { cookie: studentA.cookie })
    assert.equal(ordersAfter.json[0].note.length, 200)

    // Forged session cookie must return null user
    const forgedMe = await apiRequest(ctx.baseUrl, '/api/auth/me', {
      cookie: 'sc_session=forged.signature',
    })
    assert.equal(forgedMe.status, 200)
    assert.equal(forgedMe.json.user, null)
  } finally {
    await ctx.close()
  }
})

test('guest sign-in creates ephemeral student, reuses active guest session, rejects password login, and prunes stale guests', async (t) => {
  const ctx = await startTestServer()
  try {
    // 0. Signup rejects reserved @guest.local domain
    const reservedSignup = await apiRequest(ctx.baseUrl, '/api/auth/signup', {
      method: 'POST',
      body: { email: 'alice@guest.local', password: 'password123', fullName: 'Alice' },
    })
    assert.equal(reservedSignup.status, 400)

    // Seed a regular student, a non-stale (<24h) guest, and a stale (>24h) guest with an order
    const regular = await apiRequest(ctx.baseUrl, '/api/auth/signup', {
      method: 'POST',
      body: { email: 'regular@college.edu', password: 'password123', fullName: 'Regular Student' },
    })
    assert.equal(regular.status, 201)

    const freshTime = new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString()
    ctx.db
      .prepare(
        'INSERT INTO profiles (id, email, password_hash, full_name, role, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run('fresh-guest-id', 'guest-fresh01@guest.local', '!', 'Guest Student', 'student', freshTime)

    const staleTime = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString()
    ctx.db
      .prepare(
        'INSERT INTO profiles (id, email, password_hash, full_name, role, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run('stale-guest-id', 'guest-stale01@guest.local', '!', 'Guest Student', 'student', staleTime)
    ctx.db
      .prepare(
        'INSERT INTO orders (id, order_number, user_id, status, total, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .run('stale-order-id', 999, 'stale-guest-id', 'pending', 45, '', staleTime, staleTime)
    ctx.db
      .prepare(
        'INSERT INTO order_items (id, order_id, menu_item_id, item_name, unit_price, quantity) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run('stale-item-id', 'stale-order-id', '11111111-1111-4111-8111-111111111101', 'Masala Dosa', 45, 1)

    // 1. Create ephemeral guest session
    const guest = await apiRequest(ctx.baseUrl, '/api/auth/guest', { method: 'POST' })
    assert.equal(guest.status, 201)
    assert.equal(guest.json.user.role, 'student')
    assert.equal(guest.json.user.full_name, 'Guest Student')
    assert.match(guest.json.user.email, /^guest-[a-z0-9-]+@guest\.local$/)
    assert.match(guest.setCookie ?? '', /sc_session=.*;.*HttpOnly.*Max-Age=7200/)

    // Stale guest and its cascaded order/items pruned; fresh guest and regular student preserved
    assert.equal(ctx.db.prepare('SELECT id FROM profiles WHERE id = ?').get('stale-guest-id'), undefined)
    assert.equal(ctx.db.prepare('SELECT id FROM orders WHERE id = ?').get('stale-order-id'), undefined)
    assert.equal(ctx.db.prepare('SELECT id FROM order_items WHERE id = ?').get('stale-item-id'), undefined)
    assert.ok(ctx.db.prepare('SELECT id FROM profiles WHERE id = ?').get('fresh-guest-id'))
    assert.ok(ctx.db.prepare('SELECT id FROM profiles WHERE id = ?').get(regular.json.user.id))

    // /api/auth/me recognizes active guest session
    const guestMe = await apiRequest(ctx.baseUrl, '/api/auth/me', { cookie: guest.cookie })
    assert.equal(guestMe.status, 200)
    assert.equal(guestMe.json.user.id, guest.json.user.id)

    // 2. Reuse existing guest session without creating duplicate profile rows
    const profileCountBeforeReuse = ctx.db.prepare('SELECT COUNT(*) AS n FROM profiles').get().n
    const reused = await apiRequest(ctx.baseUrl, '/api/auth/guest', {
      method: 'POST',
      cookie: guest.cookie,
    })
    assert.equal(reused.status, 200)
    assert.equal(reused.json.user.id, guest.json.user.id)
    assert.match(reused.setCookie ?? '', /sc_session=.*;.*HttpOnly.*Max-Age=7200/)
    assert.equal(ctx.db.prepare('SELECT COUNT(*) AS n FROM profiles').get().n, profileCountBeforeReuse)

    // 3. Password login against guest email is always rejected
    for (const attempt of ['!', 'password123', '']) {
      const loginRes = await apiRequest(ctx.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: guest.json.user.email, password: attempt },
      })
      assert.equal(loginRes.status, 401)
    }

    // 4. Guest can browse menu, place an order, view it in /api/orders, and cancel it
    const menuRes = await apiRequest(ctx.baseUrl, '/api/menu', { cookie: guest.cookie })
    assert.equal(menuRes.status, 200)
    assert.equal(menuRes.json.length, 5)

    const orderRes = await apiRequest(ctx.baseUrl, '/api/orders', {
      method: 'POST',
      cookie: guest.cookie,
      body: { items: [{ menu_item_id: '11111111-1111-4111-8111-111111111101', quantity: 1 }] },
    })
    assert.equal(orderRes.status, 201)

    const ordersRes = await apiRequest(ctx.baseUrl, '/api/orders', { cookie: guest.cookie })
    assert.equal(ordersRes.status, 200)
    assert.equal(ordersRes.json.length, 1)
    assert.equal(ordersRes.json[0].id, orderRes.json.id)

    const cancelRes = await apiRequest(
      ctx.baseUrl,
      `/api/orders/${orderRes.json.id}/cancel`,
      { method: 'POST', cookie: guest.cookie },
    )
    assert.equal(cancelRes.status, 200)

    // 5. Guest session token expires after 2 hours
    const futureMs = Date.now() + 2 * 60 * 60 * 1000 + 1000
    t.mock.method(Date, 'now', () => futureMs)
    const expiredMe = await apiRequest(ctx.baseUrl, '/api/auth/me', { cookie: guest.cookie })
    assert.equal(expiredMe.status, 200)
    assert.equal(expiredMe.json.user, null)
  } finally {
    await ctx.close()
  }
})

test('createDb seeds local demo admin and promoteAdmin promotes an existing student email', async () => {
  const ctx = await startTestServer()
  try {
    const adminLogin = await apiRequest(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@canteen.local', password: 'admin1234' },
    })
    assert.equal(adminLogin.status, 200)
    assert.equal(adminLogin.json.user.role, 'admin')

    const student = await apiRequest(ctx.baseUrl, '/api/auth/signup', {
      method: 'POST',
      body: { email: 'StaffOne@College.edu', password: 'password123', fullName: 'Staff One' },
    })
    assert.equal(student.status, 201)
    assert.equal(student.json.user.role, 'student')

    const promoted = promoteAdmin(ctx.db, '  staffone@college.edu ')
    assert.equal(promoted.role, 'admin')
    assert.equal(promoted.email, 'staffone@college.edu')

    assert.throws(() => promoteAdmin(ctx.db, 'missing@college.edu'), /not found/i)
  } finally {
    await ctx.close()
  }
})

test('admin menu endpoints enforce admin role, validate inputs, and preserve historical order_items on delete', async () => {
  const ctx = await startTestServer()
  try {
    const student = await apiRequest(ctx.baseUrl, '/api/auth/signup', {
      method: 'POST',
      body: { email: 'stu@college.edu', password: 'password123', fullName: 'Student' },
    })
    const admin = await apiRequest(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@canteen.local', password: 'admin1234' },
    })
    assert.equal(admin.status, 200)

    // Unauthenticated -> 401, student -> 403
    const unauthCreate = await apiRequest(ctx.baseUrl, '/api/admin/menu', {
      method: 'POST',
      body: { name: 'Samosa', price: 15, category: 'Snacks' },
    })
    assert.equal(unauthCreate.status, 401)

    const studentCreate = await apiRequest(ctx.baseUrl, '/api/admin/menu', {
      method: 'POST',
      cookie: student.cookie,
      body: { name: 'Samosa', price: 15, category: 'Snacks' },
    })
    assert.equal(studentCreate.status, 403)

    // Validation errors -> 400
    for (const badBody of [
      { name: '', price: 20, category: 'Snacks' },
      { name: 'Samosa', price: -5, category: 'Snacks' },
      { name: 'Samosa', price: 20, category: 'Snacks', image_url: 'javascript:alert(1)' },
    ]) {
      const badRes = await apiRequest(ctx.baseUrl, '/api/admin/menu', {
        method: 'POST',
        cookie: admin.cookie,
        body: badBody,
      })
      assert.equal(badRes.status, 400)
    }

    // Create valid dish
    const created = await apiRequest(ctx.baseUrl, '/api/admin/menu', {
      method: 'POST',
      cookie: admin.cookie,
      body: {
        name: 'Aloo Samosa',
        description: 'Crisp fried pastry',
        price: 18,
        category: 'Snacks',
        is_veg: true,
        is_available: true,
      },
    })
    assert.equal(created.status, 201)
    assert.equal(created.json.name, 'Aloo Samosa')
    assert.equal(created.json.price, 18)
    assert.equal(created.json.is_veg, true)
    assert.equal(created.json.is_available, true)

    // Student places order for the new dish before admin deletes it
    const order = await apiRequest(ctx.baseUrl, '/api/orders', {
      method: 'POST',
      cookie: student.cookie,
      body: { items: [{ menu_item_id: created.json.id, quantity: 2 }] },
    })
    assert.equal(order.status, 201)

    // Update dish price and availability
    const patched = await apiRequest(ctx.baseUrl, `/api/admin/menu/${created.json.id}`, {
      method: 'PATCH',
      cookie: admin.cookie,
      body: { price: 20, is_available: false },
    })
    assert.equal(patched.status, 200)
    assert.equal(patched.json.price, 20)
    assert.equal(patched.json.is_available, false)

    const missingPatch = await apiRequest(ctx.baseUrl, '/api/admin/menu/non-existent-id', {
      method: 'PATCH',
      cookie: admin.cookie,
      body: { is_available: false },
    })
    assert.equal(missingPatch.status, 404)

    // Delete dish and verify historical order_items remain intact
    const deleted = await apiRequest(ctx.baseUrl, `/api/admin/menu/${created.json.id}`, {
      method: 'DELETE',
      cookie: admin.cookie,
    })
    assert.equal(deleted.status, 200)

    const studentOrders = await apiRequest(ctx.baseUrl, '/api/orders', { cookie: student.cookie })
    assert.equal(studentOrders.status, 200)
    assert.equal(studentOrders.json[0].order_items[0].item_name, 'Aloo Samosa')
    assert.equal(studentOrders.json[0].order_items[0].unit_price, 18)
  } finally {
    await ctx.close()
  }
})

async function openSseStream(baseUrl, cookie) {
  const controller = new AbortController()
  const res = await fetch(`${baseUrl}/api/orders/stream`, {
    headers: cookie ? { Cookie: cookie } : {},
    signal: controller.signal,
  })
  if (res.status !== 200) {
    controller.abort()
    return { status: res.status, events: [], close() {} }
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  const events = []

  const pump = (async () => {
    try {
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const blocks = buffer.split('\n\n')
        buffer = blocks.pop() ?? ''
        for (const block of blocks) {
          const lines = block.split('\n').filter((l) => l && !l.startsWith(':'))
          if (lines.length === 0) continue
          let event = 'message'
          let data = ''
          for (const line of lines) {
            if (line.startsWith('event:')) event = line.slice(6).trim()
            if (line.startsWith('data:')) data += line.slice(5).trim()
          }
          if (data) events.push({ event, data: JSON.parse(data) })
        }
      }
    } catch {
      // Expected on AbortController abort
    }
  })()

  // Allow initial headers + ': connected' flush
  await new Promise((r) => setTimeout(r, 40))

  return {
    status: res.status,
    events,
    async waitForCount(count, timeoutMs = 1500) {
      const start = Date.now()
      while (events.length < count && Date.now() - start < timeoutMs) {
        await new Promise((r) => setTimeout(r, 20))
      }
      return events
    },
    async close() {
      controller.abort()
      await pump
    },
  }
}

test('admin orders queue enforces transitions and SSE stream pushes scoped order-updated events', async () => {
  const ctx = await startTestServer()
  let adminStream
  let stuAStream
  let stuBStream
  try {
    const stuA = await apiRequest(ctx.baseUrl, '/api/auth/signup', {
      method: 'POST',
      body: { email: 'sa@college.edu', password: 'password123', fullName: 'Student A' },
    })
    const stuB = await apiRequest(ctx.baseUrl, '/api/auth/signup', {
      method: 'POST',
      body: { email: 'sb@college.edu', password: 'password123', fullName: 'Student B' },
    })
    const admin = await apiRequest(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@canteen.local', password: 'admin1234' },
    })

    // Student blocked from admin orders
    const forbiddenQueue = await apiRequest(ctx.baseUrl, '/api/admin/orders', { cookie: stuA.cookie })
    assert.equal(forbiddenQueue.status, 403)

    // Unauthenticated SSE blocked
    const unauthStream = await openSseStream(ctx.baseUrl, null)
    assert.equal(unauthStream.status, 401)

    adminStream = await openSseStream(ctx.baseUrl, admin.cookie)
    stuAStream = await openSseStream(ctx.baseUrl, stuA.cookie)
    stuBStream = await openSseStream(ctx.baseUrl, stuB.cookie)
    assert.equal(adminStream.status, 200)

    // Place order as Student A -> admin and stuA receive SSE event, stuB does not
    const placed = await apiRequest(ctx.baseUrl, '/api/orders', {
      method: 'POST',
      cookie: stuA.cookie,
      body: { items: [{ menu_item_id: '11111111-1111-4111-8111-111111111101', quantity: 1 }] },
    })
    assert.equal(placed.status, 201)

    await adminStream.waitForCount(1)
    await stuAStream.waitForCount(1)
    assert.equal(adminStream.events[0].event, 'order-updated')
    assert.equal(adminStream.events[0].data.orderId, placed.json.id)
    assert.equal(adminStream.events[0].data.status, 'pending')
    assert.equal(stuAStream.events[0].data.status, 'pending')
    assert.equal(stuBStream.events.length, 0)

    // Queue returns customer metadata and supports ?status= filter
    const queue = await apiRequest(ctx.baseUrl, '/api/admin/orders?status=pending', {
      cookie: admin.cookie,
    })
    assert.equal(queue.status, 200)
    assert.equal(queue.json.length, 1)
    assert.equal(queue.json[0].customer_name, 'Student A')
    assert.equal(queue.json[0].customer_email, 'sa@college.edu')

    // Invalid direct jump pending -> completed rejected with 400
    const badJump = await apiRequest(ctx.baseUrl, `/api/admin/orders/${placed.json.id}/status`, {
      method: 'PATCH',
      cookie: admin.cookie,
      body: { status: 'completed' },
    })
    assert.equal(badJump.status, 400)

    // Valid chain: pending -> preparing -> ready -> completed
    for (const nextStatus of ['preparing', 'ready', 'completed']) {
      const res = await apiRequest(ctx.baseUrl, `/api/admin/orders/${placed.json.id}/status`, {
        method: 'PATCH',
        cookie: admin.cookie,
        body: { status: nextStatus },
      })
      assert.equal(res.status, 200)
      assert.equal(res.json.status, nextStatus)
    }

    await stuAStream.waitForCount(4)
    assert.deepEqual(
      stuAStream.events.map((e) => e.data.status),
      ['pending', 'preparing', 'ready', 'completed'],
    )
    assert.equal(stuBStream.events.length, 0)

    // Terminal state rejects further transitions
    const afterComplete = await apiRequest(
      ctx.baseUrl,
      `/api/admin/orders/${placed.json.id}/status`,
      {
        method: 'PATCH',
        cookie: admin.cookie,
        body: { status: 'cancelled' },
      },
    )
    assert.equal(afterComplete.status, 400)
  } finally {
    await adminStream?.close()
    await stuAStream?.close()
    await stuBStream?.close()
    await ctx.close()
  }
})
