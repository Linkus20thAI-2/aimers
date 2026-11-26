import { useState } from 'react'
import TopBar from '../components/TopBar.jsx'
import PhotoModel from '../components/PhotoModel.jsx'
import { GENDERS } from '../data.js'

export default function SignupScreen({ t, profile, onDone, onBack }) {
  const [nickname, setNickname] = useState(profile.nickname || '')
  const [gender, setGender] = useState(profile.gender || '')

  return (
    <div className="screen">
      <TopBar title={t('signupTitle')} onBack={onBack} />
      <p className="muted small center-text">{t('signupDesc')}</p>

      <div className="card form">
        <label className="field">
          <span>{t('nickname')}</span>
          <input value={nickname} onChange={(e) => setNickname(e.target.value)} />
        </label>

        <div>
          <p className="label no-mt">{t('gender')}</p>
          <div className="gender-grid">
            {GENDERS.map((g) => (
              <button key={g} className={'gender-card' + (gender === g ? ' on' : '')} onClick={() => setGender(g)}>
                <span className="gender-photo">
                  <PhotoModel gender={g} />
                </span>
                <span className="gender-label">{t(g)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="muted small center-text">{t('later')}</p>
      <button
        className="btn primary full big"
        disabled={!gender}
        onClick={() => onDone({ nickname: nickname.trim(), gender })}
      >
        {t('start')}
      </button>
    </div>
  )
}
