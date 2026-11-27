// Vercel Function: POST /api/identify
import { identify } from '../server/identifyCore.js'

export default async function handler(req, res) {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()
  const { status, body } = await identify({
    method: req.method,
    body: req.body,
    headers: req.headers,
    ip,
    env: process.env,
  })
  res.status(status).json(body)
}
