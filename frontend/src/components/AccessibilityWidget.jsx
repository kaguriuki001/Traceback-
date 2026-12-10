import { useEffect, useRef, useState } from "react";

const STORAGE_KEY = "ksgA11y";

const defaults = {
  zoomLevel: 100,
  highContrast: false,
  reduceMotion: false,
  underlineLinks: false,
};

const PRESETS = [100, 150, 200, 300, 500, 750, 1000];

export default function AccessibilityWidget() {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(() => {
    try {
      return { ...defaults, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
    } catch {
      return defaults;
    }
  });
  const [speaking, setSpeaking] = useState(false);
  const fabRef = useRef(null);
  const panelRef = useRef(null);

  /* ═══ Apply zoom + modes — via JS, not CSS vars ═══ */
  useEffect(() => {
    const root = document.documentElement;
    const factor = settings.zoomLevel / 100;
    const inv = 1 / factor;

    // REAL zoom on the whole page (works in Chrome, Edge, Safari, FF 126+)
    root.style.zoom = String(factor);

    // Counter-zoom the widget so it stays native size at any page zoom
    if (fabRef.current) fabRef.current.style.zoom = String(inv);
    if (panelRef.current) panelRef.current.style.zoom = String(inv);

    // Mode classes
    root.classList.toggle("a11y-high-contrast", settings.highContrast);
    root.classList.toggle("a11y-reduce-motion", settings.reduceMotion);
    root.classList.toggle("a11y-underline-links", settings.underlineLinks);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings, open]); // `open` because the panel only exists when open

  /* escape closes */
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const update = (patch) => setSettings((s) => ({ ...s, ...patch }));

  const readAloud = () => {
    if (!("speechSynthesis" in window)) {
      alert("Your browser doesn't support text-to-speech");
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const target = document.querySelector("main") || document.body;
    const text = (target.innerText || "").slice(0, 4000);
    if (!text.trim()) return;
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1;
    utter.pitch = 1;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
    setSpeaking(true);
  };

  const reset = () => {
    setSettings(defaults);
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  return (
    <>
      <button
        ref={fabRef}
        className="a11y-fab"
        onClick={() => setOpen((o) => !o)}
        aria-label="Accessibility settings"
        aria-expanded={open}
        title="Accessibility"
        type="button"
      >
        ♿
      </button>

      {open && (
        <div ref={panelRef} className="a11y-panel" role="dialog" aria-label="Accessibility settings">
          <div className="a11y-panel-head">
            <h4>Accessibility</h4>
            <button
              className="a11y-close"
              onClick={() => setOpen(false)}
              aria-label="Close accessibility panel"
              type="button"
            >
              ×
            </button>
          </div>

          {/* ── ZOOM ── */}
          <div className="a11y-row">
            <div className="a11y-row-label">
              <span>Zoom</span>
              <b>{settings.zoomLevel}%</b>
            </div>
            <input
              type="range"
              min="100"
              max="1000"
              step="25"
              value={settings.zoomLevel}
              onChange={(e) => update({ zoomLevel: Number(e.target.value) })}
            />
          </div>

          {/* ── PRESETS ── */}
          <div className="a11y-presets">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                className={`a11y-preset ${settings.zoomLevel === p ? "active" : ""}`}
                onClick={() => update({ zoomLevel: p })}
              >
                {p}%
              </button>
            ))}
          </div>

          <label className="a11y-check">
            <input
              type="checkbox"
              checked={settings.highContrast}
              onChange={(e) => update({ highContrast: e.target.checked })}
            />
            High contrast
          </label>

          <label className="a11y-check">
            <input
              type="checkbox"
              checked={settings.reduceMotion}
              onChange={(e) => update({ reduceMotion: e.target.checked })}
            />
            Reduce motion
          </label>

          <label className="a11y-check">
            <input
              type="checkbox"
              checked={settings.underlineLinks}
              onChange={(e) => update({ underlineLinks: e.target.checked })}
            />
            Underline links
          </label>

          <button
            className={`a11y-action ${speaking ? "danger" : "primary"}`}
            onClick={readAloud}
            type="button"
          >
            {speaking ? "⏹ Stop reading" : "🔊 Read page aloud"}
          </button>

          <button className="a11y-action ghost" onClick={reset} type="button">
            ↺ Reset all
          </button>

          <p style={{ fontSize: 10, color: "var(--muted)", margin: 0, lineHeight: 1.4 }}>
            Zoom scales the whole page — text, buttons, images, everything.
            The ♿ button stays small so you can always reach it.
          </p>
        </div>
      )}
    </>
  );
}