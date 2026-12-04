import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { createDb } from './db.js'
import { createApiServer } from './index.js'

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
