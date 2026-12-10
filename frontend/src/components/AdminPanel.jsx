import { useEffect, useState } from "react";
import api from "../api/api.js";
import FloorPlanEditor from "./FloorPlanEditor.jsx";

export default function AdminPanel({ notify, onFeedbackChange }) {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [signals, setSignals] = useState({ signals: {}, recent: [] });
  const [claims, setClaims] = useState([]);
  const [feedback, setFeedback] = useState(false);

  const [loading, setLoading] = useState(true);
  const [analyticsOk, setAnalyticsOk] = useState(true);
  const [showEditor, setShowEditor] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");

  const [resetTarget, setResetTarget] = useState(null);
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [resetErr, setResetErr] = useState("");
  const [resetBusy, setResetBusy] = useState(false);

  const load = async () => {
    try {
      const a = await api.get("/analytics/summary");
      setStats(a?.data || null);
      setAnalyticsOk(!!a?.data);
    } catch { setStats(null); setAnalyticsOk(false); }

    try {
      const u = await api.get("/users");
      setUsers(Array.isArray(u.data) ? u.data : u.data?.users || []);
    } catch { setUsers([]); }

    try {
      const l = await api.get("/analytics/signals");
      setSignals(l.data || { signals: {}, recent: [] });
    } catch { setSignals({ signals: {}, recent: [] }); }

    try {
      const c = await api.get("/items/claims");
      setClaims(Array.isArray(c.data) ? c.data : []);
    } catch { setClaims([]); }

    try {
      const f = await api.get("/feedback/status");
      setFeedback(!!f.data?.enabled);
    } catch { setFeedback(false); }

    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const toggleFeedback = async () => {
    try {
      await api.post("/feedback/toggle", { enabled: !feedback });
      setFeedback(!feedback);
      onFeedbackChange?.(!feedback);
      notify?.(`Feedback ${!feedback ? "enabled" : "disabled"}`);
    } catch (e) {
      notify?.(e?.response?.data?.msg || "Toggle failed", "err");
    }
  };

  const openReset = (u) => {
    setResetTarget(u);
    setNewPw("");
    setConfirmPw("");
    setResetErr("");
  };

  const generatePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
    let out = "";
    for (let i = 0; i < 12; i++) out += chars[Math.floor(Math.random() * chars.length)];
    setNewPw(out);
    setConfirmPw(out);
    navigator.clipboard?.writeText(out).catch(() => {});
    notify?.("Generated & copied — share it securely");
  };

  const submitReset = async () => {
    setResetErr("");
    if (newPw.length < 6) return setResetErr("Password must be at least 6 characters");
    if (newPw !== confirmPw) return setResetErr("Passwords don't match");
    setResetBusy(true);
    try {
      await api.patch(`/users/${resetTarget._id}/password`, { password: newPw });
      notify?.(`Password reset for ${resetTarget.username}`);
      setResetTarget(null);
    } catch (e) {
      setResetErr(e?.response?.data?.msg || "Reset failed");
    } finally {
      setResetBusy(false);
    }
  };

  if (loading) return <div className="panel"><p>Loading analytics…</p></div>;

  const SECTIONS = [
    { id: "overview", label: "Overview",         icon: "📊" },
    { id: "claims",   label: "Claims Audit",     icon: "🔐" },
    { id: "ai",       label: "AI Learning",      icon: "🧠" },
    { id: "signals",  label: "Learning Signals", icon: "🎯" },
    { id: "map",      label: "Floor Plan Editor", icon: "🗺" },
    { id: "feedback", label: "Feedback",         icon: "💬" },
    { id: "users",    label: "Users",            icon: "👥" },
  ];

  return (
    <section style={{ display: "grid", gap: 20 }}>
      <div className="panel" style={{ padding: 10, display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 0 }}>
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            className={`tab ${activeSection === s.id ? "active" : ""}`}
            onClick={() => setActiveSection(s.id)}
            style={{ fontSize: 13, padding: "8px 16px" }}
          >
            <span style={{ marginRight: 6 }}>{s.icon}</span>{s.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {activeSection === "overview" && (
        <>
          <div className="panel">
            <h2 style={{ marginTop: 0 }}>📊 System Overview</h2>
            <div className="stat-grid">
              <div className="stat"><b>{stats?.total ?? 0}</b><span>Total Items</span></div>
              <div className="stat"><b>{stats?.open ?? 0}</b><span>Open</span></div>
              <div className="stat"><b>{stats?.claimed ?? 0}</b><span>Claimed</span></div>
              <div className="stat"><b>{stats?.collected ?? 0}</b><span>Collected</span></div>
              <div className="stat"><b>{claims.length}</b><span>Active Claims</span></div>
              <div className="stat"><b>{users.length}</b><span>Users</span></div>
            </div>
            {!analyticsOk && (
              <div className="ai-warning">
                ⚠ <code>/api/analytics/summary</code> not responding.
              </div>
            )}
          </div>
        </>
      )}

      {/* CLAIMS AUDIT */}
      {activeSection === "claims" && (
        <div className="panel">
          <h2 style={{ marginTop: 0 }}>🔐 Claims Audit</h2>
          <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 0 }}>
            Every claim with its IP address and verification status. Flagged claims have no matching lost report
            from the same email — verify manually before allowing collection.
          </p>
          {claims.length === 0 ? (
            <p className="ai-empty">No active claims.</p>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {claims.map((c) => (
                <div
                  key={c._id}
                  style={{
                    padding: 14,
                    background: "var(--bg)",
                    border: "1px solid var(--line)",
                    borderLeft: `4px solid ${c.verified ? "var(--green)" : c.flagged ? "var(--gold)" : "var(--muted)"}`,
                    borderRadius: 10,
                    display: "grid",
                    gap: 6,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                    <b>{c.title}</b>
                    <span style={{
                      fontSize: 10,
                      padding: "3px 10px",
                      borderRadius: 20,
                      fontWeight: 800,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      background: c.verified ? "var(--green-soft)" : c.flagged ? "var(--gold-soft)" : "var(--bg)",
                      color: c.verified ? "var(--green)" : c.flagged ? "#7a5c00" : "var(--muted)",
                    }}>
                      {c.verified ? "✓ Verified" : c.flagged ? "⚠ Review" : "Claimed"}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)", display: "grid", gap: 2 }}>
                    <div><b>Claimed by:</b> {c.claimedBy || "—"}</div>
                    <div><b>Claim IP:</b> <code>{c.claimIp || "—"}</code></div>
                    <div><b>User agent:</b> {c.claimUserAgent || "—"}</div>
                    <div><b>Claimed at:</b> {c.claimedAt ? new Date(c.claimedAt).toLocaleString() : "—"}</div>
                    <div><b>Reported from IP:</b> <code>{c.reportedIp || "—"}</code></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* AI */}
      {activeSection === "ai" && (
        <div className="panel ai-panel">
          <div className="ai-header">
            <div>
              <h2 style={{ marginTop: 0 }}>🧠 AI Learning Console</h2>
              <p>Every search, report, tab switch, and claim feeds the system.</p>
            </div>
            <span className="ai-badge">● LEARNING ACTIVE</span>
          </div>
          <div className="stat-grid">
            <div className="stat"><b>{stats?.total ?? 0}</b><span>Total Items</span></div>
            <div className="stat"><b>{stats?.open ?? 0}</b><span>Open</span></div>
            <div className="stat"><b>{stats?.claimed ?? 0}</b><span>Claimed</span></div>
            <div className="stat"><b>{stats?.autoMatches ?? 0}</b><span>Auto-Matches</span></div>
          </div>
          <div className="ai-grid">
            <div className="ai-card">
              <h3>Top Categories</h3>
              {stats?.topCategories?.length > 0 ? (
                <div className="ai-chips">
                  {stats.topCategories.map((c) => (
                    <span key={c.category} className="ai-chip">{c.category}<b>{c.count}</b></span>
                  ))}
                </div>
              ) : <p className="ai-empty">No categories yet.</p>}
            </div>
            <div className="ai-card">
              <h3>Top Searches</h3>
              {stats?.topSearches?.length > 0 ? (
                <ul className="ai-list">
                  {stats.topSearches.map((s, i) => (
                    <li key={i}><span>{s.q}</span><b>{s.count}×</b></li>
                  ))}
                </ul>
              ) : <p className="ai-empty">No searches yet.</p>}
            </div>
            <div className="ai-card">
              <h3>Recent Events</h3>
              {stats?.recentEvents?.length > 0 ? (
                <ul className="ai-list">
                  {stats.recentEvents.slice(0, 5).map((e, i) => (
                    <li key={i}>
                      <span>{e.type}</span>
                      <span style={{ opacity: 0.6, fontSize: 11 }}>
                        {e.at ? new Date(e.at).toLocaleDateString() : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : <p className="ai-empty">No events yet.</p>}
            </div>
          </div>
        </div>
      )}

      {/* SIGNALS */}
      {activeSection === "signals" && (
        <div className="panel">
          <h2 style={{ marginTop: 0 }}>🎯 Learning Signals</h2>
          {Object.keys(signals.signals || {}).length > 0 ? (
            <div className="stat-grid">
              {Object.entries(signals.signals).slice(0, 8).map(([k, v]) => (
                <div key={k} className="stat"><b>{v}</b><span>{k.replace(/_/g, " ")}</span></div>
              ))}
            </div>
          ) : <p className="ai-empty">No signals yet.</p>}
          {signals.recent?.length > 0 && (
            <ul className="feed-list" style={{ marginTop: 16 }}>
              {signals.recent.map((e, i) => (
                <li key={i}>
                  <b>{e.type}</b>
                  {e.meta && <span style={{ fontSize: 11, opacity: 0.65 }}> · {JSON.stringify(e.meta).slice(0, 80)}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* MAP */}
      {activeSection === "map" && (
        <div className="panel">
          <h2 style={{ marginTop: 0 }}>🗺 Floor Plan Editor</h2>
          <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 0 }}>
            Trace buildings on satellite imagery. Export GeoJSON and paste into <code>campusData.js</code>.
          </p>
          <button className="btn primary" onClick={() => setShowEditor(true)}>🎨 Open Floor Plan Editor</button>
        </div>
      )}

      {/* FEEDBACK */}
      {activeSection === "feedback" && (
        <div className="panel">
          <h2 style={{ marginTop: 0 }}>💬 Feedback System</h2>
          <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 0 }}>
            Currently <b>{feedback ? "ACTIVE" : "disabled"}</b>.
          </p>
          <button className="btn primary" onClick={toggleFeedback}>
            {feedback ? "Deactivate Feedback" : "Activate Feedback"}
          </button>
        </div>
      )}

      {/* USERS */}
      {activeSection === "users" && (
        <div className="panel">
          <h2 style={{ marginTop: 0 }}>👥 System Users</h2>
          {users.length === 0 ? <p className="ai-empty">No users.</p> : (
            <div style={{ display: "grid", gap: 8 }}>
              {users.map((u, i) => (
                <div
                  key={u._id || i}
                  style={{
                    padding: "12px 14px",
                    background: "var(--bg)",
                    border: "1px solid var(--line)",
                    borderLeft: `4px solid ${u.role === "admin" ? "var(--gold)" : u.role === "staff" ? "var(--green)" : "var(--muted)"}`,
                    borderRadius: 10,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{u.username}</div>
                    {u.email && u.email !== u.username && (
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>{u.email}</div>
                    )}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{
                      fontSize: 10,
                      padding: "4px 10px",
                      borderRadius: 20,
                      background: u.role === "admin" ? "var(--gold-soft)" : u.role === "staff" ? "var(--green-soft)" : "var(--bg)",
                      color: u.role === "admin" ? "#7a5c00" : u.role === "staff" ? "var(--green)" : "var(--muted)",
                      fontWeight: 800,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                    }}>
                      {u.role}
                    </span>
                    <button className="btn ghost tiny" onClick={() => openReset(u)}>🔑 Reset Password</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showEditor && <FloorPlanEditor onClose={() => setShowEditor(false)} />}

      {resetTarget && (
        <div className="modal-backdrop" onClick={() => setResetTarget(null)}>
          <div className="login-card" onClick={(e) => e.stopPropagation()}>
            <div className="login-header">
              <span className="login-logo">🔑</span>
              <h2>Reset Password</h2>
              <p>{resetTarget.username} · {resetTarget.role}</p>
            </div>
            <div className="login-form">
              <label>New Password
                <input type="text" autoFocus value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="min 6 characters" />
              </label>
              <label>Confirm Password
                <input type="text" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} placeholder="re-type password" />
              </label>
              {resetErr && <div className="login-err">{resetErr}</div>}
              <div className="login-actions">
                <button type="button" className="btn ghost" onClick={generatePassword}>🎲 Generate</button>
                <button type="button" className="btn ghost" onClick={() => setResetTarget(null)}>Cancel</button>
                <button type="button" className="btn primary" onClick={submitReset} disabled={resetBusy}>
                  {resetBusy ? "…" : "Reset"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}