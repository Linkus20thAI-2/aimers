// 뷰테스터 로고 — 추천안 A "스캔 칩" (Figma: 브랜드 — 로고·마스코트)
// 스캔 테두리(찍기) + 반만 칠해진 색 칩(바르기 전/후)
export default function Logo({ size = 40, dark = false }) {
  const ink = dark ? '#FFFFFF' : '#1C1B1A'
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="0" y="0" width="64" height="64" rx="18" fill={dark ? '#1C1B1A' : '#FFFFFF'} />
      <g fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 24 V18 a4 4 0 0 1 4 -4 H24" />
        <path d="M40 14 H46 a4 4 0 0 1 4 4 V24" />
        <path d="M50 40 V46 a4 4 0 0 1 -4 4 H40" />
        <path d="M24 50 H18 a4 4 0 0 1 -4 -4 V40" />
        <rect x="24" y="22" width="16" height="20" rx="4" />
      </g>
      <rect x="32" y="24" width="6" height="16" rx="1.5" fill="#2D4BD8" />
    </svg>
  )
}

// 글자 로고: "뷰테스터" + 포인트 색 점
export function Wordmark({ className = 'brand' }) {
  return (
    <span className={className}>
      뷰테스터<span className="dot">.</span>
    </span>
  )
}
