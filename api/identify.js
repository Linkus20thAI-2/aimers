// Vercel Function: POST /api/identify
import { identify } from '../server/identifyCore.js'

// OpenAI 응답을 최대 25초 기다리므로, 함수 시간 제한은 그보다 조금 길게 30초.
export const config = { maxDuration: 30 }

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
