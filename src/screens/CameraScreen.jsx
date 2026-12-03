import Icon from '../components/Icon.jsx'
import { useCallback, useEffect, useRef, useState } from 'react'
import TopBar from '../components/TopBar.jsx'
import { CATALOG, chipColor, identifyProduct, oliveYoungUrl, recommendShades, tryOnMode, webUrl } from '../data.js'
import { avoidLabel, findAvoided } from '../ingredients.js'

export function useCamera(facingMode = 'environment') {
  const videoRef = useRef(null)
  const [error, setError] = useState(null)
  const [ready, setReady] = useState(false)
  const trackRef = useRef(null)
  const [hwZoom, setHwZoom] = useState(null) // { min, max } when the camera supports real zoom
  const [zoom, setZoomState] = useState(1)

  useEffect(() => {
    let stream
    let cancelled = false
    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported')
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode }, audio: false })
        if (cancelled) return stream.getTracks().forEach((t) => t.stop())
        const track = stream.getVideoTracks()[0]
        trackRef.current = track
        const caps = track?.getCapabilities?.() || {}
        if (caps.zoom && caps.zoom.max > caps.zoom.min) setHwZoom({ min: caps.zoom.min, max: caps.zoom.max })
        // 가까이 대도 초점이 따라오도록 연속 초점(지원하는 폰만)
        if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) {
          track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {})
        }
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
      trackRef.current = null
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [facingMode])

  // 확대: 카메라가 실제 줌을 지원하면 카메라 줌, 아니면 화면 확대 + 찍을 때 가운데만 잘라내기(디지털 줌)
  const setZoom = useCallback(
    (z) => {
      setZoomState(z)
      const track = trackRef.current
      if (hwZoom && track) {
        const v = Math.min(hwZoom.max, Math.max(hwZoom.min, z))
        track.applyConstraints({ advanced: [{ zoom: v }] }).catch(() => {})
      }
    },
    [hwZoom],
  )
  const digitalZoom = hwZoom ? 1 : zoom

  return { videoRef, error, ready, zoom, setZoom, digitalZoom, maxZoom: hwZoom ? Math.min(hwZoom.max, 5) : 3 }
}

/** Grab the current video frame as a JPEG data URL (longest side ≤ 1600px). zoom > 1 keeps only the centre. */
function captureFrame(video, zoom = 1) {
  const vw = video.videoWidth
  const vh = video.videoHeight
  if (!vw || !vh) return null
  const w = vw / zoom
  const h = vh / zoom
  const k = Math.min(1, 1600 / Math.max(w, h))
  const cv = document.createElement('canvas')
  cv.width = Math.round(w * k)
  cv.height = Math.round(h * k)
  cv.getContext('2d').drawImage(video, (vw - w) / 2, (vh - h) / 2, w, h, 0, 0, cv.width, cv.height)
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
  const [needCode, setNeedCode] = useState(false)

  const lookup = useCallback(
    async (q) => {
      if (!q || finding) return
      setFinding(true)
      setMsg('')
      setNeedCode(false)
      try {
        const p = await identifyProduct(q)
        if (p) onFound(p)
        else setMsg(t(typeof q === 'string' ? 'aiNotFoundText' : 'aiNotFound'))
      } catch (e) {
        setMsg(t(AI_ERROR_KEYS[e?.message] || 'aiError'))
        if (e?.message === 'unauthorized') setNeedCode(true)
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
          needCode={needCode}
          onCodeSaved={() => {
            setNeedCode(false)
            setMsg(t('demoCodeSaved'))
          }}
          query={query}
          setQuery={setQuery}
        />
      )}
    </div>
  )
}

/**
 * 붙여넣은 값을 코드만 남게 정리해요.
 * 받은 메시지 통째로("DEMO_ACCESS_CODE=…"), 링크 통째로("…?code=…"), 앞뒤 공백·줄바꿈·보이지 않는 문자도 처리.
 */
export function cleanDemoCode(raw) {
  let s = String(raw || '').replace(/[\s​-‍﻿]/g, '')
  const fromLink = s.match(/[?&]code=([^&#]+)/)
  if (fromLink) s = decodeURIComponent(fromLink[1])
  s = s.replace(/^DEMO_ACCESS_CODE[=:]/i, '')
  return s.replace(/^["']|["']$/g, '')
}

function DemoCodeForm({ t, onSaved }) {
  const [code, setCode] = useState('')
  return (
    <form
      className="search-row"
      onSubmit={(e) => {
        e.preventDefault()
        const v = cleanDemoCode(code)
        if (!v) return
        try {
          localStorage.setItem('demoCode', v)
        } catch {
          /* storage blocked */
        }
        onSaved()
      }}
    >
      <input value={code} onChange={(e) => setCode(e.target.value)} placeholder={t('demoCodePlaceholder')} autoComplete="off" />
      <button className="btn primary small" type="submit">
        {t('demoCodeSave')}
      </button>
    </form>
  )
}

function Scanner({ t, finding, photo, msg, needCode, onCodeSaved, onDetect, onImage, query, setQuery }) {
  const { videoRef, error, ready, zoom, setZoom, digitalZoom, maxZoom } = useCamera('environment')
  const zoomSteps = [1, 2, 3, 5].filter((z) => z <= maxZoom)
  const hasDetector = typeof window !== 'undefined' && 'BarcodeDetector' in window
  const detectingRef = useRef(false)
  const fileRef = useRef(null)
  const [flash, setFlash] = useState(false)
  const [full, setFull] = useState(false) // 전체화면 카메라

  // 결과 안내(못 찾음·오류 등)가 나오면 전체화면을 닫아 문구가 보이게
  useEffect(() => {
    if (msg) setFull(false)
  }, [msg])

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
    const img = videoRef.current && captureFrame(videoRef.current, digitalZoom)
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
      <div className={'cam-area' + (full ? ' full' : '')}>
      <div className="viewfinder">
        <button
          className="vf-full-btn"
          onClick={() => setFull((v) => !v)}
          aria-label={full ? t('exitFullscreen') : t('fullscreen')}
        >
          <Icon name={full ? 'close' : 'expand'} size={20} />
        </button>
        <video ref={videoRef} playsInline muted style={digitalZoom > 1 ? { transform: `scale(${digitalZoom})` } : undefined} />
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
        {ready && !finding && (
          <div className="zoom-chips" role="group" aria-label={t('zoom')}>
            {zoomSteps.map((z) => (
              <button key={z} className={zoom === z ? 'on' : ''} onClick={() => setZoom(z)}>
                {z}×
              </button>
            ))}
          </div>
        )}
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
      </div>

      <div className="scanner-panel">
        {msg && <p className="note warn">{msg}</p>}
        {needCode && <DemoCodeForm t={t} onSaved={onCodeSaved} />}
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

const RECO_SHOWN = ['lip', 'blush', 'eye']

function ResultSheet({ t, lang, product, profile, photo, onTryOn, onScanAgain }) {
  const flagged = findAvoided(product.ingredients, profile.avoid)
  const hasIngredients = product.ingredients.length > 0
  const mode = tryOnMode(product.category)
  const picks = recommendShades(product, profile.personalColor)
  const noColor = mode !== 'care' && product.shades.length === 0
  return (
    <div className="result">
      <div className="result-hero">
        {photo ? (
          <img className="result-photo" src={photo} alt="" />
        ) : (
          <div className="product-visual">
            {product.shades.slice(0, 5).map((s, i) => (
              <span key={s.name} style={{ background: chipColor(s), transform: `rotate(${(i - 1) * 10}deg)` }} />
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
                <span className="swatch-chip" style={{ background: chipColor(s) }} />
                <span>{s.name}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="shade-row">
            {product.shades.map((s) => (
              <span
                key={s.name}
                className={'shade-dot' + (picks.includes(s.name) ? ' reco' : '')}
                style={{ background: chipColor(s) }}
                title={s.name}
              />
            ))}
          </div>
        )}

        {/* 색의 출처를 밝혀요: AI가 지어낸 색은 쓰지 않아요 */}
        {product.colorSource === 'oy' && (
          <p className="color-src ok">
            {t('colorFromOy')}
            {product.shadeMatched ? ' · ' + product.shades[0].name : ''}
          </p>
        )}
        {product.colorSource === 'photo' && <p className="color-src">{t('colorFromPhoto')}</p>}
        {noColor && <div className="ing-check unknown">{t('colorUnknown')}</div>}

        {profile.personalColor && RECO_SHOWN.includes(product.category) && (
          <p className={'reco-line' + (picks.length ? '' : ' none')}>
            {picks.length
              ? t('recoFor').replace('{pc}', t('pc.' + profile.personalColor)) + ' ' + picks.join(', ')
              : t('recoNone').replace('{pc}', t('pc.' + profile.personalColor))}
          </p>
        )}

        {profile.avoid.length > 0 && !hasIngredients && <div className="ing-check unknown">{t('ingUnknown')}</div>}
        {profile.avoid.length > 0 && hasIngredients && (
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
      ) : noColor ? (
        <button className="btn primary full big" onClick={onScanAgain}>
          {t('shootSwatch')}
        </button>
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
