// Server-only. Never import this file from src/ (browser code).
import { createHash } from 'node:crypto'

const CATEGORIES = ['lip', 'blush', 'eye', 'foundation', 'cushion', 'concealer', 'eyeliner', 'mascara', 'skincare']
const MAX_IMAGE_CHARS = 2_000_000 // ~1.5MB of base64
const RATE_LIMIT = 8 // requests per IP per minute (best effort, per instance)
const cache = new Map()
const hits = new Map()

const PROMPT = `You identify makeup and skincare products from a photo.
Reply with JSON only:
{"found":boolean,"name":string,"brand":string,"category":one of ${JSON.stringify(CATEGORIES)},"shades":[{"name":string,"color":"#rrggbb"}]}
Rules:
- The photo may show only part of a product: the bottom sticker, a cap, a side label, small printed or curved text, often Korean, held in a hand and close up. Treat readable product text as enough to identify the product, even if the whole package is not visible.
- Read every printed word carefully, including small and curved text. Use the brand and product name exactly as printed (keep Korean, e.g. "롬앤", "글래스팅 컬러 글로스"). Ignore manufacturer/distributor lines (e.g. "화장품책임판매업자 ...") and expiry dates or batch codes.
- If a shade number/name is printed (e.g. "12 크림 쉘"), the first shade must be that one with that exact name.
- Shade color: use the product color if it is visible. If only the package or label is visible, estimate the shade's typical color from its name and your product knowledge, not from the packaging color.
- Give 1-3 shades. Reply {"found":false} only when you cannot read a product name or brand and no cosmetic product is visible.
Use category "skincare" for toner, serum, essence, ampoule, lotion, cream, sunscreen, cleanser and similar care products, and reply "shades":[] for them.`

function fail(status, error) {
  return { status, body: { error } }
}

function rateLimited(ip) {
  const now = Date.now()
  const list = (hits.get(ip) || []).filter((t) => now - t < 60_000)
  list.push(now)
  hits.set(ip, list)
  if (hits.size > 500) hits.delete(hits.keys().next().value)
  return list.length > RATE_LIMIT
}

function clean(raw) {
  if (!raw || raw.found !== true || typeof raw.name !== 'string' || !raw.name.trim()) return { found: false }
  const category = CATEGORIES.includes(raw.category) ? raw.category : 'lip'
  const shades = (Array.isArray(raw.shades) ? raw.shades : [])
    .filter((s) => s && /^#[0-9a-f]{6}$/i.test(s.color))
    .slice(0, 3)
    .map((s) => ({ name: String(s.name || 'Shade').slice(0, 40), color: s.color }))
  return {
    found: true,
    name: raw.name.trim().slice(0, 80),
    brand: String(raw.brand || '').trim().slice(0, 40),
    category,
    shades: category === 'skincare' ? [] : shades.length ? shades : [{ name: 'Default', color: '#d0607a' }],
  }
}

/**
 * @param {{ method: string, body: any, headers: Record<string,string|undefined>, ip: string, env: Record<string,string|undefined> }} req
 * @returns {Promise<{ status: number, body: object }>}
 */
export async function identify({ method, body, headers, ip, env }) {
  if (method !== 'POST') return fail(405, 'method_not_allowed')
  if (env.AI_DISABLED === '1') return fail(503, 'ai_disabled')
  if (env.DEMO_ACCESS_CODE && String(headers['x-demo-code'] || '').trim() !== env.DEMO_ACCESS_CODE.trim()) return fail(401, 'unauthorized')
  if (!env.OPENAI_API_KEY) return fail(503, 'not_configured')

  const image = body && body.image
  if (typeof image !== 'string' || !/^data:image\/(jpeg|png|webp);base64,/.test(image)) return fail(400, 'bad_image')
  if (image.length > MAX_IMAGE_CHARS) return fail(413, 'image_too_large')

  const key = createHash('sha256').update(image).digest('hex')
  if (cache.has(key)) return { status: 200, body: cache.get(key) }
  if (rateLimited(ip || 'unknown')) return fail(429, 'too_many_requests')

  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.OPENAI_API_KEY}` },
      body: JSON.stringify({
        model: env.OPENAI_MODEL || 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        max_completion_tokens: 400,
        messages: [
          { role: 'system', content: PROMPT },
          { role: 'user', content: [{ type: 'image_url', image_url: { url: image, detail: 'high' } }] },
        ],
      }),
      signal: AbortSignal.timeout(25_000),
    })
    if (!r.ok) {
      console.error('[identify] upstream status', r.status)
      return fail(502, 'upstream_error')
    }
    const data = await r.json()
    const result = clean(JSON.parse(data.choices?.[0]?.message?.content || '{}'))
    cache.set(key, result)
    if (cache.size > 100) cache.delete(cache.keys().next().value)
    return { status: 200, body: result }
  } catch (e) {
    console.error('[identify] failed', e.name)
    return fail(502, 'upstream_error')
  }
}
