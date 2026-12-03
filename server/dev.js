import { spawn } from 'node:child_process'
import { createDb } from './db.js'
import { createApiServer } from './index.js'

const apiPort = Number(process.env.PORT ?? 3001)
const db = createDb()
const apiServer = createApiServer(db)

apiServer.listen(apiPort, '127.0.0.1', () => {
  console.log(`SQLite API ready at http://127.0.0.1:${apiPort}`)
})

const viteCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx'
const vite = spawn(viteCmd, ['vite', ...process.argv.slice(2)], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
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
