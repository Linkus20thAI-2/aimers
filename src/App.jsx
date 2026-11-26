import { useEffect, useMemo, useState } from 'react'
import { makeT } from './i18n.js'
import { DEFAULT_PROFILE, makeLayer, normalizeFace } from './data.js'
import LanguageScreen from './screens/LanguageScreen.jsx'
import LoginScreen from './screens/LoginScreen.jsx'
import HomeScreen from './screens/HomeScreen.jsx'
import CameraScreen from './screens/CameraScreen.jsx'
import TryOnScreen from './screens/TryOnScreen.jsx'
import ProfileScreen from './screens/ProfileScreen.jsx'
import SignupScreen from './screens/SignupScreen.jsx'

const KEY = 'aimers-state-v1'

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {}
  } catch {
    return {}
  }
}

export default function App() {
  const saved = useMemo(load, [])
  const [lang, setLang] = useState(saved.lang || null)
  const [user, setUser] = useState(saved.user || null)
  const [profile, setProfile] = useState({
    ...DEFAULT_PROFILE,
    ...saved.profile,
    face: normalizeFace(saved.profile?.face),
  })
  const [recent, setRecent] = useState(saved.recent || [])
  const [layers, setLayers] = useState(saved.layers || [])
  const [focus, setFocus] = useState(null)
  const [screen, setScreen] = useState(
    !saved.lang ? 'language' : !saved.user ? 'login' : !saved.profile?.gender ? 'signup' : 'home',
  )
  const [product, setProduct] = useState(null)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify({ lang, user, profile, recent, layers }))
  }, [lang, user, profile, recent, layers])

  useEffect(() => {
    if (lang) document.documentElement.lang = lang
  }, [lang])

  const t = makeT(lang || 'ko')
  const go = setScreen

  const onFound = (p) => {
    setProduct(p)
    setRecent((r) => [p, ...r.filter((x) => x.id !== p.id)].slice(0, 6))
  }

  return (
    <div className="stage">
      <div className="phone">
        {screen === 'language' && (
          <LanguageScreen t={t} lang={lang} onPick={setLang} onNext={() => go(user ? 'home' : 'login')} />
        )}
        {screen === 'login' && (
          <LoginScreen
            t={t}
            onBack={() => go('language')}
            onLogin={(u) => {
              setUser(u)
              if (!profile.nickname) setProfile((p) => ({ ...p, nickname: u.name }))
              go(profile.gender ? 'home' : 'signup')
            }}
          />
        )}
        {screen === 'signup' && (
          <SignupScreen
            t={t}
            profile={profile}
            onBack={() => go('login')}
            onDone={(info) => {
              setProfile((p) => ({ ...p, ...info, nickname: info.nickname || p.nickname }))
              go('home')
            }}
          />
        )}
        {screen === 'home' && (
          <HomeScreen
            t={t}
            lang={lang}
            profile={profile}
            recent={recent}
            go={go}
            openProduct={(p) => {
              setProduct(p)
              go('camera')
            }}
          />
        )}
        {screen === 'camera' && (
          <CameraScreen
            t={t}
            lang={lang}
            profile={profile}
            product={product}
            onFound={onFound}
            onReset={() => setProduct(null)}
            onBack={() => go('home')}
            onTryOn={() => {
              // Start fresh with just the scanned product; others can be added as extra layers.
              setLayers([makeLayer(product)])
              setFocus(product.category)
              go('tryon')
            }}
          />
        )}
        {screen === 'tryon' && (
          <TryOnScreen
            t={t}
            profile={profile}
            layers={layers}
            setLayers={setLayers}
            recent={recent}
            focus={focus}
            onBack={() => go(product ? 'camera' : 'home')}
          />
        )}
        {screen === 'profile' && (
          <ProfileScreen
            t={t}
            lang={lang}
            profile={profile}
            onSave={setProfile}
            onBack={() => go('home')}
            onLanguage={() => go('language')}
            onLogout={() => {
              setUser(null)
              go('login')
            }}
          />
        )}
      </div>
    </div>
  )
}
