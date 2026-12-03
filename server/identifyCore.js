// Server-only. Never import this file from src/ (browser code).
import { createHash } from 'node:crypto'

const CATEGORIES = ['lip', 'blush', 'eye', 'foundation', 'cushion', 'concealer', 'eyeliner', 'mascara', 'skincare']
const MAX_IMAGE_CHARS = 2_000_000 // ~1.5MB of base64
const RATE_LIMIT = 8 // requests per IP per minute (best effort, per instance)
const FINISHES = ['matte', 'satin', 'gloss', 'tint', 'sheer']
const cache = new Map()
const hits = new Map()

const PROMPT = `You identify makeup and skincare products from a photo.
Reply with JSON only:
{"found":boolean,"name":string,"brand":string,"category":one of ${JSON.stringify(CATEGORIES)},"finish":one of ${JSON.stringify(FINISHES)} or null,"ingredients":[string],"shades":[{"name":string,"color":"#rrggbb" or null}]}
Rules:
- ingredients: copy the ingredient list (전성분 / Ingredients) only if it is printed and readable in this photo, in printed order and language. Never guess or fill in ingredients from memory; otherwise reply [].
- finish (lip products only, else null): how it looks on the lips. Decide from words printed on the product first ("글로스/gloss/글래스/glass/shine" → gloss, "틴트/tint/워터/water/stain" → tint, "매트/matte/벨벳/velvet/블러/blur/파우더" → matte, "새틴/satin/크림/cream/립스틱" with no other hint → satin, "밤/balm/플럼퍼/sheer/글로우 립밤" → sheer), then from what you know about that exact product line.
- Shade color must be the color it looks like when applied, not the bullet/package color. Nude, beige and MLBB shades are light and muted (e.g. #c99a86, #d8a691), never a saturated red or pink.
- The photo may show only part of a product: the bottom sticker, a cap, a side label, small printed or curved text, often Korean, held in a hand and close up. Treat readable product text as enough to identify the product, even if the whole package is not visible.
- Read every printed word carefully, including small and curved text. Use the brand and product name exactly as printed (keep Korean, e.g. "롬앤", "글래스팅 컬러 글로스"). Ignore manufacturer/distributor lines (e.g. "화장품책임판매업자 ...") and expiry dates or batch codes.
- If a shade number/name is printed (e.g. "12 크림 쉘"), the first shade must be that one with that exact name.
- Shade color: only when the product itself (bullet, liquid, pan, or a swatch) is visible in the photo, read its color from the photo. If only the package or label is visible, set color to null. Never guess a color from the shade name or from memory.
- Give 1-3 shades. Reply {"found":false} only when you cannot read a product name or brand and no cosmetic product is visible.
Use category "skincare" for toner, serum, essence, ampoule, lotion, cream, sunscreen, cleanser and similar care products, and reply "shades":[] for them.`

// 글자 검색일 때 추가 규칙: 사진이 없으니 브랜드·제품·호수를 글자에서 읽고, 제품 지식으로 채워요
const TEXT_RULES = `
This time there is no photo: the user typed a product name (Korean or English, maybe with a brand and a shade like "#MONO PINK").
- Identify the real product from the text. Write brand and name exactly the way Olive Young Korea lists them, so a search finds it: brand in its official spelling (e.g. "3CE" not "쓰리씨이", "롬앤", "클리오"), product name in Korean (e.g. "무드 레시피 페이스 블러쉬").
- If a shade is typed, the first shade must be that shade with that name.
- There is no photo, so every shade color must be null. Never guess a color.
- ingredients: [] (never guess).
- Reply {"found":false} only if the text is not a cosmetic product at all.`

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
  // 색은 사진에서 읽은 것만(#rrggbb), 모르면 null — 기본색으로 채우지 않아요
  const shades = (Array.isArray(raw.shades) ? raw.shades : [])
    .filter((s) => s && (typeof s.name === 'string' || /^#[0-9a-f]{6}$/i.test(s.color)))
    .slice(0, 3)
    .map((s) => ({ name: String(s.name || 'Shade').slice(0, 40), color: /^#[0-9a-f]{6}$/i.test(s.color) ? s.color : null }))
  return {
    found: true,
    name: raw.name.trim().slice(0, 80),
    brand: String(raw.brand || '').trim().slice(0, 40),
    category,
    finish: category === 'lip' && FINISHES.includes(raw.finish) ? raw.finish : null,
    ingredients: (Array.isArray(raw.ingredients) ? raw.ingredients : [])
      .map((x) => String(x || '').trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 80),
    shades: category === 'skincare' ? [] : shades,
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

  // 사진(image) 또는 제품명 글자(text) 중 하나로 찾아요
  const text = body && typeof body.text === 'string' ? body.text.trim().slice(0, 120) : ''
  const image = body && body.image
  if (!text) {
    if (typeof image !== 'string' || !/^data:image\/(jpeg|png|webp);base64,/.test(image)) return fail(400, 'bad_image')
    if (image.length > MAX_IMAGE_CHARS) return fail(413, 'image_too_large')
  }

  const key = createHash('sha256').update(text ? 'text:' + text.toLowerCase() : image).digest('hex')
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
        messages: text
          ? [
              { role: 'system', content: PROMPT + TEXT_RULES },
              { role: 'user', content: 'Product name typed by the user: ' + JSON.stringify(text) },
            ]
          : [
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
