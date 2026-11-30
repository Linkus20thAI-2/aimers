// 내 얼굴 실시간 AR — MediaPipe Face Landmarker(브라우저 안에서만 동작, 얼굴 영상은 서버로 보내지 않음)
// 전면 카메라 영상 위에 립 · 블러셔 · 아이섀도 · 베이스를 얼굴 점(478개)에 맞춰 매 프레임 그려요.
import { useEffect, useRef, useState } from 'react'
import { LIP_FINISHES } from '../data.js'

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm'
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

// MediaPipe face mesh 점 번호
const LIPS_OUTER = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146]
const LIPS_INNER = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95]
const FACE_OVAL = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
  172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
]
// 눈 위 눈꺼풀(바깥→안) + 눈썹 아래 선(바깥→안)
const EYES = [
  { lid: [33, 246, 161, 160, 159, 158, 157, 173, 133], brow: [46, 53, 52, 65, 55] },
  { lid: [263, 466, 388, 387, 386, 385, 384, 398, 362], brow: [276, 283, 282, 295, 285] },
]
const CHEEKS = [50, 280] // 볼 가운데(광대 앞쪽)
const FACE_SIDES = [234, 454] // 얼굴 폭 기준

let landmarkerPromise = null
function loadLandmarker() {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision')
      const fileset = await FilesetResolver.forVisionTasks(WASM_URL)
      const opts = (delegate) => ({
        baseOptions: { modelAssetPath: MODEL_URL, delegate },
        runningMode: 'VIDEO',
        numFaces: 1,
      })
      try {
        return await FaceLandmarker.createFromOptions(fileset, opts('GPU'))
      } catch {
        return await FaceLandmarker.createFromOptions(fileset, opts('CPU'))
      }
    })()
    landmarkerPromise.catch(() => {
      landmarkerPromise = null
    })
  }
  return landmarkerPromise
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}

function pathOf(ctx, pts, idx) {
  idx.forEach((i, k) => (k ? ctx.lineTo(pts[i].x, pts[i].y) : ctx.moveTo(pts[i].x, pts[i].y)))
  ctx.closePath()
}

/** 볼 두 곳의 피부색 평균 (메이크업 그리기 전에 읽어요) — 입술색 죽이기에 써요 */
function sampleSkin(ctx, pts, faceW) {
  try {
    const m = ctx.getTransform()
    const r = Math.max(2, Math.round(faceW * 0.02))
    let R = 0, G = 0, B = 0, n = 0
    for (const i of CHEEKS) {
      const q = m.transformPoint(new DOMPoint(pts[i].x, pts[i].y))
      const d = ctx.getImageData(Math.round(q.x) - r, Math.round(q.y) - r, r * 2, r * 2).data
      for (let k = 0; k < d.length; k += 4) {
        R += d[k]; G += d[k + 1]; B += d[k + 2]; n++
      }
    }
    return n ? `rgb(${Math.round(R / n)}, ${Math.round(G / n)}, ${Math.round(B / n)})` : null
  } catch {
    return null
  }
}

function drawMakeup(ctx, pts, makeup, faceW) {
  const { base, eye, blush, lip } = makeup
  const skin = lip?.neutral ? sampleSkin(ctx, pts, faceW) : null
  ctx.save()

  if (base) {
    ctx.globalCompositeOperation = 'soft-light'
    ctx.filter = `blur(${faceW * 0.03}px)`
    ctx.fillStyle = hexA(base.color, base.intensity * 0.55)
    ctx.beginPath()
    pathOf(ctx, pts, FACE_OVAL)
    ctx.fill()
  }

  if (eye) {
    ctx.globalCompositeOperation = 'multiply'
    ctx.filter = `blur(${faceW * 0.02}px)`
    ctx.fillStyle = hexA(eye.color, eye.intensity * 0.55)
    for (const e of EYES) {
      const lid = e.lid.map((i) => pts[i])
      // 눈썹 쪽으로 55%만 올라간 선 → 눈두덩 영역
      const top = e.brow.map((i, k) => {
        const l = lid[Math.round((k / (e.brow.length - 1)) * (lid.length - 1))]
        return { x: l.x + (pts[i].x - l.x) * 0.55, y: l.y + (pts[i].y - l.y) * 0.55 }
      })
      ctx.beginPath()
      lid.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
      ;[...top].reverse().forEach((p) => ctx.lineTo(p.x, p.y))
      ctx.closePath()
      ctx.fill()
    }
  }

  if (blush) {
    const p = blush.pos || { x: 0, y: 0, size: 100 }
    const k = faceW / 800 // 사진 모델 기준(px) → 실시간 얼굴 크기로 환산
    const r = faceW * 0.13 * (p.size / 100)
    const cx0 = (pts[FACE_SIDES[0]].x + pts[FACE_SIDES[1]].x) / 2
    ctx.globalCompositeOperation = 'multiply'
    ctx.filter = 'none'
    CHEEKS.forEach((i) => {
      const side = pts[i].x < cx0 ? -1 : 1
      const x = pts[i].x + side * p.x * k
      const y = pts[i].y + p.y * k
      // 가로로 긴 타원 모양으로 가장자리까지 부드럽게 퍼지도록, 원 그라데이션을 세로로 눌러서 그려요
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(1, 0.75)
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
      g.addColorStop(0, hexA(blush.color, blush.intensity * 0.5))
      g.addColorStop(0.6, hexA(blush.color, blush.intensity * 0.25))
      g.addColorStop(1, hexA(blush.color, 0))
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    })
  }

  if (lip) drawLip(ctx, pts, lip, faceW, skin)

  ctx.restore()
}

function lipPath(ctx, pts) {
  ctx.beginPath()
  pathOf(ctx, pts, LIPS_OUTER)
  pathOf(ctx, pts, LIPS_INNER) // 입 안쪽은 빼기(evenodd)
}

/** 제형에 따라: 덮기(source-over) → 색만 바꾸기(color) → 물들기(multiply) → 윤기(screen) */
function drawLip(ctx, pts, lip, faceW, skin) {
  const f = LIP_FINISHES[lip.finish] || LIP_FINISHES.satin
  const a = lip.intensity
  ctx.filter = `blur(${Math.max(0.8, faceW * 0.0035 * f.blur)}px)`
  if (lip.neutral) {
    // 입술색 죽이기: 붉은기 빼고(채도 낮추기) → 피부색 컨실러를 얇게 → 그 위에 제품색
    ctx.globalCompositeOperation = 'saturation'
    ctx.fillStyle = 'rgba(128, 128, 128, 0.85)'
    lipPath(ctx, pts)
    ctx.fill('evenodd')
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 0.6
    ctx.fillStyle = skin || '#d9b3a2'
    lipPath(ctx, pts)
    ctx.fill('evenodd')
    ctx.globalAlpha = 1
  }
  const layers = [
    ['source-over', f.cover],
    ['color', f.color],
    ['multiply', f.stain],
  ]
  for (const [op, k] of layers) {
    if (!k) continue
    ctx.globalCompositeOperation = op
    ctx.fillStyle = hexA(lip.color, Math.min(1, a * k))
    lipPath(ctx, pts)
    ctx.fill('evenodd')
  }
  if (f.shine) {
    // 아랫입술 가운데·윗입술 가운데에 부드러운 하이라이트
    ctx.globalCompositeOperation = 'screen'
    ctx.filter = `blur(${faceW * 0.012}px)`
    ctx.save()
    lipPath(ctx, pts)
    ctx.clip('evenodd')
    const lipW = Math.hypot(pts[291].x - pts[61].x, pts[291].y - pts[61].y)
    const spots = [
      { p: pts[17], q: pts[14], rx: 0.2, ry: 0.07, k: 1 }, // 아랫입술
      { p: pts[0], q: pts[13], rx: 0.12, ry: 0.04, k: 0.55 }, // 윗입술
    ]
    for (const s of spots) {
      const x = (s.p.x + s.q.x) / 2
      const y = (s.p.y + s.q.y) / 2
      ctx.fillStyle = `rgba(255, 255, 255, ${f.shine * s.k * Math.min(1, a + 0.3)})`
      ctx.beginPath()
      ctx.ellipse(x, y, lipW * s.rx, lipW * s.ry, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
}

export default function LiveFaceAR({ t, makeup }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const makeupRef = useRef(makeup)
  const [status, setStatus] = useState('loading') // loading | ready | noface | error | denied
  makeupRef.current = makeup

  useEffect(() => {
    let stream
    let raf = 0
    let alive = true
    let lastFace = 0

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      } catch {
        if (alive) setStatus('denied')
        return
      }
      if (!alive) return stream.getTracks().forEach((tr) => tr.stop())
      const video = videoRef.current
      video.srcObject = stream
      await video.play().catch(() => {})

      let landmarker
      try {
        landmarker = await loadLandmarker()
      } catch {
        if (alive) setStatus('error')
        return
      }
      if (!alive) return

      const loop = () => {
        if (!alive) return
        raf = requestAnimationFrame(loop)
        const canvas = canvasRef.current
        if (!canvas || video.readyState < 2) return
        const vw = video.videoWidth
        const vh = video.videoHeight
        // 캔버스를 화면 크기에 맞추고, 영상은 object-fit: cover처럼 가운데를 채워요
        const cw = canvas.clientWidth
        const ch = canvas.clientHeight
        const dpr = Math.min(2, window.devicePixelRatio || 1)
        if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
          canvas.width = Math.round(cw * dpr)
          canvas.height = Math.round(ch * dpr)
        }
        const s = Math.max(canvas.width / vw, canvas.height / vh)
        const ox = (canvas.width - vw * s) / 2
        const oy = (canvas.height - vh * s) / 2

        const ctx = canvas.getContext('2d')
        ctx.save()
        ctx.setTransform(-1, 0, 0, 1, canvas.width, 0) // 거울 모드
        ctx.drawImage(video, ox, oy, vw * s, vh * s)

        const now = performance.now()
        const res = landmarker.detectForVideo(video, now)
        const lm = res.faceLandmarks?.[0]
        if (lm) {
          const pts = lm.map((p) => ({ x: ox + p.x * vw * s, y: oy + p.y * vh * s }))
          const faceW = Math.hypot(pts[FACE_SIDES[1]].x - pts[FACE_SIDES[0]].x, pts[FACE_SIDES[1]].y - pts[FACE_SIDES[0]].y)
          drawMakeup(ctx, pts, makeupRef.current, faceW)
          lastFace = now
        }
        ctx.restore()

        const next = now - lastFace > 800 ? 'noface' : 'ready'
        setStatus((cur) => (cur === next ? cur : next))
      }
      loop()
    }
    start()

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach((tr) => tr.stop())
    }
  }, [])

  const note = {
    loading: t('arLoading'),
    noface: t('arNoFace'),
    error: t('arError'),
    denied: t('cameraDenied'),
  }[status]

  return (
    <div className="live-face">
      <video ref={videoRef} playsInline muted className="ar-source" />
      <canvas ref={canvasRef} className="ar-canvas" />
      {note && <p className={'vf-hint' + (status === 'loading' ? '' : ' warn')}>{note}</p>}
    </div>
  )
}


/**
 * 불러온 사진(이미 찍어 둔 셀카) 위에 메이크업 — 사진에서 얼굴 점을 한 번 찾고, 레이어가 바뀔 때마다 다시 그려요.
 * 사진은 이 화면 안에서만 쓰고 서버로 보내지 않아요.
 */
export function PhotoFaceAR({ t, makeup, photo, onPick }) {
  const canvasRef = useRef(null)
  const fileRef = useRef(null)
  const [img, setImg] = useState(null)
  const [pts01, setPts01] = useState(null) // 0~1 좌표 얼굴 점
  const [status, setStatus] = useState(photo ? 'loading' : 'empty') // empty | loading | ready | noface | error

  // 사진이 바뀌면: 이미지 읽기 → 얼굴 찾기
  useEffect(() => {
    if (!photo) {
      setStatus('empty')
      return
    }
    let alive = true
    setStatus('loading')
    setPts01(null)
    ;(async () => {
      const im = new Image()
      im.src = photo
      try {
        await im.decode()
      } catch {
        if (alive) setStatus('error')
        return
      }
      if (!alive) return
      setImg(im)
      try {
        const lmk = await loadLandmarker()
        const res = lmk.detectForVideo(im, performance.now())
        const lm = res.faceLandmarks?.[0]
        if (!alive) return
        setPts01(lm || null)
        setStatus(lm ? 'ready' : 'noface')
      } catch {
        if (alive) setStatus('error')
      }
    })()
    return () => {
      alive = false
    }
  }, [photo])

  // 그리기: 사진을 영역에 꽉 채우고(cover), 얼굴 점이 있으면 메이크업
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !img) return
    const draw = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(canvas.clientWidth * dpr)
      canvas.height = Math.round(canvas.clientHeight * dpr)
      const iw = img.naturalWidth
      const ih = img.naturalHeight
      const s = Math.max(canvas.width / iw, canvas.height / ih)
      const ox = (canvas.width - iw * s) / 2
      const oy = (canvas.height - ih * s) / 2
      const ctx = canvas.getContext('2d')
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, ox, oy, iw * s, ih * s)
      if (pts01) {
        const pts = pts01.map((p) => ({ x: ox + p.x * iw * s, y: oy + p.y * ih * s }))
        const faceW = Math.hypot(pts[FACE_SIDES[1]].x - pts[FACE_SIDES[0]].x, pts[FACE_SIDES[1]].y - pts[FACE_SIDES[0]].y)
        drawMakeup(ctx, pts, makeup, faceW)
      }
    }
    draw()
    window.addEventListener('resize', draw)
    return () => window.removeEventListener('resize', draw)
  }, [img, pts01, makeup])

  const pick = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const r = new FileReader()
    r.onload = () => onPick(r.result)
    r.readAsDataURL(file)
  }

  const note = {
    loading: t('arLoading'),
    noface: t('arNoFacePhoto'),
    error: t('arError'),
  }[status]

  return (
    <div className="live-face photo-face">
      {status === 'empty' ? (
        <button className="photo-pick" onClick={() => fileRef.current?.click()}>
          <span className="side-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <circle cx="9" cy="10" r="1.6" />
              <path d="M21 16l-5-5-8 9" />
            </svg>
          </span>
          <strong>{t('pickFacePhoto')}</strong>
          <span className="small">{t('pickFacePhotoHint')}</span>
        </button>
      ) : (
        <>
          <canvas ref={canvasRef} className="ar-canvas" />
          <button className="photo-change" onClick={() => fileRef.current?.click()}>
            {t('changePhoto')}
          </button>
        </>
      )}
      {note && status !== 'empty' && <p className={'vf-hint' + (status === 'loading' ? '' : ' warn')}>{note}</p>}
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
    </div>
  )
}
