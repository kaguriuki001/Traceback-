import { useCallback, useEffect, useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import api, { trackEvent, getSuggestions } from "./api/api.js";
import ItemCard from "./components/ItemCard.jsx";
import ReportForm from "./components/ReportForm.jsx";
import ReportLostForm from "./components/ReportLostForm.jsx";
import AdminPanel from "./components/AdminPanel.jsx";
import FeedbackModal from "./components/FeedbackModal.jsx";
import HiddenLogin from "./components/HiddenLogin.jsx";
import AccessibilityWidget from "./components/AccessibilityWidget.jsx";
import QRCodeCard from "./components/QRCodeCard.jsx";

function Shell() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === "admin";
  const isStaff = user?.role === "staff" || isAdmin;

  const [tab, setTab] = useState("browse");
  const [items, setItems] = useState([]);
  const [filters, setFilters] = useState({ q: "", category: "" });
  const [suggestions, setSuggestions] = useState([]);
  const [busy, setBusy] = useState(true);
  const [toast, setToast] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackEnabled, setFeedbackEnabled] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [dark, setDark] = useState(() => (localStorage.getItem("ksgTheme") || "light") === "dark");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    localStorage.setItem("ksgTheme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    api.get("/feedback/status").then(r => setFeedbackEnabled(!!r.data.enabled)).catch(() => {});
  }, []);

  const notify = (text, kind = "ok") => {
    setToast({ text, kind });
    setTimeout(() => setToast(null), 3500);
  };

  const loadItems = useCallback(async () => {
    setBusy(true);
    try {
      const { data } = await api.get("/items", { params: filters });
      setItems(Array.isArray(data) ? data : []);
    } catch {
      notify("Failed to load items", "err");
    } finally {
      setBusy(false);
    }
  }, [filters]);

  useEffect(() => { loadItems(); }, [loadItems]);

  const onSearchChange = async (v) => {
    setFilters({ ...filters, q: v });
    trackEvent("search", { q: v });
    if (v.length >= 3) setSuggestions(await getSuggestions(v));
    else setSuggestions([]);
  };

  const tabs = [
    { id: "browse", label: "Browse" },
    { id: "lost", label: "Report Lost" },
    ...(isStaff ? [{ id: "report", label: "Report Found" }] : []),
    ...(isAdmin ? [{ id: "admin", label: "Admin Console" }] : []),
  ];

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" onClick={() => setShowLogin(true)} title="Staff Login">KSG</span>
          <div>
            <h1>Lost &amp; Found</h1>
            <p>Kenya School of Government</p>
          </div>
        </div>

        <div className="topbar-actions">
          {feedbackEnabled && (
            <button className="btn ghost" onClick={() => setShowFeedback(true)}>Feedback</button>
          )}
          <button className="theme-toggle" onClick={() => setDark(d => !d)} title={dark ? "Light mode" : "Dark mode"}>
            {dark ? "☀️" : "🌙"}
          </button>
          <button className="btn ghost" onClick={() => setShowQR(s => !s)} title="QR Code">
            📱
          </button>
          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--green)" }}>
                {user.username} ({user.role})
              </span>
              <button className="btn ghost" style={{ padding: "6px 10px", fontSize: 12 }} onClick={logout}>
                Log out
              </button>
            </div>
          ) : (
            <button onClick={() => setShowLogin(true)} title="Staff Login"
              style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, opacity: 0.6 }}>
              🔒
            </button>
          )}
        </div>
      </header>

      <nav className="tabs">
        {tabs.map(t => (
          <button key={t.id} className={`tab ${tab === t.id ? "active" : ""}`}
            onClick={() => { setTab(t.id); trackEvent("tab_switch", { tab: t.id }); }}>
            {t.label}
          </button>
        ))}
      </nav>

      <main>
        {tab === "browse" && (
          <section>
            <div className="filters">
              <div style={{ flex: 1 }}>
                <input placeholder="Search…" value={filters.q}
                  onChange={e => onSearchChange(e.target.value)} />
                {suggestions.length > 0 && (
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>
                    Did you mean:&nbsp;
                    {suggestions.map(s => (
                      <button key={s} className="btn tiny ghost" style={{ marginLeft: 6 }}
                        onClick={() => { setFilters({ ...filters, q: s }); setSuggestions([]); }}>
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {busy ? <p>Loading…</p> : (
              <div className="grid">
                {items.length === 0 && <div className="empty-state"><h3>No items found</h3></div>}
                {items.map(i => (
                  <ItemCard key={i._id} item={i} user={user} notify={notify} onChanged={loadItems} />
                ))}
              </div>
            )}
          </section>
        )}
        {tab === "lost" && (
          <section className="panel">
            <ReportLostForm notify={notify} onDone={async () => { await new Promise(r => setTimeout(r, 250)); await loadItems(); setTab("browse"); }} />
          </section>
        )}
        {tab === "report" && isStaff && (
          <section className="panel">
            <ReportForm notify={notify} onDone={async () => { await new Promise(r => setTimeout(r, 250)); await loadItems(); setTab("browse"); }} />
          </section>
        )}
        {tab === "admin" && isAdmin && (
          <AdminPanel notify={notify} onFeedbackChange={setFeedbackEnabled} />
        )}
      </main>

      {showFeedback && <FeedbackModal onClose={() => setShowFeedback(false)} notify={notify} />}
      {showLogin && <HiddenLogin onClose={() => setShowLogin(false)} notify={notify} />}

      {showQR && (
        <>
          <div
            onClick={() => setShowQR(false)}
            style={{ position: "fixed", inset: 0, zIndex: 400, background: "rgba(0,0,0,0.25)" }}
          />
          <div style={{ position: "fixed", top: 90, right: 24, zIndex: 500 }}>
            <QRCodeCard url={window.location.origin} onClose={() => setShowQR(false)} />
          </div>
        </>
      )}

      {toast && <div className={`toast ${toast.kind}`}>{toast.text}</div>}
      <AccessibilityWidget />
    </div>
  );
}

export default function App() {
  return <AuthProvider><Shell /></AuthProvider>;
}