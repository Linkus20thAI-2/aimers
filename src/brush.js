// 브러시로 칠하기 — 붓 느낌(시작·끝이 가늘게), 지우개, 그리고 칠한 모양을 다른 얼굴로 옮기기
//
// stroke = { size, pts: [[x, y], ...], erase?: true }   (내 모델 사진 픽셀 좌표, 1254 x 1254)

/** 획을 작은 원(dab)들로 나눠요. 시작과 끝은 가늘게, 가운데는 원래 굵기. */
export function strokeDabs(stroke) {
  const pts = stroke.pts
  const size = stroke.size
  if (!pts.length) return []
  if (pts.length === 1) return [{ x: pts[0][0], y: pts[0][1], r: size * 0.3 }]
  // 누적 길이
  const seg = []
  let total = 0
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    seg.push(d)
    total += d
  }
  const taperLen = Math.max(1, Math.min(total * 0.35, size * 2.5))
  const step = Math.max(1, size * 0.15)
  const dabs = []
  let walked = 0
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]
    const [x1, y1] = pts[i]
    const d = seg[i - 1]
    const n = Math.max(1, Math.ceil(d / step))
    for (let k = 0; k < n; k++) {
      const t = k / n
      const s = walked + d * t
      const edge = Math.min(s, total - s)
      const f = Math.min(1, 0.22 + 0.78 * (edge / taperLen)) // 붓 끝: 22% 굵기에서 시작
      dabs.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, r: (size / 2) * f })
    }
    walked += d
  }
  const [xl, yl] = pts[pts.length - 1]
  dabs.push({ x: xl, y: yl, r: (size / 2) * 0.22 })
  return dabs
}

/**
 * 캔버스에 획들을 순서대로 그려요(지우개 획은 그 전까지 칠한 걸 지움).
 * ctx.fillStyle 은 호출하는 쪽에서 정해요.
 */
export function paintStrokes(ctx, strokes) {
  for (const st of strokes) {
    ctx.globalCompositeOperation = st.erase ? 'destination-out' : 'source-over'
    ctx.beginPath()
    for (const d of strokeDabs(st)) {
      ctx.moveTo(d.x + d.r, d.y)
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
    }
    ctx.fill()
  }
  ctx.globalCompositeOperation = 'source-over'
}

// ---- 칠한 모양 옮기기: 내 모델 얼굴 점 → 내 얼굴 점 ----------------------------
// 각 획의 점마다 가까운 얼굴 점 K개를 골라 두고(binding), 그 점들끼리의 위치 관계(부분 아핀 변환)로 옮겨요.
const K = 8

/** 내 모델 얼굴 점(src, [{x,y}] 사진 픽셀)에 대해 각 획 점의 가까운 얼굴 점 번호를 미리 구해요 */
export function bindStrokes(strokes, src) {
  if (!src?.length) return null
  return strokes.map((st) =>
    st.pts.map(([x, y]) => {
      const best = []
      for (let i = 0; i < src.length; i++) {
        const d = (src[i].x - x) ** 2 + (src[i].y - y) ** 2
        if (best.length < K) {
          best.push([d, i])
          best.sort((a, b) => a[0] - b[0])
        } else if (d < best[K - 1][0]) {
          best[K - 1] = [d, i]
          best.sort((a, b) => a[0] - b[0])
        }
      }
      return best.map((b) => b[1])
    }),
  )
}

/** src 점들 → dst 점들로 가는 아핀 변환(최소제곱). 반환: [a, b, c, d, e, f] (x' = a x + b y + c, y' = d x + e y + f) */
function fitAffine(src, dst, idx) {
  // 정규방정식 (3x3) 두 번
  let sxx = 0, sxy = 0, sx = 0, syy = 0, sy = 0, n = 0
  let ux = 0, uy = 0, u1 = 0, vx = 0, vy = 0, v1 = 0
  for (const i of idx) {
    const { x, y } = src[i]
    const { x: X, y: Y } = dst[i]
    sxx += x * x; sxy += x * y; sx += x; syy += y * y; sy += y; n++
    ux += X * x; uy += X * y; u1 += X
    vx += Y * x; vy += Y * y; v1 += Y
  }
  const M = [
    [sxx, sxy, sx],
    [sxy, syy, sy],
    [sx, sy, n],
  ]
  const solve = (b) => {
    const m = M.map((r, i) => [...r, b[i]])
    for (let c = 0; c < 3; c++) {
      let p = c
      for (let r = c + 1; r < 3; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r
      ;[m[c], m[p]] = [m[p], m[c]]
      if (Math.abs(m[c][c]) < 1e-9) return null
      for (let r = 0; r < 3; r++) {
        if (r === c) continue
        const f = m[r][c] / m[c][c]
        for (let k = c; k < 4; k++) m[r][k] -= f * m[c][k]
      }
    }
    return [m[0][3] / m[0][0], m[1][3] / m[1][1], m[2][3] / m[2][2]]
  }
  const a = solve([ux, uy, u1])
  const b = solve([vx, vy, v1])
  return a && b ? [...a, ...b] : null
}

/** 미리 묶어 둔(binding) 정보로 획들을 dst 얼굴 좌표로 옮겨요. 굵기도 그 자리의 크기 비율만큼 바꿔요. */
export function mapStrokes(strokes, binding, src, dst) {
  if (!binding || !dst?.length) return []
  return strokes.map((st, si) => {
    let scaleSum = 0
    let cnt = 0
    const pts = st.pts.map(([x, y], pi) => {
      const T = fitAffine(src, dst, binding[si][pi])
      if (!T) return [x, y]
      scaleSum += Math.sqrt(Math.abs(T[0] * T[4] - T[1] * T[3]))
      cnt++
      return [T[0] * x + T[1] * y + T[2], T[3] * x + T[4] * y + T[5]]
    })
    return { ...st, pts, size: st.size * (cnt ? scaleSum / cnt : 1) }
  })
}
