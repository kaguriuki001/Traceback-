import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../api/api.js";

export default function HiddenLogin({ onClose, notify }) {
  const { login } = useAuth();
  const [mode, setMode] = useState("login");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      if (mode === "signup") {
        if (!/@ksg\.ac\.ke$/i.test(identifier.trim())) {
          setErr("Only @ksg.ac.ke email addresses can register");
          return;
        }
        const { data } = await api.post("/auth/signup", { email: identifier.trim(), password });
        localStorage.setItem("ksgUser", JSON.stringify({
          token: data.token, role: data.role, username: data.username, email: data.email, id: data.id,
        }));
        notify?.("Account created — welcome!");
        window.location.reload();
        return;
      }
      await login(identifier.trim(), password);
      notify?.("Welcome back!");
      onClose();
    } catch (e2) {
      setErr(e2?.response?.data?.msg || "Something went wrong");
    } finally { setBusy(false); }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="login-card" onClick={(e) => e.stopPropagation()}>
        <div className="login-header">
          <span className="login-logo">KSG</span>
          <h2>{mode === "login" ? "Staff Sign-In" : "Create Staff Account"}</h2>
          <p>Kenya School of Government · Lost &amp; Found</p>
        </div>

        <form onSubmit={submit} className="login-form">
          <label>
            {mode === "login" ? "Username or KSG Email" : "KSG Email (@ksg.ac.ke)"}
            <input
              autoFocus
              type={mode === "signup" ? "email" : "text"}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={mode === "login" ? "admin  or  you@ksg.ac.ke" : "you@ksg.ac.ke"}
              required
            />
          </label>

          <label>
            Password
            <div className="pw-wrap">
              <input
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                minLength={mode === "signup" ? 6 : undefined}
                required
              />
              <button type="button" className="pw-eye" onClick={() => setShowPw(v => !v)}>
                {showPw ? "🙈" : "👁️"}
              </button>
            </div>
          </label>

          {err && <div className="login-err">{err}</div>}

          <div className="login-actions">
            <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn primary" disabled={busy}>
              {busy ? "…" : mode === "login" ? "Sign In" : "Create Account"}
            </button>
          </div>
        </form>

        <p className="login-hint login-switch" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setErr(""); }}>
          {mode === "login" ? "New here? Register with KSG email →" : "← Back to sign in"}
        </p>

        {mode === "login" && (
          <p className="login-hint">admin · AdminPass123&nbsp;·&nbsp;staff · StaffPass123</p>
        )}
      </div>
    </div>
  );
}