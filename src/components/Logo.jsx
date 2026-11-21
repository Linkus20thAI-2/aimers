export default function Logo({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="aimers-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#38bdf8" />
          <stop offset="1" stopColor="#a3e635" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="18" fill="url(#aimers-logo)" />
      <circle cx="32" cy="29" r="12" fill="none" stroke="#fff" strokeWidth="4" />
      <circle cx="32" cy="29" r="4" fill="#fff" />
      <path d="M20 48 Q32 54 44 48" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  )
}
