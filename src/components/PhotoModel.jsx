import { PHOTO_MODELS } from '../data.js'

/**
 * AI model photo with makeup drawn as stacked SVG layers on top.
 * Layer order (bottom → top): eyeshadow, blush, lip.
 */
export default function PhotoModel({ gender = 'female', makeup = {}, className = '' }) {
  const m = PHOTO_MODELS[gender] || PHOTO_MODELS.female
  const { eye, blush, lip } = makeup

  return (
    <svg className={'photo-model ' + className} viewBox={m.view} preserveAspectRatio="xMidYMid slice" role="img" aria-label="AI model">
      <defs>
        <filter id="pm-blur-eye" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <filter id="pm-blur-cheek" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="34" />
        </filter>
        <filter id="pm-blur-lip" x="-20%" y="-40%" width="140%" height="180%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
      </defs>

      <image href={m.src} x="0" y="0" width="1254" height="1254" />

      {eye && (
        <g className="mk-layer" style={{ mixBlendMode: 'multiply' }} opacity={eye.intensity * 0.6} filter="url(#pm-blur-eye)">
          {m.eyes.map((e, i) => (
            <ellipse key={i} cx={e.cx} cy={e.cy - 18} rx={e.rx} ry={e.ry} fill={eye.color} />
          ))}
        </g>
      )}

      {blush && (
        <g className="mk-layer" style={{ mixBlendMode: 'multiply' }} opacity={blush.intensity * 0.55} filter="url(#pm-blur-cheek)">
          {m.cheeks.map((c, i) => (
            <ellipse key={i} cx={c.cx} cy={c.cy} rx={c.rx} ry={c.ry} fill={blush.color} />
          ))}
        </g>
      )}

      {lip && (
        <g className="mk-layer" filter="url(#pm-blur-lip)">
          <path d={m.lips} fill={lip.color} style={{ mixBlendMode: 'multiply' }} opacity={lip.intensity * 0.75} />
          <path d={m.lips} fill={lip.color} opacity={lip.intensity * 0.12} />
        </g>
      )}
    </svg>
  )
}
