import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { hashPassword } from './password.js'

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DEFAULT_DB_PATH = path.join(ROOT_DIR, 'data', 'canteen.db')
const SCHEMA_PATH = path.join(ROOT_DIR, 'sqlite', 'schema.sql')
const SEED_PATH = path.join(ROOT_DIR, 'sqlite', 'seed.sql')
const DEMO_ADMIN_ID = '00000000-0000-4000-8000-000000000001'
const DEMO_ADMIN_EMAIL = 'admin@canteen.local'

/**
 * Opens the SQLite database, ensures schema tables exist, and seeds sample
 * menu items and a local demo admin on first initialization.
 */
export function createDb(dbPath = DEFAULT_DB_PATH) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true })

  const db = new DatabaseSync(dbPath)
  db.exec('PRAGMA foreign_keys = ON;')
  db.exec('PRAGMA journal_mode = WAL;')
  db.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'))

  const { count } = db.prepare('SELECT COUNT(*) AS count FROM menu_items').get()
  if (count === 0) {
    db.exec(fs.readFileSync(SEED_PATH, 'utf8'))
  }

  if (process.env.NODE_ENV !== 'production' && process.env.SEED_DEMO_ADMIN !== 'false') {
    const { count: adminCount } = db
      .prepare("SELECT COUNT(*) AS count FROM profiles WHERE role = 'admin'")
      .get()
    if (adminCount === 0) {
      db.prepare(
        'INSERT OR IGNORE INTO profiles (id, email, password_hash, full_name, role, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      ).run(
        DEMO_ADMIN_ID,
        DEMO_ADMIN_EMAIL,
        hashPassword('admin1234'),
        'Canteen Staff',
        'admin',
        new Date().toISOString(),
      )
    }
  }

  return db
}
