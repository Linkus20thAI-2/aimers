import { useState } from 'react'
import TopBar from '../components/TopBar.jsx'
import ModelFace from '../components/ModelFace.jsx'
import PhotoModel from '../components/PhotoModel.jsx'
import { useCamera } from './CameraScreen.jsx'
import { layersToMakeup, makeLayer, upsertLayer } from '../data.js'

export default function TryOnScreen({ t, profile, layers, setLayers, recent, focus, onBack }) {
  const [mode, setMode] = useState('model') // model | face
  const [modelKind, setModelKind] = useState('photo') // photo | avatar
  const [selected, setSelected] = useState(focus || layers[layers.length - 1]?.id)
  const [peek, setPeek] = useState(false)
  const [adding, setAdding] = useState(false)

  const gender = profile.gender || 'female'
  const makeup = peek ? {} : layersToMakeup(layers)
  const active = layers.find((l) => l.id === selected)

  const update = (id, patch) => setLayers((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)))
  const remove = (id) => {
    setLayers((ls) => ls.filter((l) => l.id !== id))
    if (selected === id) setSelected(layers.find((l) => l.id !== id)?.id)
  }
  const add = (product) => {
    const layer = makeLayer(product)
    setLayers((ls) => upsertLayer(ls, layer))
    setSelected(layer.id)
    setAdding(false)
  }
  const addable = recent.filter((p) => !layers.some((l) => l.product.id === p.id))

  const peekHandlers = {
    onPointerDown: () => setPeek(true),
    onPointerUp: () => setPeek(false),
    onPointerLeave: () => setPeek(false),
  }

  return (
    <div className="screen tryon">
      <TopBar title={t('tryOnTitle')} onBack={onBack} />

      <div className="segmented">
        <button className={mode === 'model' ? 'on' : ''} onClick={() => setMode('model')}>
          {t('model')}
        </button>
        <button className={mode === 'face' ? 'on' : ''} onClick={() => setMode('face')}>
          {t('myFace')}
        </button>
      </div>

      <div className="tryon-stage">
        {mode === 'model' ? (
          modelKind === 'photo' ? (
            <PhotoModel gender={gender} makeup={makeup} />
          ) : (
            <div className="model-stage">
              <ModelFace face={profile.face} makeup={makeup} size={230} />
            </div>
          )
        ) : (
          <LiveFace t={t} makeup={makeup} />
        )}

        {mode === 'model' && (
          <div className="model-switch">
            <button className={modelKind === 'photo' ? 'on' : ''} onClick={() => setModelKind('photo')}>
              {t('photoModel')}
            </button>
            <button className={modelKind === 'avatar' ? 'on' : ''} onClick={() => setModelKind('avatar')}>
              {t('avatar')}
            </button>
          </div>
        )}
        {layers.length > 0 && (
          <button className="peek-btn" {...peekHandlers}>
            ◐ {t('holdOriginal')}
          </button>
        )}
      </div>

      <div className="card tryon-panel">
        <div className="row between">
          <strong className="section-title no-mb">{t('layers')}</strong>
          <button className="text-btn small" onClick={() => setAdding((v) => !v)}>
            + {t('addLayer')}
          </button>
        </div>

        {adding && (
          <div className="add-list">
            {addable.length === 0 ? (
              <p className="muted small">{t('noMoreProducts')}</p>
            ) : (
              addable.map((p) => (
                <button key={p.id} className="add-item" onClick={() => add(p)}>
                  <i style={{ background: p.shades[0].color }} />
                  <span>{p.name}</span>
                  <span className="muted small">{t('cat.' + p.category)}</span>
                </button>
              ))
            )}
          </div>
        )}

        {layers.length === 0 ? (
          <p className="muted small">{t('noLayers')}</p>
        ) : (
          <ul className="layer-list">
            {[...layers].reverse().map((l) => (
              <li key={l.id} className={'layer' + (l.id === selected ? ' sel' : '') + (l.visible ? '' : ' off')}>
                <button className="layer-main" onClick={() => setSelected(l.id)}>
                  <i style={{ background: l.product.shades[l.shadeIdx].color }} />
                  <span className="layer-cat">{t('cat.' + l.category)}</span>
                  <span className="layer-name">{l.product.name}</span>
                </button>
                <button className="layer-icon" onClick={() => update(l.id, { visible: !l.visible })} aria-label="toggle">
                  {l.visible ? '👁' : '—'}
                </button>
                <button className="layer-icon" onClick={() => remove(l.id)} aria-label="remove">
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}

        {active && (
          <div className="layer-edit">
            <p className="label">
              {t('shade')} · {active.product.shades[active.shadeIdx].name}
            </p>
            <div className="shade-row">
              {active.product.shades.map((s, i) => (
                <button
                  key={s.name}
                  className={'shade-dot big' + (i === active.shadeIdx ? ' active' : '')}
                  style={{ background: s.color }}
                  onClick={() => update(active.id, { shadeIdx: i })}
                  aria-label={s.name}
                />
              ))}
            </div>
            <p className="label">
              {t('intensity')} · {active.intensity}%
            </p>
            <input
              type="range"
              min="10"
              max="100"
              value={active.intensity}
              onChange={(e) => update(active.id, { intensity: +e.target.value })}
              className="range"
              style={{ '--fill': `${active.intensity}%` }}
            />
          </div>
        )}
      </div>
    </div>
  )
}

function LiveFace({ t, makeup }) {
  const { videoRef, error } = useCamera('user')
  const { lip, blush, eye } = makeup
  return (
    <div className="live-face">
      <video ref={videoRef} playsInline muted className="mirror" />
      {error && <div className="vf-placeholder vf-error">{t('cameraDenied')}</div>}
      {/* Approximate placement guide until real face-landmark AR is wired in. */}
      <div className="face-guide">
        {eye && (
          <>
            <span className="ov lid l" style={{ background: eye.color, opacity: eye.intensity * 0.5 }} />
            <span className="ov lid r" style={{ background: eye.color, opacity: eye.intensity * 0.5 }} />
          </>
        )}
        {blush && (
          <>
            <span className="ov cheek l" style={{ background: blush.color, opacity: blush.intensity * 0.5 }} />
            <span className="ov cheek r" style={{ background: blush.color, opacity: blush.intensity * 0.5 }} />
          </>
        )}
        {lip && <span className="ov lip" style={{ background: lip.color, opacity: lip.intensity * 0.6 }} />}
      </div>
      <p className="vf-hint">{t('faceNote')}</p>
    </div>
  )
}
