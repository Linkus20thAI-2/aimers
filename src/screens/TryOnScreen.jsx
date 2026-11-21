import { useState } from 'react'
import TopBar from '../components/TopBar.jsx'
import ModelFace from '../components/ModelFace.jsx'
import { useCamera } from './CameraScreen.jsx'

export default function TryOnScreen({ t, profile, product, onBack }) {
  const [mode, setMode] = useState('model')
  const [shadeIdx, setShadeIdx] = useState(0)
  const [intensity, setIntensity] = useState(70)
  const shade = product.shades[shadeIdx]
  const makeup = { [product.category]: shade.color, intensity: intensity / 100 }

  return (
    <div className="screen tryon">
      <TopBar title={t('tryOnTitle')} onBack={onBack} />

      <div className="segmented">
        <button className={mode === 'model' ? 'on' : ''} onClick={() => setMode('model')}>
          🧑‍🎨 {t('model')}
        </button>
        <button className={mode === 'face' ? 'on' : ''} onClick={() => setMode('face')}>
          🤳 {t('myFace')}
        </button>
      </div>

      <div className="tryon-stage">
        {mode === 'model' ? (
          <div className="model-stage">
            <ModelFace face={profile.face} makeup={makeup} size={230} />
          </div>
        ) : (
          <LiveFace t={t} category={product.category} color={shade.color} intensity={intensity / 100} />
        )}
      </div>

      <div className="card tryon-panel">
        <div className="row between">
          <strong className="product-name small-name">{product.name}</strong>
          <span className="muted small">{t('cat.' + product.category)}</span>
        </div>
        <p className="label">{t('shade')} · {shade.name}</p>
        <div className="shade-row">
          {product.shades.map((s, i) => (
            <button
              key={s.name}
              className={'shade-dot big' + (i === shadeIdx ? ' active' : '')}
              style={{ background: s.color }}
              onClick={() => setShadeIdx(i)}
              aria-label={s.name}
            />
          ))}
        </div>
        <p className="label">{t('intensity')} · {intensity}%</p>
        <input
          type="range"
          min="10"
          max="100"
          value={intensity}
          onChange={(e) => setIntensity(+e.target.value)}
          className="range"
          style={{ '--fill': `${intensity}%` }}
        />
      </div>
    </div>
  )
}

function LiveFace({ t, category, color, intensity }) {
  const { videoRef, error } = useCamera('user')
  return (
    <div className="live-face">
      <video ref={videoRef} playsInline muted className="mirror" />
      {error && <div className="vf-placeholder vf-error">{t('cameraDenied')}</div>}
      {/* Approximate placement guide until real face-landmark AR is wired in. */}
      <div className="face-guide">
        {category === 'lip' && <span className="ov lip" style={{ background: color, opacity: intensity * 0.6 }} />}
        {category === 'blush' && (
          <>
            <span className="ov cheek l" style={{ background: color, opacity: intensity * 0.5 }} />
            <span className="ov cheek r" style={{ background: color, opacity: intensity * 0.5 }} />
          </>
        )}
        {category === 'eye' && (
          <>
            <span className="ov lid l" style={{ background: color, opacity: intensity * 0.5 }} />
            <span className="ov lid r" style={{ background: color, opacity: intensity * 0.5 }} />
          </>
        )}
      </div>
      <p className="vf-hint">{t('faceNote')}</p>
    </div>
  )
}
