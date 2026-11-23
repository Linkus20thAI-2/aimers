// Photo-based face customization.
// Each feature (brows, eyes, nose, lips) is a local warp around its detected
// position: scale in x/y and translate, faded out smoothly with distance.
// Skin tone is shifted only on skin-coloured pixels (YCbCr skin test), so hair,
// eyes, headband and background stay as they are.

import { useEffect, useRef, useState } from 'react'
import { DEFAULT_FACE, PHOTO_MODELS, skinColor } from './data.js'

const SRC_SIZE = 1254
const WORK = SRC_SIZE // render at the photo's native resolution
const K = WORK / SRC_SIZE

// ---- slider value (-50..50) → warp parameters ------------------------------
const lerp = (v, amp) => 1 + (v / 50) * amp
const off = (v, px) => (v / 50) * px

/** Feature warps in SOURCE pixel space for a given face config. */
export function featureWarps(model, face) {
  const L = model.landmarks
  const e = face.eyes, b = face.brows, n = face.nose, l = face.lips
  const out = []
  const eyeS = lerp(e.size, 0.22)
  L.eyes.forEach((c, i) => {
    const side = i === 0 ? -1 : 1
    out.push({
      c, rx: c.rx, ry: c.ry,
      sx: eyeS * lerp(e.width, 0.18),
      sy: eyeS * lerp(e.height, 0.3),
      ox: side * off(e.gap, 18),
      oy: off(e.y, 18),
    })
  })
  L.brows.forEach((c, i) => {
    const side = i === 0 ? -1 : 1
    const sx = lerp(b.length, 0.18)
    out.push({ c, rx: c.rx, ry: c.ry, sx, sy: lerp(b.thick, 0.45), ox: side * (sx - 1) * c.rx * 0.25, oy: off(b.y, 22) })
  })
  out.push({ c: L.nose, rx: L.nose.rx, ry: L.nose.ry, sx: lerp(n.width, 0.22), sy: lerp(n.length, 0.16), ox: 0, oy: 0 })
  out.push({ c: L.lips, rx: L.lips.rx, ry: L.lips.ry, sx: lerp(l.width, 0.2), sy: lerp(l.thick, 0.32), ox: 0, oy: off(l.y, 16) })
  return out
}

/** SVG transform that moves a makeup overlay along with a warped feature. */
export function overlayTransform(w) {
  const cx = w.c.cx + w.ox
  const cy = w.c.cy + w.oy
  return `translate(${cx} ${cy}) scale(${w.sx} ${w.sy}) translate(${-w.c.cx} ${-w.c.cy})`
}

// ---- image loading ---------------------------------------------------------
const cache = new Map() // src -> Promise<{ data, skin, ref }>

function loadSource(src, model) {
  if (!cache.has(src)) {
    cache.set(
      src,
      new Promise((resolve, reject) => {
        const img = new Image()
        img.onload = () => {
          const cv = document.createElement('canvas')
          cv.width = cv.height = WORK
          const ctx = cv.getContext('2d', { willReadFrequently: true })
          ctx.drawImage(img, 0, 0, WORK, WORK)
          const { data } = ctx.getImageData(0, 0, WORK, WORK)
          resolve({ data, skin: skinMask(data, model), lips: lipMask(model), ref: refColor(data, model) })
        }
        img.onerror = reject
        img.src = src
      }),
    )
  }
  return cache.get(src)
}

// Soft ellipse membership: 1 inside, fading to 0 across `edge` (fraction of radius).
function ell(x, y, e, edge = 0.08) {
  const t = Math.sqrt(((x - e.cx) / e.rx) ** 2 + ((y - e.cy) / e.ry) ** 2)
  return Math.min(1, Math.max(0, (1 - t) / edge))
}

/**
 * 0..1 weight of where the skin tone is applied.
 * Skin (including shine) is slightly warm; the grey background, white headband,
 * T-shirt and eye whites are neutral, so a lenient warmth test separates them.
 * The mask is box-blurred so the tone change has no hard edges, and the eyes
 * are cut out.
 */
function skinMask(d, model) {
  const N = WORK * WORK
  let m = new Float32Array(N)
  for (let p = 0, i = 0; p < N; p++, i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2]
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b
    const lum = 0.299 * r + 0.587 * g + 0.114 * b
    const warm = Math.min(1, Math.max(0, (cr - 129.5) / 3))
    const notDark = Math.min(1, Math.max(0, (lum - 60) / 40)) // leave hair/pupils alone
    m[p] = warm * notDark
  }
  m = boxBlur(m, 2)
  const eyes = model.landmarks.eyes.map((e) => ({ cx: e.cx * K, cy: e.cy * K, rx: e.rx * K * 0.85, ry: e.ry * K * 0.75 }))
  for (const e of eyes) {
    const x0 = Math.max(0, (e.cx - e.rx) | 0), x1 = Math.min(WORK - 1, Math.ceil(e.cx + e.rx))
    const y0 = Math.max(0, (e.cy - e.ry) | 0), y1 = Math.min(WORK - 1, Math.ceil(e.cy + e.ry))
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) m[y * WORK + x] *= 1 - ell(x, y, e, 0.5)
  }
  return m
}

/** 1 on the lips (soft edge), used to keep foundation off them. */
function lipMask(model) {
  const m = new Float32Array(WORK * WORK)
  const l = model.landmarks.lips
  const e = { cx: l.cx * K, cy: l.cy * K, rx: l.rx * K * 1.02, ry: l.ry * K * 1.05 }
  for (let y = Math.max(0, (e.cy - e.ry) | 0); y <= Math.min(WORK - 1, e.cy + e.ry); y++)
    for (let x = Math.max(0, (e.cx - e.rx) | 0); x <= Math.min(WORK - 1, e.cx + e.rx); x++)
      m[y * WORK + x] = ell(x, y, e, 0.35)
  return m
}

function boxBlur(src, r) {
  const W = WORK, tmp = new Float32Array(src.length), out = new Float32Array(src.length)
  const n = 2 * r + 1
  for (let y = 0; y < W; y++) {
    let acc = 0
    for (let x = -r; x <= r; x++) acc += src[y * W + Math.min(W - 1, Math.max(0, x))]
    for (let x = 0; x < W; x++) {
      tmp[y * W + x] = acc / n
      acc += src[y * W + Math.min(W - 1, x + r + 1)] - src[y * W + Math.max(0, x - r)]
    }
  }
  for (let x = 0; x < W; x++) {
    let acc = 0
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(W - 1, Math.max(0, y)) * W + x]
    for (let y = 0; y < W; y++) {
      out[y * W + x] = acc / n
      acc += tmp[Math.min(W - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x]
    }
  }
  return out
}

/** Average skin colour sampled from both cheeks. */
function refColor(d, model) {
  let r = 0, g = 0, b = 0, n = 0
  for (const c of model.landmarks.cheeks) {
    const x0 = Math.round((c.cx - 25) * K), x1 = Math.round((c.cx + 25) * K)
    const y0 = Math.round((c.cy - 20) * K), y1 = Math.round((c.cy + 20) * K)
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const i = (y * WORK + x) * 4
        r += d[i]; g += d[i + 1]; b += d[i + 2]; n++
      }
  }
  return [r / n, g / n, b / n]
}

function hexRgb(h) {
  const v = parseInt(h.slice(1), 16)
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255]
}

// ---- render ----------------------------------------------------------------
function render(src, face, model, out, foundation) {
  const { data, skin, lips, ref } = src
  const W = WORK

  // 1. skin tone, then foundation / cushion on top (both on the source, before warping)
  let base = data
  const skinRef = face.skinCustom ? hexRgb(skinColor(face.skinBase, face.skinShade)) : ref
  const r1 = face.skinCustom ? skinRef.map((t, i) => t / ref[i]) : null
  const r2 = foundation ? hexRgb(foundation.color).map((t, i) => t / skinRef[i]) : null
  const fw = foundation ? Math.min(1, foundation.intensity) * 0.85 : 0
  if (r1 || r2) {
    base = new Uint8ClampedArray(data.length)
    for (let p = 0, i = 0; p < skin.length; p++, i += 4) {
      const w = skin[p]
      for (let c = 0; c < 3; c++) {
        let k = 1
        if (r1) k *= 1 + w * (r1[c] - 1)
        if (r2) k *= 1 + w * fw * (1 - lips[p]) * (r2[c] - 1)
        base[i + c] = data[i + c] * k
      }
      base[i + 3] = 255
    }
  }

  // 2. feature warps (inverse mapping with bilinear sampling)
  const dst = out.data
  dst.set(base)
  const warps = featureWarps(model, face)
    .filter((w) => w.sx !== 1 || w.sy !== 1 || w.ox || w.oy)
    .map((w) => ({
      cx: w.c.cx * K, cy: w.c.cy * K,
      ox: w.ox * K, oy: w.oy * K,
      Rx: w.rx * K * 1.8, Ry: w.ry * K * 2.0,
      kx: 1 - 1 / w.sx, ky: 1 - 1 / w.sy,
    }))
  if (!warps.length) return

  // bounding box of all influence regions
  let x0 = W, y0 = W, x1 = 0, y1 = 0
  for (const w of warps) {
    x0 = Math.min(x0, w.cx + Math.min(0, w.ox) - w.Rx)
    x1 = Math.max(x1, w.cx + Math.max(0, w.ox) + w.Rx)
    y0 = Math.min(y0, w.cy + Math.min(0, w.oy) - w.Ry)
    y1 = Math.max(y1, w.cy + Math.max(0, w.oy) + w.Ry)
  }
  x0 = Math.max(0, x0 | 0); y0 = Math.max(0, y0 | 0)
  x1 = Math.min(W - 1, Math.ceil(x1)); y1 = Math.min(W - 1, Math.ceil(y1))

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      let qx = x, qy = y, touched = false
      for (const w of warps) {
        const dx = x - (w.cx + w.ox), dy = y - (w.cy + w.oy)
        const t2 = (dx / w.Rx) ** 2 + (dy / w.Ry) ** 2
        if (t2 >= 1) continue
        const f = (1 - t2) ** 2
        qx -= w.ox * f + dx * f * w.kx
        qy -= w.oy * f + dy * f * w.ky
        touched = true
      }
      if (!touched) continue
      // bilinear sample from base
      const fx = Math.min(W - 1.001, Math.max(0, qx)), fy = Math.min(W - 1.001, Math.max(0, qy))
      const ix = fx | 0, iy = fy | 0, ax = fx - ix, ay = fy - iy
      const i00 = (iy * W + ix) * 4, i10 = i00 + 4, i01 = i00 + W * 4, i11 = i01 + 4
      const o = (y * W + x) * 4
      for (let ch = 0; ch < 3; ch++) {
        const top = base[i00 + ch] + (base[i10 + ch] - base[i00 + ch]) * ax
        const bot = base[i01 + ch] + (base[i11 + ch] - base[i01 + ch]) * ax
        dst[o + ch] = top + (bot - top) * ay
      }
    }
  }
}

export function isDefaultFace(face) {
  if (!face || face.skinCustom) return false
  return ['eyes', 'brows', 'nose', 'lips'].every((k) => Object.values(face[k] || {}).every((v) => !v))
}

/**
 * Returns an image URL of the model photo with the face customization applied.
 * Falls back to the original photo while rendering (or if nothing is changed).
 */
export function useFaceImage(gender, face, foundation) {
  const model = PHOTO_MODELS[gender] || PHOTO_MODELS.female
  const [url, setUrl] = useState(model.src)
  const urlRef = useRef(null)
  const key = JSON.stringify([face || null, foundation || null])

  useEffect(() => {
    if (!foundation && (!face || isDefaultFace(face))) {
      setUrl(model.src)
      return
    }
    let cancelled = false
    const raf = requestAnimationFrame(async () => {
      const src = await loadSource(model.src, model)
      if (cancelled) return
      const cv = document.createElement('canvas')
      cv.width = cv.height = WORK
      const ctx = cv.getContext('2d')
      const out = ctx.createImageData(WORK, WORK)
      render(src, face || DEFAULT_FACE, model, out, foundation)
      ctx.putImageData(out, 0, 0)
      cv.toBlob(
        (blob) => {
          if (cancelled || !blob) return
          const next = URL.createObjectURL(blob)
          if (urlRef.current) URL.revokeObjectURL(urlRef.current)
          urlRef.current = next
          setUrl(next)
        },
        'image/jpeg',
        0.95,
      )
    })
    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gender, key])

  useEffect(() => () => urlRef.current && URL.revokeObjectURL(urlRef.current), [])
  return url
}
