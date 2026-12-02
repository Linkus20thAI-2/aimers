import { useId, useMemo, useRef } from 'react'
import { DEFAULT_FACE, LIP_FINISHES, PHOTO_MODELS, eyeOpening, smoothPath } from '../data.js'
import { featureWarps, overlayTransform, useFaceImage } from '../faceWarp.js'
import { strokeDabs } from '../brush.js'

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
  const { eyePaint, blush, lip, concealer } = makeup
  const L = m.landmarks

  const shapes = useMemo(
    () => ({
      lip: smoothPath(m.lipOutline),
      eyes: m.eyeShapes.map((e) => ({ open: smoothPath(eyeOpening(e)) })),
      // 윤기 하이라이트 자리: 입술 외곽 상자 기준 아랫입술 가운데
      lipShine: (() => {
        const xs = m.lipOutline.map((p) => p[0])
        const ys = m.lipOutline.map((p) => p[1])
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
        const w = x1 - x0, h = y1 - y0
        return {
          lower: { cx: (x0 + x1) / 2, cy: y0 + h * 0.7, rx: w * 0.2, ry: h * 0.12 },
          upper: { cx: (x0 + x1) / 2, cy: y0 + h * 0.24, rx: w * 0.09, ry: h * 0.06 },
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
        {/* 아이섀도: 쌍꺼풀 안쪽만 칠하니 조금만 흐리게(위로 번지지 않게) */}
        <filter id={`es${uid}`} x="-30%" y="-60%" width="160%" height="220%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <filter id={`e${uid}`} x="-30%" y="-60%" width="160%" height="220%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id={`c${uid}`} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="30" />
        </filter>
        {/* 립 빛: 가운데만 밝고 가장자리로 갈수록 투명한 타원 */}
        <radialGradient id={`sg${uid}`}>
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <filter id={`l${uid}`} x="-10%" y="-20%" width="120%" height="140%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        {/* 립 가장자리 그라데이션: 입술 모양을 크게 흐려서 가운데는 진하고 가장자리로 갈수록 투명하게 */}
        <filter id={`lg${uid}`} x="-30%" y="-60%" width="160%" height="220%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <mask id={`lm${uid}`} maskUnits="userSpaceOnUse" x="0" y="0" width="1254" height="1254">
          <path d={shapes.lip} fill="#fff" filter={`url(#lg${uid})`} />
        </mask>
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
          {paintSVG(concealer.strokes, concealer.color, `cp${uid}`)}
        </g>
      )}

      {/* 아이섀도: 브러시로 칠한 자국(붓처럼 시작·끝 가늘게) — 피부와 곱해서 자연스럽게, 지우개 지원 */}
      {eyePaint && eyePaint.strokes.length > 0 && (
        <g className="mk-layer" style={{ mixBlendMode: 'multiply' }} opacity={eyePaint.intensity} filter={`url(#es${uid})`}>
          {paintSVG(eyePaint.strokes, eyePaint.color, `ep${uid}`)}
        </g>
      )}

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

      {lip && (() => {
        const f = LIP_FINISHES[lip.finish] || LIP_FINISHES.satin
        const a = lip.intensity
        const blend = [
          ['normal', f.cover],
          ['color', f.color],
          ['multiply', f.stain],
        ]
        return (
          <g className="mk-layer" transform={overlayTransform(lipW)}>
            {/* blend mode sits on the filtered group so it mixes with the photo */}
            {blend.map(([mode, k]) =>
              k ? (
                <g key={mode} style={{ mixBlendMode: mode }} opacity={Math.min(1, a * k)} filter={`url(#l${uid})`} mask={`url(#lm${uid})`}>
                  <path d={shapes.lip} fill={lip.color} />
                </g>
              ) : null,
            )}
            {f.shine > 0 && (
              <g clipPath={`url(#lc${uid})`}>
                {/* ① 촉촉한 윤기 */}
                <g style={{ mixBlendMode: 'soft-light' }} opacity={Math.min(1, f.shine * Math.min(1, a + 0.3) * 1.2)} filter={`url(#l${uid})`} mask={`url(#lm${uid})`}>
                  <path d={shapes.lip} fill={lip.color} />
                </g>
                {/* ② 반사광 */}
                <g style={{ mixBlendMode: 'screen' }}>
                  <ellipse {...shapes.lipShine.lower} fill={`url(#sg${uid})`} opacity={Math.min(1, f.shine * Math.min(1, a + 0.3) * 0.55)} />
                  <ellipse {...shapes.lipShine.upper} fill={`url(#sg${uid})`} opacity={Math.min(1, f.shine * Math.min(1, a + 0.3) * 0.3)} />
                </g>
              </g>
            )}
          </g>
        )
      })()}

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


/**
 * 획들을 SVG로: 칠하기 획은 원(dab)들, 지우개 획은 그때까지 칠한 것에 마스크로 구멍을 내요(순서대로).
 */
function paintSVG(strokes, color, idPrefix) {
  let content = []
  strokes.forEach((st, i) => {
    const dabs = strokeDabs(st)
    if (st.erase) {
      const id = `${idPrefix}m${i}`
      content = [
        <g key={'e' + i}>
          <defs>
            <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="1254" height="1254">
              <rect x="0" y="0" width="1254" height="1254" fill="#fff" />
              {dabs.map((d, k) => (
                <circle key={k} cx={d.x} cy={d.y} r={d.r} fill="#000" />
              ))}
            </mask>
          </defs>
          <g mask={`url(#${id})`}>{content}</g>
        </g>,
      ]
    } else {
      content.push(
        <g key={'s' + i} fill={color}>
          {dabs.map((d, k) => (
            <circle key={k} cx={d.x} cy={d.y} r={d.r} />
          ))}
        </g>,
      )
    }
  })
  return content
}
