import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'

// 주소에 ?code=... 가 있으면 데모 코드를 기억하고(/api/identify 요청에 x-demo-code로 붙음), 주소창에서는 지워요.
try {
  const url = new URL(window.location.href)
  const code = url.searchParams.get('code')
  if (code) {
    localStorage.setItem('demoCode', code)
    url.searchParams.delete('code')
    window.history.replaceState(null, '', url.pathname + url.search + url.hash)
  }
} catch {
  // 저장이 막힌 브라우저: 코드 없이 앱은 그대로 동작
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
