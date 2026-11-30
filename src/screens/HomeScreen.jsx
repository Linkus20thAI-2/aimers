import Icon from '../components/Icon.jsx'
import Logo, { Wordmark } from '../components/Logo.jsx'
import PhotoModel from '../components/PhotoModel.jsx'
import { avoidLabel } from '../ingredients.js'

export default function HomeScreen({ t, lang, profile, recent, go, openProduct }) {
  return (
    <div className="screen home">
      <header className="home-head">
        <div className="row gap8">
          <Logo size={32} />
          <Wordmark className="brand tiny-brand" />
        </div>
        <button className="icon-btn" onClick={() => go('profile')} aria-label={t('myProfile')}><Icon name="user" /></button>
      </header>

      <section className="card profile-card" onClick={() => go('profile')}>
        <div className="avatar">
          <PhotoModel gender={profile.gender || 'female'} face={profile.face} />
        </div>
        <div className="grow">
          <p className="muted small">{t('hello')}</p>
          <h2 className="name">{profile.nickname || 'Guest'}</h2>
          <div className="chips">
            {/* 설정한 항목은 포인트 색, 미설정은 회색 */}
            <span className={'chip' + (profile.toneNumber ? ' sky' : '')}>
              {t('skinTone')} · {profile.toneNumber ? profile.toneNumber + t('toneSuffix') : t('notSet')}
            </span>
            <span className={'chip' + (profile.personalColor ? ' sky' : '')}>
              {profile.personalColor ? t('pc.' + profile.personalColor) : t('personalColor') + ' · ' + t('notSet')}
            </span>
            <span className={'chip' + (profile.skinType ? ' sky' : '')}>
              {profile.skinType ? t('st.' + profile.skinType) : t('skinType') + ' · ' + t('notSet')}
            </span>
          </div>
          {profile.avoid.length > 0 && (
            <p className="small avoid-line">{profile.avoid.map((a) => avoidLabel(a, lang)).join(', ')}</p>
          )}
        </div>
        <span className="edit-link">{t('edit')} ›</span>
      </section>

      <button className="scan-cta" onClick={() => go('camera')}>
        <span className="scan-icon">
          <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
            <path d="M6 16V10a4 4 0 0 1 4-4h6M32 6h6a4 4 0 0 1 4 4v6M42 32v6a4 4 0 0 1-4 4h-6M16 42h-6a4 4 0 0 1-4-4v-6" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <circle cx="24" cy="24" r="8" stroke="#fff" strokeWidth="3.5" fill="none" />
          </svg>
        </span>
        <span className="scan-text">
          <strong>{t('scanTitle')}</strong>
          <span>{t('scanDesc')}</span>
        </span>
      </button>

      <section>
        <h3 className="section-title">{t('recent')}</h3>
        {recent.length === 0 ? (
          <p className="muted small empty">{t('noRecent')}</p>
        ) : (
          <div className="recent-list">
            {recent.map((p) => (
              <button key={p.id} className="recent-item" onClick={() => openProduct(p)}>
                <span className="swatches">
                  {p.shades.slice(0, 3).map((s) => (
                    <i key={s.name} style={{ background: s.color }} />
                  ))}
                </span>
                <span className="recent-name">{p.name}</span>
                <span className="muted small">{t('cat.' + p.category)}</span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
