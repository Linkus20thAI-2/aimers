import Icon from '../components/Icon.jsx'
import { useRef, useState } from 'react'
import TopBar from '../components/TopBar.jsx'
import PhotoModel from '../components/PhotoModel.jsx'
import LiveFaceAR, { PhotoFaceAR, useModelLandmarks } from '../components/LiveFaceAR.jsx'
import { FINISH_KEYS, canTryOn, chipColor, guessFinish, layersToMakeup, makeLayer, tryOnMode, upsertLayer } from '../data.js'

export default function TryOnScreen({ t, profile, layers, setLayers, recent, focus, onBack }) {
  const [mode, setMode] = useState('model') // model | face | photo
  const [facePhoto, setFacePhoto] = useState(null) // 불러온 내 사진 (이 화면 안에서만 사용)
  const [selected, setSelected] = useState(focus || layers[layers.length - 1]?.id)
  const [peek, setPeek] = useState(false)
  const [adding, setAdding] = useState(false)
  const [brush, setBrush] = useState(24)
  const [tool, setTool] = useState('brush') // brush | eraser
  const strokeRef = useRef(null)

  const gender = profile.gender || 'female'
  const modelLm = useModelLandmarks(gender, profile.face, mode !== 'model' && layers.some((l) => l.category === 'eye' && l.strokes?.length))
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
  const addable = recent.filter((p) => canTryOn(p.category) && p.shades.length > 0 && !layers.some((l) => l.product.id === p.id))

  // Concealer: drag on the model to dab it on.
  const painting = mode === 'model' && active && tryOnMode(active.category) === 'paint'
  const onPaint = (type, pt) => {
    if (!active) return
    if (type === 'start') {
      strokeRef.current = tool === 'eraser' ? { size: brush, pts: [pt], erase: true } : { size: brush, pts: [pt] }
      update(active.id, { strokes: [...(active.strokes || []), strokeRef.current], visible: true })
    } else if (type === 'move' && strokeRef.current) {
      const last = strokeRef.current.pts[strokeRef.current.pts.length - 1]
      if (Math.hypot(pt[0] - last[0], pt[1] - last[1]) < 4) return
      strokeRef.current = { ...strokeRef.current, pts: [...strokeRef.current.pts, pt] }
      const cur = strokeRef.current
      setLayers((ls) =>
        ls.map((l) => (l.id === active.id ? { ...l, strokes: [...l.strokes.slice(0, -1), cur] } : l)),
      )
    } else if (type === 'end') {
      strokeRef.current = null
    }
  }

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
        <button className={mode === 'photo' ? 'on' : ''} onClick={() => setMode('photo')}>
          {t('myPhoto')}
        </button>
      </div>

      <div className="tryon-stage">
        {mode === 'model' ? (
          <PhotoModel gender={gender} face={profile.face} makeup={makeup} onPaint={painting ? onPaint : undefined} />
        ) : mode === 'face' ? (
          <LiveFaceAR t={t} makeup={makeup} modelLm={modelLm} />
        ) : (
          <PhotoFaceAR t={t} makeup={makeup} photo={facePhoto} onPick={setFacePhoto} modelLm={modelLm} />
        )}

        {painting && <p className="paint-hint">{t('paintHint')}</p>}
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
                  <i style={{ background: chipColor(p.shades[0]) }} />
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
                  <i style={{ background: chipColor(l.product.shades[l.shadeIdx]) }} />
                  <span className="layer-cat">{t('cat.' + l.category)}</span>
                  <span className="layer-name">{l.product.name}</span>
                </button>
                <button className="layer-icon" onClick={() => update(l.id, { visible: !l.visible })} aria-label="toggle">
                  <Icon name={l.visible ? 'eye' : 'eyeOff'} size={18} />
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
                  style={{ background: chipColor(s) }}
                  onClick={() => update(active.id, { shadeIdx: i })}
                  aria-label={s.name}
                />
              ))}
            </div>
            {active.category === 'lip' && (
              <>
                <p className="label">{t('finishLabel')}</p>
                <div className="finish-row">
                  {FINISH_KEYS.map((k) => (
                    <button
                      key={k}
                      className={'pick' + ((active.finish || guessFinish(active.product)) === k ? ' on' : '')}
                      onClick={() => update(active.id, { finish: k })}
                    >
                      {t('finish.' + k)}
                    </button>
                  ))}
                </div>
              </>
            )}
            <p className="label">
              {tryOnMode(active.category) === 'paint' ? t('opacity') : t('intensity')} · {active.intensity}%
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
            {active.category === 'blush' && (
              <BlushPosition t={t} pos={active.pos || { x: 0, y: 0, size: 100 }} onChange={(pos) => update(active.id, { pos })} />
            )}
            {tryOnMode(active.category) === 'paint' && (
              <div className="paint-tools">
                {mode !== 'model' && <p className="note">{t(active.category === 'eye' ? 'paintMapped' : 'paintModelOnly')}</p>}
                <div className="segmented tool-seg">
                  <button className={tool === 'brush' ? 'on' : ''} onClick={() => setTool('brush')}>
                    {t('toolBrush')}
                  </button>
                  <button className={tool === 'eraser' ? 'on' : ''} onClick={() => setTool('eraser')}>
                    {t('toolEraser')}
                  </button>
                </div>
                <p className="label">
                  {t('brush')} · {brush}
                </p>
                <input
                  type="range"
                  min="6"
                  max="80"
                  value={brush}
                  onChange={(e) => setBrush(+e.target.value)}
                  className="range"
                  style={{ '--fill': `${((brush - 6) / 74) * 100}%` }}
                />
                <div className="row gap8 paint-btns">
                  <button
                    className="btn outline"
                    disabled={!active.strokes?.length}
                    onClick={() => update(active.id, { strokes: active.strokes.slice(0, -1) })}
                  >
                    ↶ {t('undo')}
                  </button>
                  <button className="btn outline" disabled={!active.strokes?.length} onClick={() => update(active.id, { strokes: [] })}>
                    ✕ {t('clearPaint')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

const POS_SLIDERS = [
  { key: 'y', min: -80, max: 80, label: 'blushUpDown' },
  { key: 'x', min: -60, max: 60, label: 'blushInOut' },
  { key: 'size', min: 60, max: 150, label: 'blushSize' },
]

function BlushPosition({ t, pos, onChange }) {
  const changed = pos.x !== 0 || pos.y !== 0 || pos.size !== 100
  return (
    <div className="blush-pos">
      <div className="row between">
        <p className="label no-mb">{t('blushPos')}</p>
        <button className="text-btn small" disabled={!changed} onClick={() => onChange({ x: 0, y: 0, size: 100 })}>
          {t('reset')}
        </button>
      </div>
      {POS_SLIDERS.map((s) => {
        const v = pos[s.key]
        return (
          <label key={s.key} className="pos-row">
            <span className="small">{t(s.label)}</span>
            <input
              type="range"
              min={s.min}
              max={s.max}
              value={v}
              onChange={(e) => onChange({ ...pos, [s.key]: +e.target.value })}
              className="range"
              style={{ '--fill': `${((v - s.min) / (s.max - s.min)) * 100}%` }}
            />
          </label>
        )
      })}
    </div>
  )
}
