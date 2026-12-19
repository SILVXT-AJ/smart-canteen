import crypto from 'node:crypto'

const ALLOWED_ADMIN_TRANSITIONS = {
  pending: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['completed'],
  completed: [],
  cancelled: [],
}

const VALID_STATUSES = new Set(Object.keys(ALLOWED_ADMIN_TRANSITIONS))

export function mapMenuItem(row) {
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

export function mapOrdersWithItems(db, orders) {
  const selectItems = db.prepare(
    'SELECT id, item_name, unit_price, quantity FROM order_items WHERE order_id = ?',
  )
  return orders.map((order) => ({
    id: order.id,
    order_number: Number(order.order_number),
    status: order.status,
    total: Number(order.total),
    note: order.note || null,
    created_at: order.created_at,
    ...(order.updated_at !== undefined ? { updated_at: order.updated_at } : {}),
    ...(order.customer_name !== undefined ? { customer_name: order.customer_name } : {}),
    ...(order.customer_email !== undefined ? { customer_email: order.customer_email } : {}),
    order_items: selectItems.all(order.id).map((line) => ({
      id: line.id,
      item_name: line.item_name,
      unit_price: Number(line.unit_price),
      quantity: Number(line.quantity),
    })),
  }))
}

/**
 * In-memory Server-Sent Events broker scoped to admins and owning students.
 */
export function createOrderStreamBroker() {
  const clients = new Set()

  function subscribe(req, res, authUser) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    })
    res.flushHeaders?.()
    res.write(': connected\n\n')

    const client = { res, userId: authUser.id, role: authUser.role }
    clients.add(client)

    const keepalive = setInterval(() => {
      if (!res.writableEnded) res.write(': keepalive\n\n')
    }, 25_000)
    keepalive.unref?.()

    const cleanup = () => {
      clearInterval(keepalive)
      clients.delete(client)
    }

    req.on('close', cleanup)
    res.on('close', cleanup)
  }

  function publish({ orderId, userId, status }) {
    const payload = `event: order-updated\ndata: ${JSON.stringify({ orderId, status })}\n\n`
    for (const client of clients) {
      if (client.res.writableEnded) continue
      if (client.role === 'admin' || client.userId === userId) {
        client.res.write(payload)
      }
    }
  }

  function closeAll() {
    for (const client of clients) {
      if (!client.res.writableEnded) client.res.end()
    }
    clients.clear()
  }

  return { subscribe, publish, closeAll }
}

function validateImageUrl(raw) {
  if (raw === null || raw === undefined) return { value: null }
  const trimmed = String(raw).trim()
  if (!trimmed) return { value: null }
  if (
    trimmed.startsWith('/images/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  ) {
    return { value: trimmed }
  }
  return { error: 'Image URL must start with /images/, http://, or https://' }
}

function validateMenuPayload(body, { partial }) {
  const out = {}

  if (!partial || 'name' in body) {
    const name = String(body.name ?? '').trim()
    if (!name || name.length > 80) {
      return { error: 'Enter a dish name (1–80 characters).' }
    }
    out.name = name
  }

  if (!partial || 'description' in body) {
    const description = String(body.description ?? '').trim()
    if (description.length > 300) {
      return { error: 'Description must be 300 characters or fewer.' }
    }
    out.description = description
  }

  if (!partial || 'price' in body) {
    const price = Number(body.price)
    if (!Number.isFinite(price) || price < 0) {
      return { error: 'Price must be 0 or greater.' }
    }
    out.price = Math.round(price * 100) / 100
  }

  if (!partial || 'category' in body) {
    const rawCat = body.category === undefined && !partial ? 'General' : body.category
    const category = String(rawCat ?? '').trim()
    if (!category || category.length > 40) {
      return { error: 'Enter a category (1–40 characters).' }
    }
    out.category = category
  }

  if (!partial || 'image_url' in body) {
    const imgResult = validateImageUrl(body.image_url)
    if (imgResult.error) return { error: imgResult.error }
    out.image_url = imgResult.value
  }

  if (!partial || 'is_veg' in body) {
    out.is_veg = !partial && body.is_veg === undefined ? 1 : body.is_veg ? 1 : 0
  }

  if (!partial || 'is_available' in body) {
    out.is_available = !partial && body.is_available === undefined ? 1 : body.is_available ? 1 : 0
  }

  return { data: out }
}

/**
 * Handles all `/api/admin/*` endpoints; returns `true` when matched.
 */
export async function handleAdminRoute({
  method,
  pathname,
  url,
  req,
  res,
  db,
  authUser,
  readJsonBody,
  sendJson,
  publishOrderUpdate,
}) {
  if (!pathname.startsWith('/api/admin/')) return false

  if (authUser.role !== 'admin') {
    sendJson(res, 403, { error: 'Admin access required' })
    return true
  }

  if (method === 'POST' && pathname === '/api/admin/menu') {
    const body = await readJsonBody(req)
    const { data, error } = validateMenuPayload(body, { partial: false })
    if (error) {
      sendJson(res, 400, { error })
      return true
    }

    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    db.prepare(
      'INSERT INTO menu_items (id, name, description, price, category, image_url, is_veg, is_available, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ).run(
      id,
      data.name,
      data.description,
      data.price,
      data.category,
      data.image_url,
      data.is_veg,
      data.is_available,
      now,
    )

    const created = db
      .prepare('SELECT id, name, description, price, category, image_url, is_veg, is_available FROM menu_items WHERE id = ?')
      .get(id)
    sendJson(res, 201, mapMenuItem(created))
    return true
  }

  const menuItemMatch = pathname.match(/^\/api\/admin\/menu\/([^/]+)$/)
  if (menuItemMatch && method === 'PATCH') {
    const id = decodeURIComponent(menuItemMatch[1])
    const existing = db
      .prepare('SELECT id, name, description, price, category, image_url, is_veg, is_available FROM menu_items WHERE id = ?')
      .get(id)
    if (!existing) {
      sendJson(res, 404, { error: 'Menu item not found' })
      return true
    }

    const body = await readJsonBody(req)
    const { data, error } = validateMenuPayload(body, { partial: true })
    if (error) {
      sendJson(res, 400, { error })
      return true
    }

    const next = {
      name: data.name ?? existing.name,
      description: data.description ?? existing.description,
      price: data.price ?? Number(existing.price),
      category: data.category ?? existing.category,
      image_url: 'image_url' in data ? data.image_url : existing.image_url,
      is_veg: data.is_veg ?? existing.is_veg,
      is_available: data.is_available ?? existing.is_available,
    }

    db.prepare(
      'UPDATE menu_items SET name = ?, description = ?, price = ?, category = ?, image_url = ?, is_veg = ?, is_available = ? WHERE id = ?',
    ).run(
      next.name,
      next.description,
      next.price,
      next.category,
      next.image_url,
      next.is_veg,
      next.is_available,
      id,
    )

    const updated = db
      .prepare('SELECT id, name, description, price, category, image_url, is_veg, is_available FROM menu_items WHERE id = ?')
      .get(id)
    sendJson(res, 200, mapMenuItem(updated))
    return true
  }

  if (menuItemMatch && method === 'DELETE') {
    const id = decodeURIComponent(menuItemMatch[1])
    const result = db.prepare('DELETE FROM menu_items WHERE id = ?').run(id)
    if (result.changes === 0) {
      sendJson(res, 404, { error: 'Menu item not found' })
      return true
    }
    sendJson(res, 200, { ok: true })
    return true
  }

  if (method === 'GET' && pathname === '/api/admin/orders') {
    const statusFilter = url.searchParams.get('status')?.trim().toLowerCase() ?? ''
    if (statusFilter && !VALID_STATUSES.has(statusFilter)) {
      sendJson(res, 400, { error: 'Invalid order status' })
      return true
    }

    const baseQuery = `
      SELECT o.id, o.order_number, o.status, o.total, o.note, o.created_at, o.updated_at,
             COALESCE(NULLIF(TRIM(p.full_name), ''), p.email, 'Student') AS customer_name,
             COALESCE(p.email, '') AS customer_email
      FROM orders o
      LEFT JOIN profiles p ON p.id = o.user_id
    `
    const orders = statusFilter
      ? db
          .prepare(`${baseQuery} WHERE o.status = ? ORDER BY o.created_at DESC, o.order_number DESC`)
          .all(statusFilter)
      : db.prepare(`${baseQuery} ORDER BY o.created_at DESC, o.order_number DESC`).all()

    sendJson(res, 200, mapOrdersWithItems(db, orders))
    return true
  }

  const orderStatusMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/status$/)
  if (orderStatusMatch && method === 'PATCH') {
    const orderId = decodeURIComponent(orderStatusMatch[1])
    const body = await readJsonBody(req)
    const nextStatus = String(body.status ?? '').trim().toLowerCase()
    if (!VALID_STATUSES.has(nextStatus)) {
      sendJson(res, 400, { error: 'Invalid status transition' })
      return true
    }

    db.exec('BEGIN IMMEDIATE')
    try {
      const current = db
        .prepare('SELECT id, user_id, status FROM orders WHERE id = ?')
        .get(orderId)
      if (!current) {
        db.exec('ROLLBACK')
        sendJson(res, 404, { error: 'Order not found' })
        return true
      }

      const allowedNext = ALLOWED_ADMIN_TRANSITIONS[current.status] ?? []
      if (!allowedNext.includes(nextStatus)) {
        db.exec('ROLLBACK')
        sendJson(res, 400, { error: 'Invalid status transition' })
        return true
      }

      const now = new Date().toISOString()
      db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(
        nextStatus,
        now,
        orderId,
      )
      db.exec('COMMIT')

      publishOrderUpdate({ orderId, userId: current.user_id, status: nextStatus })
      sendJson(res, 200, { id: orderId, status: nextStatus, updated_at: now })
      return true
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
  }

  sendJson(res, 404, { error: 'Not found' })
  return true
}
