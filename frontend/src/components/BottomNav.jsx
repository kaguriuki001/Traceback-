export default function BottomNav({ tabs, active, onChange }) {
  return (
    <nav className="bottom-nav" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={active === t.id} className={`bottom-tab ${active === t.id ? "active" : ""}`} onClick={() => onChange(t.id)}>
          <span className="bt-icon">{t.icon}</span>
          <span className="bt-label">{t.short || t.label}</span>
        </button>
      ))}
    </nav>
  );
}
