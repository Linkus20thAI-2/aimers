import { useEffect, useRef, useState } from 'react'
import TopBar from '../components/TopBar.jsx'
import { CATALOG, identifyProduct, oliveYoungUrl, webUrl } from '../data.js'

export function useCamera(facingMode = 'environment') {
  const videoRef = useRef(null)
  const [error, setError] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let stream
    let cancelled = false
    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported')
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode }, audio: false })
        if (cancelled) return stream.getTracks().forEach((t) => t.stop())
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play().catch(() => {})
          setReady(true)
        }
      } catch (e) {
        setError(e)
      }
    }
    start()
    return () => {
      cancelled = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [facingMode])

  return { videoRef, error, ready }
}

export default function CameraScreen({ t, profile, product, onFound, onReset, onBack, onTryOn }) {
  const showResult = !!product
  const [finding, setFinding] = useState(false)
  const [query, setQuery] = useState('')

  const lookup = async (q) => {
    if (!q || finding) return
    setFinding(true)
    const p = await identifyProduct(q)
    setFinding(false)
    if (p) onFound(p)
  }

  return (
    <div className="screen camera-screen">
      <TopBar title={t('camera')} onBack={onBack} />
      {showResult ? (
        <ResultSheet
          t={t}
          product={product}
          profile={profile}
          onTryOn={onTryOn}
          onScanAgain={() => {
            setQuery('')
            onReset()
          }}
        />
      ) : (
        <Scanner t={t} finding={finding} onDetect={lookup} query={query} setQuery={setQuery} />
      )}
    </div>
  )
}

function Scanner({ t, finding, onDetect, query, setQuery }) {
  const { videoRef, error, ready } = useCamera('environment')
  const hasDetector = typeof window !== 'undefined' && 'BarcodeDetector' in window
  const detectingRef = useRef(false)

  // Auto-detect QR / barcodes where the browser supports it.
  useEffect(() => {
    if (!ready || !hasDetector || finding) return
    let alive = true
    const detector = new window.BarcodeDetector()
    const id = setInterval(async () => {
      if (!alive || detectingRef.current || !videoRef.current) return
      detectingRef.current = true
      try {
        const codes = await detector.detect(videoRef.current)
        if (alive && codes.length) {
          alive = false
          onDetect(codes[0].rawValue)
        }
      } catch {
        /* ignore frame errors */
      }
      detectingRef.current = false
    }, 600)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [ready, hasDetector, finding, onDetect, videoRef])

  const demo = () => {
    const p = CATALOG[Math.floor(Math.random() * CATALOG.length)]
    onDetect(p.barcode)
  }

  return (
    <>
      <div className="viewfinder">
        <video ref={videoRef} playsInline muted />
        {!ready && !error && <div className="vf-placeholder">📷</div>}
        {error && <div className="vf-placeholder vf-error">{t('cameraDenied')}</div>}
        <div className="vf-frame">
          <i className="c tl" />
          <i className="c tr" />
          <i className="c bl" />
          <i className="c br" />
          {!finding && <span className="scanline" />}
        </div>
        <p className="vf-hint">{finding ? t('aiFinding') : t('scanning')}</p>
        {finding && (
          <div className="vf-finding">
            <span className="spinner" />
            <span>AI</span>
          </div>
        )}
      </div>

      <div className="scanner-panel">
        {!hasDetector && <p className="note">{t('barcodeUnsupported')}</p>}
        <form
          className="search-row"
          onSubmit={(e) => {
            e.preventDefault()
            onDetect(query)
          }}
        >
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('searchPlaceholder')} />
          <button className="btn primary" type="submit" disabled={finding || !query.trim()}>
            {t('search')}
          </button>
        </form>
        <button className="btn outline full" onClick={demo} disabled={finding}>
          ✨ {t('demoScan')}
        </button>
      </div>
    </>
  )
}

function ResultSheet({ t, product, profile, onTryOn, onScanAgain }) {
  const flagged = product.ingredients.filter((i) => profile.avoid.includes(i))
  return (
    <div className="result">
      <div className="result-hero">
        <div className="product-visual">
          {product.shades.map((s, i) => (
            <span key={s.name} style={{ background: s.color, transform: `rotate(${(i - 1) * 10}deg)` }} />
          ))}
        </div>
        <span className="badge lime">✓ {t('found')}</span>
      </div>

      <div className="card">
        <p className="muted small">
          {product.brand || '—'} · {t('cat.' + product.category)}
        </p>
        <h2 className="product-name">{product.name}</h2>
        <div className="shade-row">
          {product.shades.map((s) => (
            <span key={s.name} className="shade-dot" style={{ background: s.color }} title={s.name} />
          ))}
        </div>
        {profile.avoid.length > 0 && (
          <p className={'ing-check ' + (flagged.length ? 'warn' : 'ok')}>
            {flagged.length
              ? `⚠ ${t('matchWarn')}: ${flagged.map((f) => t('ing.' + f)).join(', ')}`
              : `✓ ${t('matchOk')}`}
          </p>
        )}
      </div>

      {product.inOliveYoung ? (
        <a className="btn link-btn oy" href={oliveYoungUrl(product)} target="_blank" rel="noreferrer">
          <span className="oy-mark">OY</span> {t('oliveyoung')} ↗
        </a>
      ) : (
        <>
          <p className="note">{t('notInOliveyoung')}</p>
          <a className="btn link-btn" href={webUrl(product)} target="_blank" rel="noreferrer">
            🌐 {t('webDetail')} ↗
          </a>
        </>
      )}

      <button className="btn primary full big" onClick={onTryOn}>
        💄 {t('tryOn')}
      </button>
      <button className="btn ghost-btn full" onClick={onScanAgain}>
        ↺ {t('scanAgain')}
      </button>
    </div>
  )
}
