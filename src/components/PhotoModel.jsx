import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { DEFAULT_FACE, PHOTO_MODELS, eyeOpening, eyeshadowArea, smoothPath } from '../data.js'
import { paintLips } from '../lipPaint.js'
import { featureWarps, overlayTransform, useFaceImage } from '../faceWarp.js'

/**
 * AI model photo (optionally customized with `face`) with makeup drawn as
 * stacked SVG layers on top, using shapes traced on the photo.
 * Layer order (bottom → top): eyeshadow, blush, lip.
 */
export default function PhotoModel({ gender = 'female', face, makeup = {}, highlight, onPaint, className = '' }) {
  const m = PHOTO_MODELS[gender] || PHOTO_MODELS.female
  const href = useFaceImage(gender, face, makeup.base)
  const svgRef = useRef(null)
  const drawing = useRef(false)

  // Concealer painting: pointer position → photo pixel coordinates.
  const toPhoto = (e) => {
    const svg = svgRef.current
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const q = pt.matrixTransform(svg.getScreenCTM().inverse())
    return [Math.round(q.x), Math.round(q.y)]
  }
  const paintHandlers = onPaint
    ? {
        onPointerDown: (e) => {
          drawing.current = true
          e.currentTarget.setPointerCapture?.(e.pointerId)
          onPaint('start', toPhoto(e))
        },
        onPointerMove: (e) => drawing.current && onPaint('move', toPhoto(e)),
        onPointerUp: () => {
          drawing.current = false
          onPaint('end')
        },
        onPointerCancel: () => {
          drawing.current = false
          onPaint('end')
        },
      }
    : {}
  const uid = useId().replace(/:/g, '')
  const { eye, blush, lip, concealer } = makeup
  const L = m.landmarks

  const shapes = useMemo(
    () => ({
      lip: smoothPath(m.lipOutline),
      eyes: m.eyeShapes.map((e) => ({ open: smoothPath(eyeOpening(e)), shadow: smoothPath(eyeshadowArea(e)) })),
      // 윤기 하이라이트 자리: 입술 외곽 상자 기준 아랫입술 가운데
      lipShine: (() => {
        const xs = m.lipOutline.map((p) => p[0])
        const ys = m.lipOutline.map((p) => p[1])
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
        const w = x1 - x0, h = y1 - y0
        return {
          lower: { cx: (x0 + x1) / 2, cy: y0 + h * 0.7, rx: w * 0.13, ry: h * 0.045 },
          upper: { cx: (x0 + x1) / 2, cy: y0 + h * 0.24, rx: w * 0.06, ry: h * 0.025 },
        }
      })(),
    }),
    [m],
  )

  // Make overlays follow the warped features.
  const warps = featureWarps(m, face || DEFAULT_FACE)
  const eyeW = warps.slice(0, 2)
  const lipW = warps[warps.length - 1]
  // Outline of the detected feature currently being edited.
  const lipImg = useLipImage(href, m, lipW, lip)
  const hl = { eyes: warps.slice(0, 2), brows: warps.slice(2, 4), nose: [warps[4]], lips: [lipW] }[highlight] || []

  return (
    <svg
      ref={svgRef}
      className={'photo-model ' + className + (onPaint ? ' painting' : '')}
      viewBox={m.view}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="AI model"
      {...paintHandlers}
    >
      <defs>
        <filter id={`e${uid}`} x="-30%" y="-60%" width="160%" height="220%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id={`c${uid}`} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="30" />
        </filter>
        <filter id={`l${uid}`} x="-10%" y="-20%" width="120%" height="140%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        <filter id={`k${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <filter id={`m${uid}`}>
          <feGaussianBlur stdDeviation="1.5" />
        </filter>
        <clipPath id={`lc${uid}`}>
          <path d={shapes.lip} />
        </clipPath>
        {/* keeps eyeshadow off the eyeball */}
        {shapes.eyes.map((s, i) => (
          <mask key={i} id={`em${uid}${i}`} maskUnits="userSpaceOnUse" x="0" y="0" width="1254" height="1254">
            <rect x="0" y="0" width="1254" height="1254" fill="#fff" />
            <path d={s.open} fill="#000" filter={`url(#m${uid})`} />
          </mask>
        ))}
      </defs>

      <image href={href} x="0" y="0" width="1254" height="1254" />

      {concealer && concealer.strokes.length > 0 && (
        <g className="mk-layer" opacity={concealer.intensity * 0.8} filter={`url(#k${uid})`}>
          {concealer.strokes.map((st, i) => (
            <path
              key={i}
              d={st.pts.length === 1 ? `M${st.pts[0][0]} ${st.pts[0][1]}h0.1` : 'M' + st.pts.map((q) => q.join(' ')).join(' L')}
              fill="none"
              stroke={concealer.color}
              strokeWidth={st.size}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </g>
      )}

      {eye &&
        shapes.eyes.map((s, i) => (
          <g key={'eye' + i} className="mk-layer" transform={overlayTransform(eyeW[i])}>
            <g mask={`url(#em${uid}${i})`}>
              <g style={{ mixBlendMode: 'multiply' }} opacity={eye.intensity * 0.75} filter={`url(#e${uid})`}>
                <path d={s.shadow} fill={eye.color} />
              </g>
            </g>
          </g>
        ))}

      {blush && (
        <g className="mk-layer" style={{ mixBlendMode: 'multiply' }} opacity={blush.intensity * 0.5} filter={`url(#c${uid})`}>
          {L.cheeks.map((c, i) => {
            const p = blush.pos || { x: 0, y: 0, size: 100 }
            const side = c.cx < L.cheeks[1 - i]?.cx ? -1 : 1 // 바깥쪽 = 얼굴 중심에서 멀어지는 방향
            const k = p.size / 100
            return (
              <ellipse key={i} cx={c.cx + side * p.x} cy={c.cy + p.y} rx={c.rx * 0.9 * k} ry={c.ry * 0.75 * k} fill={blush.color} />
            )
          })}
        </g>
      )}

      {lipImg && <image href={lipImg.url} x={lipImg.x} y={lipImg.y} width={lipImg.w} height={lipImg.h} />}

      {hl.map((w, i) => (
        <ellipse
          key={'hl' + i}
          className="feature-outline"
          cx={w.c.cx + w.ox}
          cy={w.c.cy + w.oy}
          rx={w.rx * w.sx * 1.15}
          ry={w.ry * w.sy * 1.3}
        />
      ))}
    </svg>
  )
}


// ---- 립(사진 모델): 사진 픽셀에 직접 칠한 입술 조각 이미지를 만들어 얹어요 ----
const imgCache = new Map()
function loadImg(src) {
  if (!imgCache.has(src)) {
    imgCache.set(
      src,
      new Promise((resolve, reject) => {
        const im = new Image()
        im.onload = () => resolve(im)
        im.onerror = reject
        im.src = src
      }),
    )
  }
  return imgCache.get(src)
}

function useLipImage(href, m, lipW, lip) {
  const [out, setOut] = useState(null)
  const key = lip ? [href, lip.color, lip.intensity, lip.finish, lipW.ox, lipW.oy, lipW.sx, lipW.sy].join('|') : ''
  useEffect(() => {
    if (!lip) {
      setOut(null)
      return
    }
    let alive = true
    loadImg(href)
      .then((im) => {
        if (!alive) return
        const size = 1254
        const cv = document.createElement('canvas')
        cv.width = cv.height = size
        const ctx = cv.getContext('2d', { willReadFrequently: true })
        ctx.drawImage(im, 0, 0, size, size)
        // 얼굴 조절(입술 크기·위치)에 맞춰 입술선도 같이 옮겨요
        const cx = lipW.c.cx + lipW.ox
        const cy = lipW.c.cy + lipW.oy
        const outer = m.lipOutline.map(([x, y]) => ({ x: cx + (x - lipW.c.cx) * lipW.sx, y: cy + (y - lipW.c.cy) * lipW.sy }))
        paintLips(ctx, outer, [], lip)
        const xs = outer.map((p) => p.x)
        const ys = outer.map((p) => p.y)
        const pad = 24
        const x = Math.max(0, Math.floor(Math.min(...xs)) - pad)
        const y = Math.max(0, Math.floor(Math.min(...ys)) - pad)
        const w = Math.min(size, Math.ceil(Math.max(...xs)) + pad) - x
        const h = Math.min(size, Math.ceil(Math.max(...ys)) + pad) - y
        const piece = document.createElement('canvas')
        piece.width = w
        piece.height = h
        piece.getContext('2d').drawImage(cv, x, y, w, h, 0, 0, w, h)
        setOut({ url: piece.toDataURL('image/png'), x, y, w, h })
      })
      .catch(() => alive && setOut(null))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return lip ? out : null
}
