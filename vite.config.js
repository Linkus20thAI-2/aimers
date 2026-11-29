import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { identify } from './server/identifyCore.js'

// .env는 이 파일이 있는 폴더(프로젝트 루트)에서 읽어요. 다른 폴더에서 실행해도 키를 찾도록.
const ROOT = fileURLToPath(new URL('.', import.meta.url))

// Serves /api/identify during `npm run dev`. Env stays in this Node process (no VITE_ prefix).
function localApi(env) {
  const LIMIT = 3_000_000
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use('/api/identify', (req, res) => {
        let raw = ''
        let size = 0
        req.on('data', (c) => {
          size += c.length
          if (size <= LIMIT) raw += c
        })
        req.on('end', async () => {
          let body = null
          try {
            body = raw ? JSON.parse(raw) : null
          } catch {
            /* handled as bad_image */
          }
          const out =
            size > LIMIT
              ? { status: 413, body: { error: 'image_too_large' } }
              : await identify({ method: req.method, body, headers: req.headers, ip: req.socket.remoteAddress, env })
          res.statusCode = out.status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(out.body))
        })
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ROOT, '')
  return {
    plugins: [react(), localApi(env)],
    server: { port: 5173, host: true },
  }
})
