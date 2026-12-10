import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "../context/AuthContext.jsx";
import { errMsg } from "../api/api.js";

export default function Login() {
  const { login, googleLogin, googleEnabled } = useAuth();
  const [form, setForm] = useState({ username: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try { await login(form.username, form.password); }
    catch (err) { setError(errMsg(err, "Could not sign in")); }
    finally { setBusy(false); }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="logo big">KSG</div>
        <h1>Lost &amp; Found Corner</h1>
        <p className="muted">Kenya School of Government</p>
        {error && <div className="error">{error}</div>}
        {googleEnabled && (
          <div className="google-wrap">
            <GoogleLogin onSuccess={(r) => googleLogin(r.credential).catch((e) => setError(errMsg(e, "Google failed")))} onError={() => setError("Google sign-in failed")} theme="outline" size="large" width="340" text="signin_with" />
            <div className="divider"><span>or use a username</span></div>
          </div>
        )}
        <form onSubmit={submit}>
          <label>Username</label>
          <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
          <label>Password</label>
          <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          <button className="btn primary full" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
        </form>
      </div>
    </div>
  );
}
