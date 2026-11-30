// 내 얼굴 실시간 AR — MediaPipe Face Landmarker(브라우저 안에서만 동작, 얼굴 영상은 서버로 보내지 않음)
// 전면 카메라 영상 위에 립 · 블러셔 · 아이섀도 · 베이스를 얼굴 점(478개)에 맞춰 매 프레임 그려요.
import { useEffect, useRef, useState } from 'react'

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

function drawMakeup(ctx, pts, makeup, faceW) {
  const { base, eye, blush, lip } = makeup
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

  if (lip) {
    ctx.globalCompositeOperation = 'multiply'
    ctx.filter = `blur(${Math.max(1, faceW * 0.004)}px)`
    ctx.fillStyle = hexA(lip.color, lip.intensity * 0.75)
    ctx.beginPath()
    pathOf(ctx, pts, LIPS_OUTER)
    pathOf(ctx, pts, LIPS_INNER) // 입 안쪽은 빼기(evenodd)
    ctx.fill('evenodd')
  }

  ctx.restore()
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
