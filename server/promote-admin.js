import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createDb } from './db.js'

/**
 * Promotes an existing user profile (matched case-insensitively by email) to `admin`.
 */
export function promoteAdmin(db, rawEmail) {
  const email = String(rawEmail ?? '').trim().toLowerCase()
  if (!email || !email.includes('@')) {
    throw new Error('Provide a valid email address.')
  }

  const row = db
    .prepare('SELECT id, email, full_name, role FROM profiles WHERE email = ?')
    .get(email)
  if (!row) {
    throw new Error(`User not found: ${email}`)
  }

  if (row.role !== 'admin') {
    db.prepare("UPDATE profiles SET role = 'admin' WHERE id = ?").run(row.id)
  }

  return { ...row, role: 'admin' }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  let dbPath
  let email = ''

  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--db' && args[i + 1]) {
      dbPath = args[i + 1]
      i += 1
    } else if (!email && !args[i].startsWith('--')) {
      email = args[i]
    }
  }

  const db = createDb(dbPath)
  try {
    const promoted = promoteAdmin(db, email)
    console.log(`Promoted ${promoted.email} (${promoted.id}) to role='admin'.`)
  } catch (err) {
    console.error(err.message)
    process.exitCode = 1
  } finally {
    db.close()
  }
}
