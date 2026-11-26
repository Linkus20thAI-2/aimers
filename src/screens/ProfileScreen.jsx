import { useState } from 'react'
import TopBar from '../components/TopBar.jsx'
import PhotoModel from '../components/PhotoModel.jsx'
import { LANGUAGES } from '../i18n.js'
import { AVOID_GROUPS, AVOID_KEYS, avoidLabel } from '../ingredients.js'
import {
  DEFAULT_FACE,
  FACE_CONTROLS,
  GENDERS,
  PERSONAL_COLORS,
  SKIN_BASES,
  SKIN_TYPES,
  TONE_NUMBERS,
  skinColor,
} from '../data.js'

const PC_SWATCH = {
  spring: ['#ffb38a', '#ffd86b', '#9be37b'],
  summer: ['#b9c7f2', '#f2b8cf', '#c6e4f5'],
  autumn: ['#b8642d', '#c9a046', '#6b7a3a'],
  winter: ['#1d3a8a', '#d1145a', '#111111'],
}

export default function ProfileScreen({ t, lang, profile, onSave, onBack, onLanguage, onLogout }) {
  const [draft, setDraft] = useState(profile)
  const [part, setPart] = useState('eyes')
  const gender = draft.gender || 'female'
  const [custom, setCustom] = useState('')
  const [toast, setToast] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }))
  const setFace = (k, v) => setDraft((d) => ({ ...d, face: { ...d.face, [k]: v } }))
  const setSkin = (patch) => setDraft((d) => ({ ...d, face: { ...d.face, ...patch, skinCustom: true } }))
  const setCtl = (partKey, k, v) =>
    setDraft((d) => ({ ...d, face: { ...d.face, [partKey]: { ...d.face[partKey], [k]: v } } }))
  const resetPart = (partKey) => setFace(partKey, DEFAULT_FACE[partKey])
  const resetAll = () => {
    if (!confirmReset) {
      setConfirmReset(true)
      setTimeout(() => setConfirmReset(false), 3000)
      return
    }
    setDraft((d) => ({ ...d, face: DEFAULT_FACE }))
    setConfirmReset(false)
  }
  const toggleAvoid = (k) =>
    set('avoid', draft.avoid.includes(k) ? draft.avoid.filter((x) => x !== k) : [...draft.avoid, k])

  const save = () => {
    onSave(draft)
    setToast(true)
    setTimeout(() => setToast(false), 1400)
  }

  const ingLabel = (k) => avoidLabel(k, lang)
  const customs = draft.avoid.filter((a) => a.startsWith('custom:'))
  const [a, b] = SKIN_BASES[draft.face.skinBase]

  return (
    <div className="screen profile">
      <TopBar
        title={t('profileTitle')}
        onBack={onBack}
        right={
          <button className="text-btn" onClick={save}>
            {t('save')}
          </button>
        }
      />

      <div className="scroll">
        {/* ---------- Basic info ---------- */}
        <section className="card">
          <h3 className="section-title">{t('basicInfo')}</h3>
          <label className="field">
            <span>{t('nickname')}</span>
            <input value={draft.nickname} onChange={(e) => set('nickname', e.target.value)} />
          </label>

          <p className="label">{t('gender')}</p>
          <div className="chip-grid">
            {GENDERS.map((g) => (
              <button key={g} className={'pick' + (draft.gender === g ? ' on' : '')} onClick={() => set('gender', g)}>
                {t(g)}
              </button>
            ))}
          </div>

          <p className="label">{t('toneNumber')}</p>
          <div className="chip-grid">
            {TONE_NUMBERS.map((n) => (
              <button
                key={n}
                className={'pick' + (draft.toneNumber === n ? ' on' : '')}
                onClick={() => set('toneNumber', draft.toneNumber === n ? '' : n)}
              >
                {n}
                {t('toneSuffix')}
              </button>
            ))}
          </div>

          <p className="label">{t('personalColor')}</p>
          <div className="pc-grid">
            {PERSONAL_COLORS.map((k) => (
              <button
                key={k}
                className={'pc-card' + (draft.personalColor === k ? ' on' : '')}
                onClick={() => set('personalColor', draft.personalColor === k ? '' : k)}
              >
                <span className="pc-sw">
                  {PC_SWATCH[k].map((c) => (
                    <i key={c} style={{ background: c }} />
                  ))}
                </span>
                {t('pc.' + k)}
              </button>
            ))}
          </div>

          <p className="label">{t('skinType')}</p>
          <div className="chip-grid">
            {SKIN_TYPES.map((k) => (
              <button
                key={k}
                className={'pick' + (draft.skinType === k ? ' on' : '')}
                onClick={() => set('skinType', draft.skinType === k ? '' : k)}
              >
                {t('st.' + k)}
              </button>
            ))}
          </div>
        </section>

        {/* ---------- Avoid ingredients ---------- */}
        <section className="card">
          <h3 className="section-title">🚫 {t('avoid')}</h3>
          <p className="muted small hint">{t('avoidHint')}</p>
          <div className="chip-grid">
            {AVOID_KEYS.map((k) => (
              <button
                key={k}
                className={'pick warn' + (draft.avoid.includes(k) ? ' on' : '')}
                onClick={() => toggleAvoid(k)}
                title={AVOID_GROUPS[k].examples}
              >
                {ingLabel(k)}
              </button>
            ))}
            {customs.map((k) => (
              <button key={k} className="pick warn on" onClick={() => toggleAvoid(k)}>
                {ingLabel(k)} ✕
              </button>
            ))}
          </div>
          <form
            className="search-row"
            onSubmit={(e) => {
              e.preventDefault()
              const v = custom.trim()
              if (v && !draft.avoid.includes('custom:' + v)) set('avoid', [...draft.avoid, 'custom:' + v])
              setCustom('')
            }}
          >
            <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={t('addIngredient')} />
            <button className="btn outline" type="submit">
              {t('add')}
            </button>
          </form>
        </section>

        {/* ---------- Model customization ---------- */}
        <section className="card">
          <div className="row between section-head">
            <h3 className="section-title no-mb">🧑‍🎨 {t('modelCustom')}</h3>
            <button className={'reset-all' + (confirmReset ? ' confirm' : '')} onClick={resetAll}>
              ↺ {confirmReset ? t('resetAllConfirm') : t('resetAll')}
            </button>
          </div>
          <p className="muted small hint">{t('faceHint')}</p>
          <div className="photo-preview">
            <PhotoModel gender={gender} face={draft.face} highlight={part} />
            <span className="detect-tag">✓ {t('detected')}</span>
          </div>

          <div className="part-tabs">
            {[...Object.keys(FACE_CONTROLS), 'skin'].map((k) => (
              <button key={k} className={part === k ? 'on' : ''} onClick={() => setPart(k)}>
                {t(k === 'brows' ? 'eyebrows' : k === 'skin' ? 'skinTone' : k)}
              </button>
            ))}
          </div>

          {part === 'skin' ? (
            <div className="ctl-list">
              <div className="base-row">
                {Object.keys(SKIN_BASES).map((k) => (
                  <button
                    key={k}
                    className={'base-btn' + (draft.face.skinCustom && draft.face.skinBase === k ? ' on' : '')}
                    onClick={() => setSkin({ skinBase: k })}
                  >
                    <i style={{ background: skinColor(k, 40) }} />
                    {t(k)}
                  </button>
                ))}
              </div>
              <p className="label">{t('skinShade')}</p>
              <div className="skin-slider">
                <span className="sw" style={{ background: skinColor(draft.face.skinBase, draft.face.skinShade) }} />
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={draft.face.skinShade}
                  onChange={(e) => setSkin({ skinShade: +e.target.value })}
                  className="range skin"
                  style={{ background: `linear-gradient(90deg, ${a}, ${b})` }}
                />
              </div>
              <button className="reset-btn" onClick={() => setFace('skinCustom', false)} disabled={!draft.face.skinCustom}>
                ↺ {t('originalSkin')}
              </button>
            </div>
          ) : (
            <div className="ctl-list">
              {FACE_CONTROLS[part].map((k) => {
                const v = draft.face[part][k]
                return (
                  <div key={k} className="ctl">
                    <div className="ctl-head">
                      <span>{t('ctl.' + k)}</span>
                      <span className="muted small">{v > 0 ? '+' + v : v}</span>
                    </div>
                    <input
                      type="range"
                      min="-50"
                      max="50"
                      value={v}
                      onChange={(e) => setCtl(part, k, +e.target.value)}
                      onDoubleClick={() => setCtl(part, k, 0)}
                      className="range center"
                      style={{ '--from': `${50 + Math.min(0, v)}%`, '--to': `${50 + Math.max(0, v)}%` }}
                    />
                  </div>
                )
              })}
              <button className="reset-btn" onClick={() => resetPart(part)}>
                ↺ {t('reset')}
              </button>
            </div>
          )}
        </section>

        <section className="card settings">
          <button className="setting-row" onClick={onLanguage}>
            <span>🌐 {t('language')}</span>
            <span className="muted">{LANGUAGES.find((l) => l.code === lang)?.label} ›</span>
          </button>
          <button className="setting-row danger" onClick={onLogout}>
            {t('logout')}
          </button>
        </section>

        <button className="btn primary full big" onClick={save}>
          {t('save')}
        </button>
      </div>

      {toast && <div className="toast">✓ {t('saved')}</div>}
    </div>
  )
}
