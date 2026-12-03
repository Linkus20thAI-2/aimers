import { OY_SHADES } from './oyShades.js'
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

// ---- Product types -----------------------------------------------------------
// How each type is tried on:
//   apply  – drawn on the face as a makeup layer
//   base   – foundation / cushion: recolours the skin with the product shade
//   paint  – concealer · eyeshadow: drag on the face to paint it on (brush size · opacity)
//   swatch – eyeliner / mascara: only the colours are shown
//   care   – skincare: no colour, info and ingredients only
export const CATEGORIES = {
  lip: 'apply',
  blush: 'apply',
  eye: 'paint', // 아이섀도는 직접 브러시로 칠해요
  foundation: 'base',
  cushion: 'base',
  concealer: 'paint',
  eyeliner: 'swatch',
  mascara: 'swatch',
  skincare: 'care',
}
// Types that can be added as a makeup layer on the face
export const canTryOn = (category) => ['apply', 'base', 'paint'].includes(tryOnMode(category))
export const tryOnMode = (category) => CATEGORIES[category] || 'swatch'

// ---- Demo product catalog --------------------------------------------------
// Placeholder items for the prototype (not real products). A real build
// replaces identifyProduct() with a call to a vision/LLM backend + product search.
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
    ingredients: ['정제수', '글리세린', '부틸렌글라이콜', '향료', '리모넨', '적색202호', '페녹시에탄올'],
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
    ingredients: ['탈크', '마이카', '다이메티콘', '징크스테아레이트', '산화철', '메틸파라벤'],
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
    ingredients: ['마이카', '탈크', '사이클로펜타실록세인', '티타늄디옥사이드', '산화철', '페녹시에탄올'],
  },
  {
    id: 'demo-foundation-01',
    barcode: '8800000000042',
    name: 'Silk Fit Foundation',
    brand: 'Sample Brand',
    category: 'foundation',
    inOliveYoung: true,
    shades: [
      { name: '13호 포슬린', color: '#f3dccb' },
      { name: '17호 라이트', color: '#ecd0b8' },
      { name: '21호 내추럴', color: '#e3c0a2' },
      { name: '23호 베이지', color: '#d6ad8b' },
      { name: '25호 샌드', color: '#c79a76' },
    ],
    ingredients: ['정제수', '사이클로펜타실록세인', '다이메티콘', '티타늄디옥사이드', '에틸헥실메톡시신나메이트', '피이지-10다이메티콘', '페녹시에탄올', '향료'],
  },
  {
    id: 'demo-cushion-01',
    barcode: '8800000000059',
    name: 'Water Glow Cushion',
    brand: 'Sample Brand',
    category: 'cushion',
    inOliveYoung: true,
    shades: [
      { name: '13호 아이보리', color: '#f2dac7' },
      { name: '21호 바닐라', color: '#e5c3a6' },
      { name: '23호 허니', color: '#d8b090' },
    ],
    ingredients: ['정제수', '사이클로펜타실록세인', '부틸렌글라이콜', '티타늄디옥사이드', '징크옥사이드', '변성알코올', '페녹시에탄올'],
  },
  {
    id: 'demo-concealer-01',
    barcode: '8800000000066',
    name: 'Cover Perfect Concealer',
    brand: 'Indie Sample',
    category: 'concealer',
    inOliveYoung: true,
    shades: [
      { name: '1호 라이트', color: '#f1d6c0' },
      { name: '1.5호 내추럴', color: '#e7c6a8' },
      { name: '2호 샌드', color: '#d9b08d' },
      { name: '피치 코렉터', color: '#f0b394' },
    ],
    ingredients: ['정제수', '다이메티콘', '티타늄디옥사이드', '탈크', '산화철', '에탄올', '페녹시에탄올'],
  },
  {
    id: 'demo-eyeliner-01',
    barcode: '8800000000073',
    name: 'Slim Ink Pen Liner',
    brand: 'Sample Brand',
    category: 'eyeliner',
    inOliveYoung: true,
    shades: [
      { name: '블랙', color: '#16130f' },
      { name: '다크 브라운', color: '#4a3022' },
      { name: '버건디', color: '#6e2232' },
    ],
    ingredients: ['정제수', '스타이렌/아크릴레이트코폴리머', '부틸렌글라이콜', '카본블랙', '페녹시에탄올'],
  },
  {
    id: 'demo-mascara-01',
    barcode: '8800000000080',
    name: 'Long Lash Mascara',
    brand: 'Indie Sample',
    category: 'mascara',
    inOliveYoung: false,
    shades: [
      { name: '블랙', color: '#121212' },
      { name: '브라운', color: '#5a3a26' },
    ],
    ingredients: ['정제수', '비즈왁스', '카나우바왁스', '산화철', '트라이에탄올아민', '프로필파라벤'],
  },
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))


/** Shrink a photo before upload (longest side ≤ 1536px): small enough to send, big enough to read small label text. */
function shrinkImage(dataUrl, max = 1536) {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height))
      const cv = document.createElement('canvas')
      cv.width = Math.round(img.width * k)
      cv.height = Math.round(img.height * k)
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height)
      resolve(cv.toDataURL('image/jpeg', 0.8))
    }
    img.onerror = () => resolve(null)
    img.src = dataUrl
  })
}

/**
 * Photo lookup through the server (/api/identify). The API key lives only on the server.
 * Returns a product, null when nothing was recognized, or throws on network/server errors.
 */
async function identifyImage(dataUrl) {
  const image = await shrinkImage(dataUrl)
  if (!image) return null
  return askServer({ image })
}

/** 제품명 글자로 찾기 — 서버 AI에 물어봐요 */
async function identifyText(text) {
  return askServer({ text })
}

// ---- 올리브영 공식 발색 이미지 색 ------------------------------------------
const oyNorm = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/\[[^\]]*\]|\([^)]*\)/g, '')
    .replace(/[\s#·\-_+/]/g, '')

/** AI가 찾은 제품이 올리브영 공식 발색표(OY_SHADES)에 있는 제품인지 */
function matchOy(p) {
  const name = oyNorm(`${p.brand} ${p.name}`)
  return OY_SHADES.find((o) => name.includes(oyNorm(o.brand)) && o.keys.every((k) => name.includes(oyNorm(k)))) || null
}

/** 사용자가 쓴 글자·AI가 읽은 호수 이름에 맞는 호수를 맨 앞으로 */
function orderShades(oy, wanted) {
  const w = wanted.map(oyNorm).filter(Boolean)
  const hit = (s) => [s.name, ...(s.alias || [])].map(oyNorm).some((n) => n && w.some((x) => x.includes(n) || n.includes(x)))
  const i = oy.shades.findIndex(hit)
  const list = oy.shades.map(({ name, color, look, img }) => ({ name, color, look, img }))
  if (i > 0) list.unshift(list.splice(i, 1)[0])
  return { shades: list, matched: i >= 0 }
}

async function askServer(payload) {
  const headers = { 'Content-Type': 'application/json' }
  let code = null
  try {
    code = localStorage.getItem('demoCode')
  } catch {
    // storage blocked
  }
  if (code) headers['x-demo-code'] = code
  const res = await fetch('/api/identify', { method: 'POST', headers, body: JSON.stringify(payload) })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'request_failed')
  if (!data.found) return null
  const name = data.name.toLowerCase()
  const known = CATALOG.find((p) => name.includes(p.name.toLowerCase()) || p.name.toLowerCase().includes(name))
  if (known) return known
  const product = {
    id: 'ai-' + name.replace(/\s+/g, '-'),
    name: data.name,
    brand: data.brand,
    category: data.category,
    finish: data.finish || null,
    inOliveYoung: false,
    shades: data.shades,
    ingredients: Array.isArray(data.ingredients) ? data.ingredients : [], // 사진에 전성분이 찍혔을 때만 채워짐
  }
  // 색의 출처: 올리브영 공식 발색 이미지(oy) > 찍은 사진에서 읽은 색(photo) > 없음(none). AI가 지어낸 색은 쓰지 않아요.
  const oy = matchOy(product)
  if (oy) {
    const { shades, matched } = orderShades(oy, [payload.text, ...data.shades.map((s) => s.name)])
    return {
      ...product,
      id: 'oy-' + oy.goodsNo,
      brand: oy.brand,
      name: oy.name,
      category: oy.category,
      oyGoodsNo: oy.goodsNo,
      inOliveYoung: true,
      shades,
      shadeMatched: matched,
      colorSource: 'oy',
    }
  }
  const photoShades = payload.image ? product.shades.filter((s) => s.color) : []
  return { ...product, shades: photoShades, colorSource: photoShades.length ? 'photo' : 'none' }
}

/** 화면에 보여 줄 색 칩: 블러셔는 공식 사진 속 볼 색(look), 나머지는 제품 색 */
export const chipColor = (s) => (s && (s.look || s.color)) || '#ddd'

/**
 * Product lookup.
 *   query: barcode / QR payload / product name (string), or { image: dataURL }.
 * A photo goes to the vision model on the server; text search uses the demo catalog.
 */
export async function identifyProduct(query) {
  if (query && typeof query === 'object' && query.image) return identifyImage(query.image)
  const raw = String(query || '').trim()
  const q = raw.toLowerCase()
  if (!q) return null
  // 데모 버튼·데모 바코드는 샘플 제품 그대로
  const demo = CATALOG.find((p) => p.barcode === q || p.id === q) || CATALOG.find((p) => p.name.toLowerCase() === q)
  if (demo) {
    await sleep(600)
    return demo
  }
  // 그 밖의 제품명은 AI가 실제 제품을 찾아요(예전처럼 '블러셔' 글자만 보고 샘플을 보여 주지 않아요)
  return identifyText(raw)
}

// 시연용 제품의 올리브영 상품번호(goodsNo). 올리브영은 공개 API가 없어서 상세페이지 번호를 자동으로 알 수 없어요.
// 상품 페이지 주소의 goodsNo=A000000XXXXXX 값을 '브랜드 제품명' 키로 넣으면 검색 대신 그 상세페이지로 바로 열려요.
const OY_GOODS = {
  '롬앤 글래스팅 컬러 글로스': 'A000000197231', // 12 크림 쉘 포함된 본품 페이지 (12/1 확인)
}
const oyKey = (p) => `${p.brand || ''} ${p.name || ''}`.replace(/\s+/g, ' ').trim()

export function oliveYoungUrl(p) {
  const goodsNo = p.oyGoodsNo || OY_GOODS[oyKey(p)]
  if (goodsNo) return 'https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=' + encodeURIComponent(goodsNo)
  // 번호가 없으면 브랜드 + 제품명으로 검색 (제품명만 넣을 때보다 첫 결과가 정확해요)
  return 'https://www.oliveyoung.co.kr/store/search/getSearchMain.do?query=' + encodeURIComponent(oyKey(p))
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
    // Traced on the photo: lip outline and eye openings (upper lash line L→R, lower lid R→L).
    lipOutline: [
      [537, 783], [550, 775], [570, 767], [590, 760], [612, 755], [630, 758], [647, 755], [665, 760], [682, 766], [700, 774], [716, 785],
      [712, 798], [700, 812], [680, 826], [655, 835], [630, 838], [605, 836], [580, 827], [560, 815], [546, 799],
    ],
    eyeShapes: [
      {
        upper: [[428, 491], [450, 476], [475, 471], [500, 471], [525, 476], [545, 490], [555, 515]],
        lower: [[535, 521], [500, 524], [465, 519], [440, 507]],
        outer: 0,
      },
      {
        upper: [[702, 517], [715, 492], [735, 477], [760, 471], [785, 472], [810, 481], [827, 491]],
        lower: [[815, 505], [790, 519], [760, 524], [730, 521]],
        outer: 6,
      },
    ],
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
    lipOutline: [
      [542, 769], [552, 762], [562, 755], [585, 744], [617, 736], [635, 739], [652, 736], [685, 744], [710, 756], [722, 763], [730, 770],
      [720, 779], [700, 795], [675, 810], [650, 816], [635, 817], [615, 815], [592, 809], [570, 795], [555, 780],
    ],
    eyeShapes: [
      {
        upper: [[435, 486], [450, 476], [475, 469], [500, 467], [525, 471], [547, 485], [561, 509]],
        lower: [[545, 512], [515, 514], [485, 510], [457, 499], [440, 490]],
        outer: 0,
      },
      {
        upper: [[710, 506], [725, 485], [745, 471], [770, 466], [795, 469], [820, 477], [837, 487]],
        lower: [[825, 497], [800, 509], [770, 514], [740, 511]],
        outer: 6,
      },
    ],
  },
}

// ---- Makeup layers ---------------------------------------------------------
// A layer = one product applied on the face. One layer per category.
/**
 * 립 제형별로 입술에 올라가는 방식. 사진 모델과 내 얼굴(AR)이 같은 값을 써요.
 *   cover: 원래 입술색을 덮는 정도(제품색을 그대로 얹음) — 누드처럼 입술보다 밝은 색은 이게 있어야 밝아져요
 *   color: (사용 안 함) 색만 바꾸기 — 채도 낮은 누드색에서 입술이 회색으로 죽어 보여서 0
 *   stain: 입술에 물드는 정도(곱하기) — 틴트처럼 투명하게 물든 느낌
 *   shine: 윤기 하이라이트 세기
 *   blur:  경계 번짐(매트·벨벳은 조금 더 보송하게)
 */
export const LIP_FINISHES = {
  // 모두 틴트처럼 입술에 물드는 방식(stain)이 바탕이고, 제형마다 덮는 정도(cover)와 윤기(shine)만 조금씩 달라요
  matte: { cover: 0.24, color: 0, stain: 0.6, shine: 0, blur: 1.4 },
  satin: { cover: 0.2, color: 0, stain: 0.6, shine: 0.1, blur: 1.2 },
  gloss: { cover: 0.16, color: 0, stain: 0.6, shine: 0.3, blur: 1 },
  tint: { cover: 0.15, color: 0, stain: 0.6, shine: 0.12, blur: 1.2 },
  sheer: { cover: 0.1, color: 0, stain: 0.45, shine: 0.22, blur: 1 },
}
export const FINISH_KEYS = Object.keys(LIP_FINISHES)

/** 제품 이름에서 제형 추측 (AI가 못 줬을 때) */
export function guessFinish(product) {
  if (product.finish && LIP_FINISHES[product.finish]) return product.finish
  const n = `${product.name || ''}`.toLowerCase()
  if (/(글로스|gloss|글래스|glass|shine|샤인)/.test(n)) return 'gloss'
  if (/(틴트|tint|워터|water|stain)/.test(n)) return 'tint'
  if (/(매트|matte|벨벳|velvet|블러|blur|파우더|powder)/.test(n)) return 'matte'
  if (/(밤|balm|sheer|플럼퍼|plump)/.test(n)) return 'sheer'
  return 'satin'
}

// ---- 퍼스널 컬러 → 색 추천 (간단 규칙) ----------------------------------------
// 웜/쿨: 색상각이 주황·코랄·브라운 쪽이면 웜, 핑크·베리·모브·퍼플 쪽이면 쿨.
// 밝기: 봄·여름은 밝고 부드러운 색, 가을·겨울은 깊은 색.
function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16)
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return { h: h * 60, s, l }
}
const PC = {
  spring: { warm: true, light: true },
  summer: { warm: false, light: true },
  autumn: { warm: true, light: false },
  winter: { warm: false, light: false },
}
export function shadeTone(hex) {
  const { h, s, l } = hexToHsl(hex)
  const warm = (h >= 0 && h < 45) || (h >= 345 && s < 0.45) // 주황·코랄·누드·브라운
  return { warm, light: l >= 0.58 }
}
const RECO_CATEGORIES = ['lip', 'blush', 'eye']
/** 퍼스널 컬러에 맞는 호수 이름 목록. 맞는 게 없으면 빈 목록. */
export function recommendShades(product, personalColor) {
  const want = PC[personalColor]
  if (!want || !RECO_CATEGORIES.includes(product.category)) return []
  const scored = product.shades.map((s) => {
    const tone = shadeTone(s.color)
    return { name: s.name, score: (tone.warm === want.warm ? 2 : 0) + (tone.light === want.light ? 1 : 0) }
  })
  const best = Math.max(...scored.map((x) => x.score))
  return best >= 2 ? scored.filter((x) => x.score === best).map((x) => x.name) : []
}

export function makeLayer(product, shadeIdx = 0) {
  return {
    id: product.category,
    category: product.category,
    product,
    shadeIdx,
    intensity: product.category === 'concealer' ? 80 : product.category === 'eye' ? 45 : 70,
    visible: true,
    pos: { x: 0, y: 0, size: 100 }, // blush only: outward(+)/inward(-), down(+)/up(-) in photo px, size %
    strokes: [], // concealer · eyeshadow: [{ size, pts: [[x, y], ...] }] in photo pixels
    finish: product.category === 'lip' ? guessFinish(product) : null, // lip only: matte | satin | gloss | tint | sheer
  }
}
export function upsertLayer(layers, layer) {
  const rest = layers.filter((l) => l.category !== layer.category)
  return [...rest, layer]
}
/**
 * Visible layers → what to draw:
 *   { lip, blush, eye: {color, intensity}, base: {color, intensity}, concealer: {color, intensity, strokes} }
 * Foundation and cushion both go to `base` (the one added last wins).
 */
export function layersToMakeup(layers) {
  const m = {}
  for (const l of layers) {
    if (!l.visible) continue
    const mode = tryOnMode(l.category)
    if (mode === 'swatch') continue
    const v = { color: l.product.shades[l.shadeIdx].color, intensity: l.intensity / 100 }
    if (mode === 'base') m.base = v
    else if (mode === 'paint') m[l.category === 'eye' ? 'eyePaint' : 'concealer'] = { ...v, strokes: l.strokes || [] }
    else if (l.category === 'blush') m.blush = { ...v, pos: l.pos || { x: 0, y: 0, size: 100 } }
    else if (l.category === 'lip') m.lip = { ...v, finish: l.finish || guessFinish(l.product) }
    else m[l.category] = v
  }
  return m
}

// ---- Smooth SVG paths from traced points -----------------------------------
/** Closed Catmull-Rom spline through the points, as an SVG path. */
export function smoothPath(pts, closed = true) {
  const n = pts.length
  const P = (i) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]
  let d = `M${P(0)[0]} ${P(0)[1]}`
  const last = closed ? n : n - 1
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2)
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`
  }
  return closed ? d + 'Z' : d
}

/** Eye opening (white + iris) polygon. */
export function eyeOpening(eye) {
  return [...eye.upper, ...eye.lower]
}

/**
 * Eyeshadow area: from the upper lash line up toward the crease, widest in the
 * middle and swept out a little past the outer corner.
 */
export function eyeshadowArea(eye, lift = 30) {
  const up = eye.upper
  const n = up.length
  const outerIsLeft = eye.outer === 0
  const lifted = up.map(([x, y], i) => {
    const t = i / (n - 1)
    const fromOuter = outerIsLeft ? 1 - t : t
    const h = lift * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 1.1)) ** 0.8) * (0.7 + 0.3 * fromOuter)
    const sweep = fromOuter > 0.85 ? (outerIsLeft ? -1 : 1) * 10 * (fromOuter - 0.85) / 0.15 : 0
    return [Math.round(x + sweep), Math.round(y - h)]
  })
  return [...up, ...lifted.reverse()]
}
