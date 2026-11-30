import Icon from '../components/Icon.jsx'
import { useCallback, useEffect, useRef, useState } from 'react'
import TopBar from '../components/TopBar.jsx'
import { CATALOG, identifyProduct, oliveYoungUrl, tryOnMode, webUrl } from '../data.js'
import { avoidLabel, findAvoided } from '../ingredients.js'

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

/** Grab the current video frame as a JPEG data URL (longest side ≤ 1280px). */
function captureFrame(video) {
  const w = video.videoWidth
  const h = video.videoHeight
  if (!w || !h) return null
  const k = Math.min(1, 1280 / Math.max(w, h))
  const cv = document.createElement('canvas')
  cv.width = Math.round(w * k)
  cv.height = Math.round(h * k)
  cv.getContext('2d').drawImage(video, 0, 0, cv.width, cv.height)
  return cv.toDataURL('image/jpeg', 0.9)
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = reject
    r.readAsDataURL(file)
  })
}

// 서버가 돌려주는 에러 코드 → 화면 문구 키. 목록에 없는 에러는 일반 문구(aiError)로.
const AI_ERROR_KEYS = {
  unauthorized: 'aiErrCode',
  too_many_requests: 'aiErrBusy',
  ai_disabled: 'aiErrOff',
  not_configured: 'aiErrSetup',
}

export default function CameraScreen({ t, lang, profile, product, onFound, onReset, onBack, onTryOn }) {
  const [finding, setFinding] = useState(false)
  const [query, setQuery] = useState('')
  const [photo, setPhoto] = useState(null) // the snapped / uploaded image
  const [msg, setMsg] = useState('')

  const lookup = useCallback(
    async (q) => {
      if (!q || finding) return
      setFinding(true)
      setMsg('')
      try {
        const p = await identifyProduct(q)
        if (p) onFound(p)
        else setMsg(t('aiNotFound'))
      } catch (e) {
        setMsg(t(AI_ERROR_KEYS[e?.message] || 'aiError'))
      }
      setFinding(false)
    },
    [finding, onFound, t],
  )

  const lookupImage = (image) => {
    setPhoto(image)
    lookup({ image })
  }

  return (
    <div className="screen camera-screen">
      <TopBar title={t('camera')} onBack={onBack} />
      {product ? (
        <ResultSheet
          t={t}
          lang={lang}
          product={product}
          profile={profile}
          photo={photo}
          onTryOn={onTryOn}
          onScanAgain={() => {
            setQuery('')
            setPhoto(null)
            onReset()
          }}
        />
      ) : (
        <Scanner
          t={t}
          finding={finding}
          photo={photo}
          onDetect={lookup}
          onImage={lookupImage}
          msg={msg}
          query={query}
          setQuery={setQuery}
        />
      )}
    </div>
  )
}

function Scanner({ t, finding, photo, msg, onDetect, onImage, query, setQuery }) {
  const { videoRef, error, ready } = useCamera('environment')
  const hasDetector = typeof window !== 'undefined' && 'BarcodeDetector' in window
  const detectingRef = useRef(false)
  const fileRef = useRef(null)
  const [flash, setFlash] = useState(false)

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

  const shoot = () => {
    const img = videoRef.current && captureFrame(videoRef.current)
    if (!img) return
    setFlash(true)
    setTimeout(() => setFlash(false), 180)
    onImage(img)
  }

  const pickFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) onImage(await readFile(file))
  }

  const demo = () => {
    const p = CATALOG[Math.floor(Math.random() * CATALOG.length)]
    onDetect(p.barcode)
  }

  return (
    <>
      <div className="viewfinder">
        <video ref={videoRef} playsInline muted />
        {finding && photo && <img className="vf-photo" src={photo} alt="" />}
        {!ready && !error && <div className="vf-placeholder"><Icon name="camera" size={40} /></div>}
        {error && !photo && <div className="vf-placeholder vf-error">{t('cameraDenied')}</div>}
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
        {flash && <div className="vf-flash" />}
      </div>

      <div className="shutter-row">
        <button className="side-btn" onClick={() => fileRef.current?.click()} disabled={finding}>
          <span className="side-icon"><Icon name="image" /></span>
          <span>{t('upload')}</span>
        </button>
        <button className="shutter" onClick={shoot} disabled={!ready || finding} aria-label={t('shoot')}>
          <span />
        </button>
        <button className="side-btn" onClick={demo} disabled={finding}>
          <span className="side-icon"><Icon name="scan" /></span>
          <span>{t('demoShort')}</span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickFile} />
      </div>

      <div className="scanner-panel">
        {msg && <p className="note warn">{msg}</p>}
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
      </div>
    </>
  )
}

function ResultSheet({ t, lang, product, profile, photo, onTryOn, onScanAgain }) {
  const flagged = findAvoided(product.ingredients, profile.avoid)
  const mode = tryOnMode(product.category)
  return (
    <div className="result">
      <div className="result-hero">
        {photo ? (
          <img className="result-photo" src={photo} alt="" />
        ) : (
          <div className="product-visual">
            {product.shades.slice(0, 5).map((s, i) => (
              <span key={s.name} style={{ background: s.color, transform: `rotate(${(i - 1) * 10}deg)` }} />
            ))}
          </div>
        )}
        <span className="badge lime">✓ {t('found')}</span>
      </div>

      <div className="card">
        <p className="muted small">
          {product.brand || '—'} · {t('cat.' + product.category)}
        </p>
        <h2 className="product-name">{product.name}</h2>

        {mode === 'care' ? null : mode === 'swatch' ? (
          <div className="swatch-list">
            {product.shades.map((s) => (
              <div key={s.name} className="swatch-item">
                <span className="swatch-chip" style={{ background: s.color }} />
                <span>{s.name}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="shade-row">
            {product.shades.map((s) => (
              <span key={s.name} className="shade-dot" style={{ background: s.color }} title={s.name} />
            ))}
          </div>
        )}

        {profile.avoid.length > 0 && (
          <div className={'ing-check ' + (flagged.length ? 'warn' : 'ok')}>
            {flagged.length ? (
              <>
                <strong>⚠ {t('matchWarn')}</strong>
                <ul>
                  {flagged.map((f) => (
                    <li key={f.key}>
                      {avoidLabel(f.key, lang)}: {f.found.join(', ')}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>✓ {t('matchOk')}</>
            )}
          </div>
        )}

        {product.ingredients.length > 0 && (
          <details className="ing-all">
            <summary>{t('allIngredients')}</summary>
            <p>{product.ingredients.join(', ')}</p>
          </details>
        )}
      </div>

      {product.inOliveYoung ? (
        <a className="btn link-btn oy" href={oliveYoungUrl(product)} target="_blank" rel="noreferrer">
          <span className="oy-mark">OY</span> {t('oliveyoung')} ↗
        </a>
      ) : (
        <>
          <p className="note">{t('notInOliveyoung')}</p>
          <a className="btn link-btn oy" href={oliveYoungUrl(product)} target="_blank" rel="noreferrer">
            <span className="oy-mark">OY</span> {t('oliveyoungSearch')} ↗
          </a>
          <a className="btn link-btn" href={webUrl(product)} target="_blank" rel="noreferrer">
            {t('webDetail')} ↗
          </a>
        </>
      )}

      {mode === 'care' ? (
        <p className="note">{t('careOnly')}</p>
      ) : mode === 'swatch' ? (
        <p className="note">{t('swatchOnly')}</p>
      ) : (
        <button className="btn primary full big" onClick={onTryOn}>
          {mode === 'paint' ? t('tryOnPaint') : t('tryOn')}
        </button>
      )}
      <button className="btn ghost-btn full" onClick={onScanAgain}>
        ↺ {t('scanAgain')}
      </button>
    </div>
  )
}
