import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DEFAULT_DB_PATH = path.join(ROOT_DIR, 'data', 'canteen.db')
const SCHEMA_PATH = path.join(ROOT_DIR, 'sqlite', 'schema.sql')
const SEED_PATH = path.join(ROOT_DIR, 'sqlite', 'seed.sql')

/**
 * Opens the SQLite database, ensures schema tables exist, and seeds sample
 * menu items on first initialization.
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

  return db
}
