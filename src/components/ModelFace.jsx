import { skinColor, darken, mix } from '../data.js'

const HAIR = '#3b2a22'

function Eye({ x, shape, flip }) {
  const s = flip ? -1 : 1
  const y = 120
  if (shape === 'round') {
    return (
      <g>
        <ellipse cx={x} cy={y} rx="11" ry="8" fill="#fff" />
        <circle cx={x} cy={y + 0.5} r="5.5" fill="#3a2a22" />
        <circle cx={x + 1.8} cy={y - 1.5} r="1.6" fill="#fff" />
        <path d={`M${x - 12} ${y - 2} Q${x} ${y - 13} ${x + 12} ${y - 2}`} stroke="#2a1d17" strokeWidth="2" fill="none" />
      </g>
    )
  }
  if (shape === 'monolid') {
    return (
      <g>
        <path d={`M${x - 12} ${y} Q${x} ${y - 6} ${x + 12} ${y} Q${x} ${y + 5} ${x - 12} ${y}Z`} fill="#fff" />
        <circle cx={x} cy={y} r="4" fill="#3a2a22" />
        <path d={`M${x - 13} ${y} Q${x} ${y - 7} ${x + 13} ${y - 1}`} stroke="#2a1d17" strokeWidth="2.2" fill="none" />
      </g>
    )
  }
  if (shape === 'droopy') {
    const outer = x + 12 * s
    const inner = x - 12 * s
    return (
      <g>
        <path d={`M${inner} ${y - 1} Q${x} ${y - 10} ${outer} ${y + 3} Q${x} ${y + 7} ${inner} ${y - 1}Z`} fill="#fff" />
        <circle cx={x} cy={y} r="4.8" fill="#3a2a22" />
        <circle cx={x + 1.5} cy={y - 1.5} r="1.3" fill="#fff" />
        <path d={`M${inner} ${y - 1} Q${x} ${y - 11} ${outer} ${y + 3}`} stroke="#2a1d17" strokeWidth="2" fill="none" />
      </g>
    )
  }
  // almond
  const outer = x + 12 * s
  const inner = x - 12 * s
  return (
    <g>
      <path d={`M${inner} ${y + 1} Q${x} ${y - 9} ${outer} ${y - 2} Q${x} ${y + 7} ${inner} ${y + 1}Z`} fill="#fff" />
      <circle cx={x} cy={y} r="4.8" fill="#3a2a22" />
      <circle cx={x + 1.5} cy={y - 1.5} r="1.3" fill="#fff" />
      <path d={`M${inner} ${y + 1} Q${x} ${y - 10} ${outer + 1 * s} ${y - 3}`} stroke="#2a1d17" strokeWidth="2" fill="none" />
    </g>
  )
}

function Brow({ x, shape, flip }) {
  const s = flip ? -1 : 1
  const y = 101
  const inner = x - 13 * s
  const outer = x + 13 * s
  const d =
    shape === 'arched'
      ? `M${inner} ${y + 3} Q${x + 2 * s} ${y - 8} ${outer} ${y + 2}`
      : shape === 'soft'
        ? `M${inner} ${y + 2} Q${x} ${y - 3} ${outer} ${y + 3}`
        : `M${inner} ${y} L${outer} ${y + 0.5}`
  return <path d={d} stroke={HAIR} strokeWidth="4" strokeLinecap="round" fill="none" />
}

function Nose({ shape, skin }) {
  const c = darken(skin, 0.22)
  if (shape === 'wide')
    return <path d="M100 124 L97 146 M88 148 Q93 154 100 151 Q107 154 112 148" stroke={c} strokeWidth="2" fill="none" strokeLinecap="round" />
  if (shape === 'narrow')
    return <path d="M100 120 L99 147 M94 149 Q100 152 106 149" stroke={c} strokeWidth="2" fill="none" strokeLinecap="round" />
  return <path d="M100 130 L98 145 M95 148 Q100 151 105 148" stroke={c} strokeWidth="1.8" fill="none" strokeLinecap="round" />
}

function lipPaths(shape) {
  if (shape === 'thin')
    return {
      upper: 'M84 168 Q92 163 100 166 Q108 163 116 168 Q100 170 84 168Z',
      lower: 'M84 168 Q100 170 116 168 Q108 175 100 175 Q92 175 84 168Z',
    }
  if (shape === 'heart')
    return {
      upper: 'M86 168 Q91 158 100 164 Q109 158 114 168 Q100 170 86 168Z',
      lower: 'M86 168 Q100 170 114 168 Q107 180 100 180 Q93 180 86 168Z',
    }
  return {
    upper: 'M82 168 Q91 159 100 164 Q109 159 118 168 Q100 171 82 168Z',
    lower: 'M82 168 Q100 171 118 168 Q110 182 100 182 Q90 182 82 168Z',
  }
}

export default function ModelFace({ face, makeup = {}, size = 220 }) {
  const skin = skinColor(face.skinBase, face.skinShade)
  const shadow = darken(skin, 0.12)
  const naturalLip = mix(skin, '#b5546a', 0.45)
  const { lip, blush, eye } = makeup
  const lips = lipPaths(face.lips)
  const lipColor = lip ? mix(naturalLip, lip.color, Math.min(1, lip.intensity + 0.15)) : naturalLip

  return (
    <svg viewBox="0 0 200 240" width={size} height={size * 1.2} role="img" aria-label="model face">
      {/* hair back */}
      {face.hair === 'long' && <path d="M34 120 Q30 40 100 36 Q170 40 166 120 L172 232 L28 232Z" fill={HAIR} />}
      {face.hair === 'bun' && <circle cx="100" cy="34" r="22" fill={HAIR} />}

      {/* neck & shoulders */}
      <path d="M80 190 L80 214 Q100 222 120 214 L120 190Z" fill={shadow} />
      <path d="M40 240 Q46 214 80 210 Q100 218 120 210 Q154 214 160 240Z" fill="#bfe6f7" />

      {/* ears */}
      <ellipse cx="38" cy="128" rx="8" ry="13" fill={shadow} />
      <ellipse cx="162" cy="128" rx="8" ry="13" fill={shadow} />

      {/* face */}
      <path d="M38 118 Q38 52 100 50 Q162 52 162 118 Q162 172 128 196 Q100 210 72 196 Q38 172 38 118Z" fill={skin} />

      {/* eyeshadow */}
      {eye && (
        <g opacity={eye.intensity * 0.7}>
          <ellipse cx="76" cy="113" rx="15" ry="7" fill={eye.color} />
          <ellipse cx="124" cy="113" rx="15" ry="7" fill={eye.color} />
        </g>
      )}

      {/* blush */}
      {blush && (
        <g opacity={blush.intensity * 0.55}>
          <ellipse cx="66" cy="150" rx="15" ry="9" fill={blush.color} filter="url(#soft)" />
          <ellipse cx="134" cy="150" rx="15" ry="9" fill={blush.color} filter="url(#soft)" />
        </g>
      )}
      <defs>
        <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>

      <Brow x={76} shape={face.eyebrows} flip />
      <Brow x={124} shape={face.eyebrows} />
      <Eye x={76} shape={face.eyes} flip />
      <Eye x={124} shape={face.eyes} />
      <Nose shape={face.nose} skin={skin} />

      {/* lips */}
      <path d={lips.upper} fill={darken(lipColor, 0.08)} />
      <path d={lips.lower} fill={lipColor} />
      <path d="M94 175 Q100 177 106 175" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" fill="none" strokeLinecap="round" />

      {/* hair front */}
      {face.hair === 'short' && (
        <path d="M34 116 Q30 42 100 38 Q170 42 166 116 Q158 70 120 66 Q90 80 52 78 Q40 92 34 116Z" fill={HAIR} />
      )}
      {(face.hair === 'long' || face.hair === 'bun') && (
        <path d="M38 112 Q36 46 100 42 Q164 46 162 112 Q150 66 104 62 Q70 64 54 80 Q42 94 38 112Z" fill={HAIR} />
      )}
    </svg>
  )
}
