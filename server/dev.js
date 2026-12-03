import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createDb } from './db.js'
import { createApiServer } from './index.js'

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const apiPort = Number(process.env.PORT ?? 3001)
const db = createDb()
const apiServer = createApiServer(db)

apiServer.listen(apiPort, '127.0.0.1', () => {
  console.log(`SQLite API ready at http://127.0.0.1:${apiPort}`)
})

const viteBin = path.join(ROOT_DIR, 'node_modules', 'vite', 'bin', 'vite.js')
const vite = spawn(process.execPath, [viteBin, ...process.argv.slice(2)], {
  stdio: 'inherit',
})

function shutdown(code = 0) {
  apiServer.close(() => {
    db.close()
    process.exit(code)
  })
}

vite.on('exit', (code) => shutdown(code ?? 0))
process.on('SIGINT', () => {
  vite.kill('SIGINT')
  shutdown(0)
})
process.on('SIGTERM', () => {
  vite.kill('SIGTERM')
  shutdown(0)
})
