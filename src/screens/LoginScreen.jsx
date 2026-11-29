import { useState } from 'react'
import Logo, { Wordmark } from '../components/Logo.jsx'
import TopBar from '../components/TopBar.jsx'

export default function LoginScreen({ t, onLogin, onBack }) {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const name = email.split('@')[0] || 'Guest'
    onLogin({ email: email || 'guest', name })
  }
  const social = (provider) => onLogin({ email: provider + '-user', name: 'Guest', provider })

  return (
    <div className="screen">
      <TopBar title={t('login')} onBack={onBack} />
      <div className="center-col login-body">
        <Logo size={56} />
        <h1 className="no-m"><Wordmark className="brand small-brand" /></h1>
        <form className="card full form" onSubmit={submit}>
          <label className="field">
            <span>{t('email')}</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          <label className="field">
            <span>{t('password')}</span>
            <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" />
          </label>
          <button className="btn primary full" type="submit">{t('loginBtn')}</button>
        </form>
        <div className="divider"><span>{t('orContinue')}</span></div>
        <div className="social full">
          <button className="btn social-btn kakao" onClick={() => social('kakao')}>{t('kakao')}</button>
          <button className="btn social-btn" onClick={() => social('google')}><b>G</b> {t('google')}</button>
          <button className="btn social-btn dark" onClick={() => social('apple')}>● {t('apple')}</button>
        </div>
        <p className="muted small">{t('demoNote')}</p>
      </div>
    </div>
  )
}
