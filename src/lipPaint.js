// 입술 칠하기 — 픽셀 방식
// 색을 위에 "덮는" 대신, 입술 픽셀 하나하나의 밝기(주름·명암·원래 반사광)는 살리고 색만 제품색으로 바꿔요.
// 그래서 스티커처럼 평평해지지 않고, 누드처럼 입술보다 밝은 색도 자연스럽게 올라가요.
// 내 얼굴(실시간) · 내 사진 · 내 모델(사진 모델)이 모두 이 함수를 써요.

/**
 * 제형별 값
 *   cover: 제품색이 원래 입술색을 대신하는 정도 (0~1)
 *   shade: 입술 명암을 얼마나 남길지 (0 = 평평, 1 = 원래 명암 그대로). 매트는 보송하게 낮게
 *   gloss: 원래 입술의 밝은 부분(반사광)을 키우는 정도 — 촉촉함
 *   stain: 틴트처럼 원래 입술색과 곱해져 물드는 정도
 */
export const LIP_LOOK = {
  matte: { cover: 0.86, shade: 0.5, gloss: 0, stain: 0 },
  satin: { cover: 0.8, shade: 0.75, gloss: 0.12, stain: 0 },
  gloss: { cover: 0.7, shade: 1, gloss: 0.45, stain: 0 },
  tint: { cover: 0.62, shade: 1, gloss: 0.12, stain: 0.7 },
  sheer: { cover: 0.42, shade: 1, gloss: 0.3, stain: 0.2 },
}

function hexRgb(hex) {
  const n = parseInt(String(hex).slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** 점들을 부드러운 곡선으로 잇는 닫힌 경로 */
function smoothClosed(c, pts) {
  const n = pts.length
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
  const start = mid(pts[n - 1], pts[0])
  c.moveTo(start.x, start.y)
  for (let i = 0; i < n; i++) {
    const p = pts[i]
    const m = mid(p, pts[(i + 1) % n])
    c.quadraticCurveTo(p.x, p.y, m.x, m.y)
  }
  c.closePath()
}

function centroid(pts) {
  let x = 0, y = 0
  for (const p of pts) { x += p.x; y += p.y }
  return { x: x / pts.length, y: y / pts.length }
}

/** 중심 쪽으로 k만큼 당기기(k<1 줄이기, k>1 키우기) */
function scaleAround(pts, c, kx, ky = kx) {
  return pts.map((p) => ({ x: c.x + (p.x - c.x) * kx, y: c.y + (p.y - c.y) * ky }))
}

/**
 * @param ctx      그림이 이미 그려진 2D 캔버스 컨텍스트
 * @param outer    입술 바깥선 점들 (캔버스 픽셀 좌표 = getImageData 좌표)
 * @param inner    입 안쪽 선 점들 (없으면 [] — 다문 입)
 * @param lip      { color, intensity(0~1), finish }
 */
export function paintLips(ctx, outer, inner, lip) {
  if (!outer?.length || !lip) return
  const look = LIP_LOOK[lip.finish] || LIP_LOOK.satin
  const W = ctx.canvas.width
  const H = ctx.canvas.height

  const xs = outer.map((p) => p.x)
  const ys = outer.map((p) => p.y)
  const lipW = Math.max(...xs) - Math.min(...xs)
  const lipH = Math.max(...ys) - Math.min(...ys)
  if (lipW < 6 || lipH < 3) return
  const pad = Math.ceil(lipW * 0.06)
  const x0 = Math.max(0, Math.floor(Math.min(...xs)) - pad)
  const y0 = Math.max(0, Math.floor(Math.min(...ys)) - pad)
  const x1 = Math.min(W, Math.ceil(Math.max(...xs)) + pad)
  const y1 = Math.min(H, Math.ceil(Math.max(...ys)) + pad)
  const bw = x1 - x0
  const bh = y1 - y0
  if (bw <= 0 || bh <= 0) return

  // 1) 입술 마스크: 바깥선을 살짝 안쪽으로 줄이고(입술 선 밖으로 번지지 않게), 입 안쪽은 넉넉히 빼요
  const mc = document.createElement('canvas')
  mc.width = bw
  mc.height = bh
  const m = mc.getContext('2d')
  m.translate(-x0, -y0)
  const c = centroid(outer)
  const feather = Math.max(1, lipW * 0.018)
  m.filter = `blur(${feather}px)`
  m.fillStyle = '#fff'
  m.beginPath()
  smoothClosed(m, scaleAround(outer, c, 0.965, 0.93))
  if (inner?.length) smoothClosed(m, scaleAround(inner, centroid(inner), 1.12, 1.35))
  m.fill('evenodd')
  const mask = m.getImageData(0, 0, bw, bh).data

  // 2) 입술 픽셀 평균 밝기 → 명암을 "평균 대비 얼마나 밝은지"로 다뤄요
  const img = ctx.getImageData(x0, y0, bw, bh)
  const d = img.data
  let sum = 0, cnt = 0
  for (let i = 0; i < d.length; i += 4) {
    if (mask[i + 3] > 200) {
      sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
      cnt++
    }
  }
  if (!cnt) return
  const avg = sum / cnt

  // 3) 픽셀마다 색 바꾸기
  let [cr, cg, cb] = hexRgb(lip.color)
  // 밝기 보정: 실제로 바르면 원래 입술 혈색이 비쳐요.
  // 입술보다 밝은 색(누드)은 입술 밝기를 절반쯤 남기고, 어두운 색(레드·버건디)은 제품 밝기를 거의 따라가요.
  const Lc = Math.max(1, 0.299 * cr + 0.587 * cg + 0.114 * cb)
  const follow = Lc > avg ? 0.5 : 0.85
  const F = (avg + (Lc - avg) * follow) / Lc
  cr *= F; cg *= F; cb *= F
  const strength = Math.min(1, (lip.intensity ?? 0.7) / 0.7) // 기본 농도 70%일 때 제형 값 그대로
  for (let i = 0; i < d.length; i += 4) {
    const w = mask[i + 3] / 255
    if (w <= 0.01) continue
    const r = d[i], g = d[i + 1], b = d[i + 2]
    const L = 0.299 * r + 0.587 * g + 0.114 * b
    const rel = L / avg
    // 명암: 평균보다 어두운 주름·그림자, 밝은 볼록한 부분을 제품색에 그대로 옮겨요
    const s = 1 + (rel - 1) * look.shade
    let tr = cr * s, tg = cg * s, tb = cb * s
    if (look.stain) {
      // 틴트: 원래 입술색과 곱해서 물든 느낌(조금 밝게 보정)
      const k = 1.35
      tr = tr * (1 - look.stain) + (r * cr / 255) * k * look.stain
      tg = tg * (1 - look.stain) + (g * cg / 255) * k * look.stain
      tb = tb * (1 - look.stain) + (b * cb / 255) * k * look.stain
    }
    if (look.gloss && rel > 1.06) {
      // 원래 입술의 밝은 곳(빛 받는 곳)만 더 밝게 → 진짜 반사광 자리에서 윤기가 나요
      const hl = Math.min(1, (rel - 1.06) * 3.2) * look.gloss * 255
      tr += hl; tg += hl; tb += hl
    }
    const a = w * look.cover * strength
    d[i] = Math.min(255, r + (tr - r) * a)
    d[i + 1] = Math.min(255, g + (tg - g) * a)
    d[i + 2] = Math.min(255, b + (tb - b) * a)
  }
  ctx.putImageData(img, x0, y0)
}
