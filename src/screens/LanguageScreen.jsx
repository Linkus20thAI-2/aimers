import { LANGUAGES } from '../i18n.js'
import Logo from '../components/Logo.jsx'

export default function LanguageScreen({ t, lang, onPick, onNext }) {
  return (
    <div className="screen center-col lang-screen">
      <div className="hero">
        <Logo size={72} />
        <h1 className="brand">Tester</h1>
        <p className="muted">{t('tagline')}</p>
      </div>
      <div className="card full">
        <h2 className="section-title">🌐 {t('chooseLanguage')}</h2>
        <div className="lang-list">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              className={'lang-item' + (lang === l.code ? ' active' : '')}
              onClick={() => onPick(l.code)}
            >
              <span className="lang-label">{l.label}</span>
              <span className="muted small">{l.sub}</span>
              <span className="check">{lang === l.code ? '✓' : ''}</span>
            </button>
          ))}
        </div>
      </div>
      <button className="btn primary full" disabled={!lang} onClick={onNext}>
        {t('next')}
      </button>
    </div>
  )
}
