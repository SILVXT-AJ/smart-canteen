import crypto from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createDb } from './db.js'

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const COOKIE_NAME = 'sc_session'
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000
const GUEST_SESSION_TTL_MS = 2 * 60 * 60 * 1000
const GUEST_RETENTION_MS = 24 * 60 * 60 * 1000
const GUEST_EMAIL_DOMAIN = '@guest.local'

function loadSessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET
  const secretPath = path.join(ROOT_DIR, '.tmp', 'session-secret')
  try {
    if (fs.existsSync(secretPath)) {
      return fs.readFileSync(secretPath, 'utf8').trim()
    }
    const generated = crypto.randomBytes(32).toString('hex')
    fs.mkdirSync(path.dirname(secretPath), { recursive: true })
    fs.writeFileSync(secretPath, generated, 'utf8')
    return generated
  } catch {
    return crypto.randomBytes(32).toString('hex')
  }
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash ?? '').split(':')
  if (!salt || !keyHex) return false
  const derived = crypto.scryptSync(password, salt, 64)
  const expected = Buffer.from(keyHex, 'hex')
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected)
}

function signSession(userId, secret, ttlMs = SESSION_TTL_MS) {
  const exp = Date.now() + ttlMs
  const payload = Buffer.from(JSON.stringify({ sub: userId, exp })).toString('base64url')
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${sig}`
}

function verifySession(token, secret) {
  if (!token || !token.includes('.')) return null
  const [payload, sig] = token.split('.')
  if (!payload || !sig) return null

  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest()
  const actualSig = Buffer.from(sig, 'base64url')
  if (expectedSig.length !== actualSig.length || !crypto.timingSafeEqual(expectedSig, actualSig)) {
    return null
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (!parsed?.sub || !parsed?.exp || parsed.exp < Date.now()) return null
    return parsed.sub
  } catch {
    return null
  }
}

function parseCookie(cookieHeader, name) {
  if (!cookieHeader) return null
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=')
    if (k === name) return decodeURIComponent(rest.join('='))
  }
  return null
}

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  })
  res.end(JSON.stringify(data))
}

async function readJsonBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 1_000_000) throw new Error('Payload too large')
    chunks.push(chunk)
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim()
  return raw ? JSON.parse(raw) : {}
}

function mapMenuItem(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    category: row.category,
    image_url: row.image_url,
    is_veg: Boolean(row.is_veg),
    is_available: Boolean(row.is_available),
    ...(row.times_ordered !== undefined ? { times_ordered: Number(row.times_ordered) } : {}),
  }
}

function buildCookieHeader(value, maxAgeSeconds) {
  return `${COOKIE_NAME}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}`
}

function sendUserSession(res, status, user, secret, ttlMs = SESSION_TTL_MS) {
  const token = signSession(user.id, secret, ttlMs)
  return sendJson(
    res,
    status,
    { user },
    { 'Set-Cookie': buildCookieHeader(token, Math.floor(ttlMs / 1000)) },
  )
}

/**
 * Creates the Smart Canteen REST API server backed by SQLite.
 */
export function createApiServer(db, options = {}) {
  const secret = options.sessionSecret ?? loadSessionSecret()

  function getAuthUser(req) {
    const token = parseCookie(req.headers.cookie, COOKIE_NAME)
    const userId = verifySession(token, secret)
    if (!userId) return null
    return (
      db
        .prepare('SELECT id, email, full_name, role FROM profiles WHERE id = ?')
        .get(userId) ?? null
    )
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost')
    const pathname = url.pathname
    const method = req.method ?? 'GET'

    try {
      if (method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, { ok: true })
      }

      if (method === 'GET' && pathname === '/api/auth/me') {
        return sendJson(res, 200, { user: getAuthUser(req) })
      }

      if (method === 'POST' && pathname === '/api/auth/logout') {
        return sendJson(
          res,
          200,
          { ok: true },
          { 'Set-Cookie': buildCookieHeader('', 0) },
        )
      }

      if (method === 'POST' && pathname === '/api/auth/signup') {
        const body = await readJsonBody(req)
        const email = String(body.email ?? '').trim().toLowerCase()
        const password = String(body.password ?? '')
        const fullName = String(body.fullName ?? '').trim()

        if (!fullName) return sendJson(res, 400, { error: 'Enter your full name.' })
        if (!email || !email.includes('@') || email.endsWith(GUEST_EMAIL_DOMAIN)) {
          return sendJson(res, 400, { error: 'Enter a valid email address.' })
        }
        if (password.length < 6) {
          return sendJson(res, 400, { error: 'Password must be at least 6 characters.' })
        }

        const existing = db.prepare('SELECT id FROM profiles WHERE email = ?').get(email)
        if (existing) {
          return sendJson(res, 409, { error: 'An account with this email already exists.' })
        }

        const id = crypto.randomUUID()
        const now = new Date().toISOString()
        // Role is always locked to student on signup; admin promotion is DB-only.
        db.prepare(
          'INSERT INTO profiles (id, email, password_hash, full_name, role, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        ).run(id, email, hashPassword(password), fullName, 'student', now)

        const user = { id, email, full_name: fullName, role: 'student' }
        return sendUserSession(res, 201, user, secret)
      }

      if (method === 'POST' && pathname === '/api/auth/login') {
        const body = await readJsonBody(req)
        const email = String(body.email ?? '').trim().toLowerCase()
        const password = String(body.password ?? '')

        const row = db
          .prepare('SELECT id, email, password_hash, full_name, role FROM profiles WHERE email = ?')
          .get(email)

        if (!row || !verifyPassword(password, row.password_hash)) {
          return sendJson(res, 401, { error: 'Invalid login credentials' })
        }

        const user = {
          id: row.id,
          email: row.email,
          full_name: row.full_name,
          role: row.role,
        }
        return sendUserSession(res, 200, user, secret)
      }

      if (method === 'POST' && pathname === '/api/auth/guest') {
        const existingGuest = getAuthUser(req)
        if (
          existingGuest?.email?.startsWith('guest-') &&
          existingGuest.email.endsWith(GUEST_EMAIL_DOMAIN)
        ) {
          return sendUserSession(res, 200, existingGuest, secret, GUEST_SESSION_TTL_MS)
        }

        const cutoffIso = new Date(Date.now() - GUEST_RETENTION_MS).toISOString()
        db.prepare(
          "DELETE FROM profiles WHERE email LIKE ? AND password_hash = '!' AND created_at < ?",
        ).run(`guest-%${GUEST_EMAIL_DOMAIN}`, cutoffIso)

        const id = crypto.randomUUID()
        const email = `guest-${id.slice(0, 8)}${GUEST_EMAIL_DOMAIN}`
        const fullName = 'Guest Student'
        const now = new Date().toISOString()

        // '!' cannot match salt:hash in verifyPassword(), blocking password login for guests.
        db.prepare(
          'INSERT INTO profiles (id, email, password_hash, full_name, role, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        ).run(id, email, '!', fullName, 'student', now)

        const user = { id, email, full_name: fullName, role: 'student' }
        return sendUserSession(res, 201, user, secret, GUEST_SESSION_TTL_MS)
      }

      const authUser = getAuthUser(req)
      if (!authUser) {
        return sendJson(res, 401, { error: 'Not signed in' })
      }

      if (method === 'GET' && pathname === '/api/menu') {
        const rows = db
          .prepare(
            'SELECT id, name, description, price, category, image_url, is_veg, is_available FROM menu_items ORDER BY category ASC, name ASC',
          )
          .all()
        return sendJson(res, 200, rows.map(mapMenuItem))
      }

      if (method === 'GET' && pathname === '/api/menu/popular') {
        const days = Math.min(
          Math.max(Number.parseInt(url.searchParams.get('days') ?? '7', 10) || 7, 1),
          365,
        )
        const limit = Math.min(
          Math.max(Number.parseInt(url.searchParams.get('limit') ?? '8', 10) || 8, 1),
          24,
        )
        const sinceIso = new Date(Date.now() - days * 86_400_000).toISOString()

        const rows = db
          .prepare(
            `SELECT m.id, m.name, m.description, m.price, m.category, m.image_url, m.is_veg, m.is_available,
                    SUM(oi.quantity) AS times_ordered
             FROM order_items oi
             JOIN orders o ON o.id = oi.order_id
             JOIN menu_items m ON m.id = oi.menu_item_id
             WHERE o.status <> 'cancelled'
               AND o.created_at >= ?
               AND m.is_available = 1
             GROUP BY m.id
             ORDER BY times_ordered DESC, m.name ASC
             LIMIT ?`,
          )
          .all(sinceIso, limit)

        return sendJson(res, 200, rows.map(mapMenuItem))
      }

      if (method === 'POST' && pathname === '/api/orders') {
        const body = await readJsonBody(req)
        const rawItems = body.items
        if (!Array.isArray(rawItems) || rawItems.length === 0) {
          return sendJson(res, 400, { error: 'Cart is empty' })
        }

        const cleanNote = String(body.note ?? '').trim().slice(0, 200)
        const grouped = new Map()

        for (const entry of rawItems) {
          const itemId = typeof entry?.menu_item_id === 'string' ? entry.menu_item_id : ''
          const qty = entry?.quantity
          if (!Number.isInteger(qty) || qty < 1 || qty > 20) {
            return sendJson(res, 400, { error: 'Invalid quantity' })
          }
          const nextTotalQty = (grouped.get(itemId) ?? 0) + qty
          if (nextTotalQty > 20) {
            return sendJson(res, 400, { error: 'Invalid quantity' })
          }
          grouped.set(itemId, nextTotalQty)
        }

        const getMenuItem = db.prepare(
          'SELECT id, name, price, is_available FROM menu_items WHERE id = ?',
        )

        db.exec('BEGIN IMMEDIATE')
        try {
          let total = 0
          const lines = []

          for (const [itemId, qty] of grouped.entries()) {
            const item = getMenuItem.get(itemId)
            if (!item || item.is_available !== 1) {
              throw Object.assign(new Error('An item is no longer available'), { status: 400 })
            }
            const unitPrice = Number(item.price)
            total += unitPrice * qty
            lines.push({
              menu_item_id: item.id,
              item_name: item.name,
              unit_price: unitPrice,
              quantity: qty,
            })
          }

          total = Math.round(total * 100) / 100

          const orderId = crypto.randomUUID()
          const now = new Date().toISOString()
          const { next_num: orderNumber } = db
            .prepare('SELECT COALESCE(MAX(order_number), 0) + 1 AS next_num FROM orders')
            .get()

          db.prepare(
            'INSERT INTO orders (id, order_number, user_id, status, total, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          ).run(orderId, orderNumber, authUser.id, 'pending', total, cleanNote, now, now)

          const insertLine = db.prepare(
            'INSERT INTO order_items (id, order_id, menu_item_id, item_name, unit_price, quantity) VALUES (?, ?, ?, ?, ?, ?)',
          )
          for (const line of lines) {
            insertLine.run(
              crypto.randomUUID(),
              orderId,
              line.menu_item_id,
              line.item_name,
              line.unit_price,
              line.quantity,
            )
          }

          db.exec('COMMIT')
          return sendJson(res, 201, { id: orderId })
        } catch (err) {
          db.exec('ROLLBACK')
          if (err?.status === 400) {
            return sendJson(res, 400, { error: err.message })
          }
          throw err
        }
      }

      if (method === 'GET' && pathname === '/api/orders') {
        const orders = db
          .prepare(
            'SELECT id, order_number, status, total, note, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC, order_number DESC',
          )
          .all(authUser.id)

        const selectItems = db.prepare(
          'SELECT id, item_name, unit_price, quantity FROM order_items WHERE order_id = ?',
        )

        const payload = orders.map((order) => ({
          id: order.id,
          order_number: Number(order.order_number),
          status: order.status,
          total: Number(order.total),
          note: order.note || null,
          created_at: order.created_at,
          order_items: selectItems.all(order.id).map((line) => ({
            id: line.id,
            item_name: line.item_name,
            unit_price: Number(line.unit_price),
            quantity: Number(line.quantity),
          })),
        }))

        return sendJson(res, 200, payload)
      }

      const cancelMatch = pathname.match(/^\/api\/orders\/([^/]+)\/cancel$/)
      if (method === 'POST' && cancelMatch) {
        const orderId = decodeURIComponent(cancelMatch[1])
        const now = new Date().toISOString()
        const result = db
          .prepare(
            "UPDATE orders SET status = 'cancelled', updated_at = ? WHERE id = ? AND user_id = ? AND status = 'pending'",
          )
          .run(now, orderId, authUser.id)

        if (result.changes === 0) {
          return sendJson(res, 400, { error: 'Order cannot be cancelled' })
        }
        return sendJson(res, 200, { ok: true })
      }

      return sendJson(res, 404, { error: 'Not found' })
    } catch (err) {
      if (err instanceof SyntaxError) {
        return sendJson(res, 400, { error: 'Invalid JSON request body' })
      }
      return sendJson(res, 500, { error: 'Internal server error' })
    }
  })
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3001)
  const db = createDb()
  const server = createApiServer(db)
  server.listen(port, '127.0.0.1', () => {
    console.log(`Smart Canteen SQLite API listening on http://127.0.0.1:${port}`)
  })
}
