import { useId } from 'react'
import { DEFAULT_FACE, PHOTO_MODELS } from '../data.js'
import { featureWarps, overlayTransform, useFaceImage } from '../faceWarp.js'

/**
 * AI model photo (optionally customized with `face`) with makeup drawn as
 * stacked SVG layers on top. Layer order (bottom → top): eyeshadow, blush, lip.
 */
export default function PhotoModel({ gender = 'female', face, makeup = {}, highlight, className = '' }) {
  const m = PHOTO_MODELS[gender] || PHOTO_MODELS.female
  const href = useFaceImage(gender, face)
  const uid = useId().replace(/:/g, '')
  const { eye, blush, lip } = makeup
  const L = m.landmarks

  // Make overlays follow the warped features.
  const warps = featureWarps(m, face || DEFAULT_FACE)
  const eyeW = warps.slice(0, 2)
  const lipW = warps[warps.length - 1]
  // Outline of the detected feature currently being edited.
  const hl = { eyes: warps.slice(0, 2), brows: warps.slice(2, 4), nose: [warps[4]], lips: [lipW] }[highlight] || []

  return (
    <svg className={'photo-model ' + className} viewBox={m.view} preserveAspectRatio="xMidYMid slice" role="img" aria-label="AI model">
      <defs>
        <filter id={`e${uid}`} x="-50%" y="-80%" width="200%" height="260%">
          <feGaussianBlur stdDeviation="12" />
        </filter>
        <filter id={`c${uid}`} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="34" />
        </filter>
        <filter id={`l${uid}`} x="-20%" y="-40%" width="140%" height="180%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
      </defs>

      <image href={href} x="0" y="0" width="1254" height="1254" />

      {eye && (
        <g className="mk-layer" style={{ mixBlendMode: 'multiply' }} opacity={eye.intensity * 0.6} filter={`url(#e${uid})`}>
          {L.eyes.map((e, i) => (
            <ellipse
              key={i}
              transform={overlayTransform(eyeW[i])}
              cx={e.cx}
              cy={e.cy - e.ry * 0.9}
              rx={e.rx * 1.05}
              ry={e.ry * 0.8}
              fill={eye.color}
            />
          ))}
        </g>
      )}

      {blush && (
        <g className="mk-layer" style={{ mixBlendMode: 'multiply' }} opacity={blush.intensity * 0.55} filter={`url(#c${uid})`}>
          {L.cheeks.map((c, i) => (
            <ellipse key={i} cx={c.cx} cy={c.cy} rx={c.rx} ry={c.ry} fill={blush.color} />
          ))}
        </g>
      )}

      {lip && (
        <g className="mk-layer" transform={overlayTransform(lipW)}>
          {/* blend mode sits on the filtered group so it multiplies with the photo */}
          <g style={{ mixBlendMode: 'multiply' }} opacity={lip.intensity * 0.85} filter={`url(#l${uid})`}>
            <path d={m.lipPath} fill={lip.color} />
          </g>
          <g opacity={lip.intensity * 0.15} filter={`url(#l${uid})`}>
            <path d={m.lipPath} fill={lip.color} />
          </g>
        </g>
      )}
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
