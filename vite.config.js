import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { identify } from './server/identifyCore.js'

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
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), localApi(env)],
    server: { port: 5173, host: true },
  }
})
