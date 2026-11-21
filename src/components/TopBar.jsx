export default function TopBar({ title, onBack, right }) {
  return (
    <div className="topbar">
      {onBack ? (
        <button className="icon-btn" onClick={onBack} aria-label="back">‹</button>
      ) : (
        <span className="icon-btn ghost" />
      )}
      <h1 className="topbar-title">{title}</h1>
      {right || <span className="icon-btn ghost" />}
    </div>
  )
}
