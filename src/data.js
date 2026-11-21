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

// Face sliders are -50..50 (0 = the original photo).
export const FACE_CONTROLS = {
  eyes: ['size', 'width', 'height', 'y', 'gap'],
  brows: ['y', 'length', 'thick'],
  nose: ['width', 'length'],
  lips: ['width', 'thick', 'y'],
}
export const DEFAULT_FACE = {
  skinCustom: false,
  skinBase: 'medium',
  skinShade: 35,
  eyes: { size: 0, width: 0, height: 0, y: 0, gap: 0 },
  brows: { y: 0, length: 0, thick: 0 },
  nose: { width: 0, length: 0 },
  lips: { width: 0, thick: 0, y: 0 },
}
/** Upgrades an older saved face (shape presets) to the slider format. */
export function normalizeFace(f = {}) {
  const out = { ...DEFAULT_FACE, skinBase: f.skinBase || 'medium', skinShade: f.skinShade ?? 35, skinCustom: !!f.skinCustom }
  for (const k of Object.keys(FACE_CONTROLS)) {
    out[k] = { ...DEFAULT_FACE[k], ...(f[k] && typeof f[k] === 'object' ? f[k] : {}) }
  }
  return out
}

export const DEFAULT_PROFILE = {
  nickname: '',
  gender: '',
  toneNumber: '',
  personalColor: '',
  skinType: '',
  avoid: [],
  face: DEFAULT_FACE,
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
// Feature positions measured on each source photo (1254 x 1254 px).
export const PHOTO_MODELS = {
  female: {
    src: '/models/model-a.webp',
    view: '200 160 854 1000',
    landmarks: {
      brows: [{ cx: 492, cy: 412, rx: 100, ry: 22 }, { cx: 765, cy: 412, rx: 100, ry: 22 }],
      eyes: [{ cx: 495, cy: 500, rx: 60, ry: 26 }, { cx: 760, cy: 500, rx: 60, ry: 26 }],
      nose: { cx: 628, cy: 650, rx: 72, ry: 55 },
      lips: { cx: 628, cy: 795, rx: 92, ry: 46 },
      cheeks: [{ cx: 448, cy: 670, rx: 78, ry: 52 }, { cx: 808, cy: 670, rx: 78, ry: 52 }],
    },
    skin: {
      face: { cx: 628, cy: 595, rx: 300, ry: 355 },
      ears: [{ cx: 300, cy: 565, rx: 45, ry: 105 }, { cx: 955, cy: 565, rx: 45, ry: 105 }],
      neck: { cx: 628, cy: 1080, rx: 300, ry: 190 },
    },
    lipPath: 'M540 793 Q578 755 612 760 Q628 767 644 760 Q678 755 716 793 Q684 838 628 841 Q572 838 540 793Z',
  },
  male: {
    src: '/models/model-b.webp',
    view: '200 150 854 1000',
    landmarks: {
      brows: [{ cx: 500, cy: 402, rx: 96, ry: 20 }, { cx: 768, cy: 402, rx: 96, ry: 20 }],
      eyes: [{ cx: 505, cy: 490, rx: 60, ry: 24 }, { cx: 765, cy: 490, rx: 60, ry: 24 }],
      nose: { cx: 635, cy: 635, rx: 72, ry: 52 },
      lips: { cx: 635, cy: 778, rx: 90, ry: 44 },
      cheeks: [{ cx: 455, cy: 655, rx: 76, ry: 50 }, { cx: 815, cy: 655, rx: 76, ry: 50 }],
    },
    skin: {
      face: { cx: 635, cy: 580, rx: 300, ry: 345 },
      ears: [{ cx: 310, cy: 560, rx: 45, ry: 100 }, { cx: 960, cy: 555, rx: 45, ry: 100 }],
      neck: { cx: 635, cy: 1040, rx: 300, ry: 200 },
    },
    lipPath: 'M548 775 Q588 742 620 746 Q635 752 650 746 Q682 742 722 775 Q688 818 635 821 Q582 818 548 775Z',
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
