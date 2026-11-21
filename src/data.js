// ---- Skin color ----------------------------------------------------------
// Each base has a light→dark range; the slider (0–100) moves within it.
export const SKIN_BASES = {
  light: ['#fbe9df', '#e9c3aa'],
  medium: ['#f3d3b4', '#c98f62'],
  deep: ['#a8714a', '#4a2b1a'],
}

function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
function rgbToHex([r, g, b]) {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
}
export function mix(a, b, t) {
  const A = hexToRgb(a)
  const B = hexToRgb(b)
  return rgbToHex(A.map((v, i) => v + (B[i] - v) * t))
}
export function skinColor(base, shade) {
  const [a, b] = SKIN_BASES[base] || SKIN_BASES.medium
  return mix(a, b, shade / 100)
}
export function darken(hex, amt) {
  return mix(hex, '#000000', amt)
}

// ---- Profile options -----------------------------------------------------
export const TONE_NUMBERS = ['13', '17', '19', '21', '23', '25', '27', '29']
export const PERSONAL_COLORS = ['spring', 'summer', 'autumn', 'winter']
export const GENDERS = ['female', 'male']
export const SKIN_TYPES = ['dry', 'oily', 'combo', 'normal', 'sensitive']
export const INGREDIENTS = ['paraben', 'alcohol', 'fragrance', 'silicone', 'sulfate', 'mineralOil', 'talc']

export const FACE_OPTIONS = {
  eyes: ['round', 'almond', 'monolid', 'droopy'],
  eyebrows: ['straight', 'arched', 'soft'],
  nose: ['small', 'narrow', 'wide'],
  lips: ['thin', 'full', 'heart'],
  hair: ['short', 'long', 'bun'],
}

export const DEFAULT_PROFILE = {
  nickname: '',
  gender: '',
  toneNumber: '',
  personalColor: '',
  skinType: '',
  avoid: [],
  face: {
    skinBase: 'medium',
    skinShade: 35,
    eyes: 'almond',
    eyebrows: 'straight',
    nose: 'small',
    lips: 'full',
    hair: 'long',
  },
}

// ---- Demo product catalog --------------------------------------------------
// Placeholder items for the prototype. A real build replaces identifyProduct()
// with a call to a vision/LLM backend + product search.
export const CATALOG = [
  {
    id: 'demo-lip-01',
    barcode: '8800000000011',
    name: 'Dewy Glow Lip Tint',
    brand: 'Sample Brand',
    category: 'lip',
    inOliveYoung: true,
    shades: [
      { name: '#01 Coral Peach', color: '#f06f5c' },
      { name: '#02 Rose Mauve', color: '#c45a78' },
      { name: '#03 Cherry Red', color: '#c8203a' },
      { name: '#04 Nude Beige', color: '#c98a78' },
    ],
    ingredients: ['fragrance'],
  },
  {
    id: 'demo-blush-01',
    barcode: '8800000000028',
    name: 'Soft Cloud Cheek Blusher',
    brand: 'Sample Brand',
    category: 'blush',
    inOliveYoung: true,
    shades: [
      { name: 'Apricot', color: '#f4a483' },
      { name: 'Baby Pink', color: '#f3a6b8' },
      { name: 'Lavender', color: '#c6a6e0' },
    ],
    ingredients: ['talc'],
  },
  {
    id: 'demo-eye-01',
    barcode: '8800000000035',
    name: 'Daily Mood Eye Palette',
    brand: 'Indie Sample',
    category: 'eye',
    inOliveYoung: false,
    shades: [
      { name: 'Brick', color: '#a8553f' },
      { name: 'Mocha', color: '#8c6a55' },
      { name: 'Sky', color: '#7cc4ea' },
    ],
    ingredients: ['silicone'],
  },
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Mock "AI" lookup: matches a barcode / QR payload / free-text name. */
export async function identifyProduct(query) {
  await sleep(1100)
  const q = String(query || '').trim().toLowerCase()
  if (!q) return null
  const hit =
    CATALOG.find((p) => p.barcode === q || p.id === q) ||
    CATALOG.find((p) => p.name.toLowerCase().includes(q)) ||
    CATALOG.find((p) => q.includes(p.category)) ||
    (/(립|lip|틴트|tint)/.test(q) && CATALOG[0]) ||
    (/(블러|blush|치크|cheek)/.test(q) && CATALOG[1]) ||
    (/(섀도|shadow|eye|아이)/.test(q) && CATALOG[2]) ||
    null
  if (hit) return hit
  // Unknown item: still return something linkable to a web search.
  return {
    id: 'web-' + q,
    name: query,
    brand: '',
    category: 'lip',
    inOliveYoung: false,
    shades: [{ name: 'Default', color: '#d0607a' }],
    ingredients: [],
  }
}

export function oliveYoungUrl(p) {
  return 'https://www.oliveyoung.co.kr/store/search/getSearchMain.do?query=' + encodeURIComponent(p.name)
}
export function webUrl(p) {
  return 'https://www.google.com/search?q=' + encodeURIComponent(`${p.brand} ${p.name} 상세페이지`.trim())
}

// ---- AI photo models -------------------------------------------------------
// Landmarks are in the source image's pixel space (1254 x 1254).
export const PHOTO_MODELS = {
  female: {
    src: '/models/model-a.webp',
    view: '200 160 854 1000',
    eyes: [
      { cx: 494, cy: 470, rx: 72, ry: 30 },
      { cx: 762, cy: 470, rx: 72, ry: 30 },
    ],
    cheeks: [
      { cx: 448, cy: 670, rx: 78, ry: 52 },
      { cx: 808, cy: 670, rx: 78, ry: 52 },
    ],
    lips: 'M540 790 Q578 752 612 757 Q628 764 644 757 Q678 752 716 790 Q684 836 628 839 Q572 836 540 790Z',
  },
  male: {
    src: '/models/model-b.webp',
    view: '200 150 854 1000',
    eyes: [
      { cx: 503, cy: 462, rx: 70, ry: 28 },
      { cx: 765, cy: 462, rx: 70, ry: 28 },
    ],
    cheeks: [
      { cx: 455, cy: 650, rx: 76, ry: 50 },
      { cx: 815, cy: 650, rx: 76, ry: 50 },
    ],
    lips: 'M548 772 Q588 740 620 744 Q635 750 650 744 Q682 740 722 772 Q688 816 635 819 Q582 816 548 772Z',
  },
}

// ---- Makeup layers ---------------------------------------------------------
// A layer = one product applied on the face. One layer per category.
export function makeLayer(product, shadeIdx = 0) {
  return {
    id: product.category,
    category: product.category,
    product,
    shadeIdx,
    intensity: 70,
    visible: true,
  }
}
export function upsertLayer(layers, layer) {
  const rest = layers.filter((l) => l.category !== layer.category)
  return [...rest, layer]
}
/** { lip: {color, intensity}, blush: ..., eye: ... } from visible layers. */
export function layersToMakeup(layers) {
  const m = {}
  for (const l of layers) {
    if (!l.visible) continue
    m[l.category] = { color: l.product.shades[l.shadeIdx].color, intensity: l.intensity / 100 }
  }
  return m
}
