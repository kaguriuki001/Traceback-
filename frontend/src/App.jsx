import { useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { useBehavior } from "./hooks/useBehavior.js";
import { isKsgEmail } from "./api/api.js";
import Login from "./components/Login.jsx";
import ThemeToggle from "./components/ThemeToggle.jsx";
import Dashboard from "./components/Dashboard.jsx";
import ItemForm from "./components/ItemForm.jsx";
import ItemList from "./components/ItemList.jsx";
import FeedbackForm from "./components/FeedbackForm.jsx";
import AdminPanel from "./components/AdminPanel.jsx";
const TITLES = {
  dashboard: ["Dashboard", "Overview of reported items"],
  items: ["Items", "Report and browse items"],
  feedback: ["Feedback", "Tell us how it is working"],
  login: ["Login", "Login with your @ksg.ac.ke email to post or claim"],
  admin: ["Admin", "Manage users, items and feedback"],
};
function Shell() {
  const { user, logout } = useAuth();
  const { track, mostUsedId } = useBehavior();
  const [page, setPage] = useState("dashboard");
  const [refreshKey, setRefreshKey] = useState(0);
  const go = (p) => { setPage(p); if (track) track(p); };
  const canPost = Boolean(user && (user.role === "admin" || isKsgEmail(user.email)));
  const navBtn = (key, label) => (
    <button key={key} className={page === key ? "nav-item active" : "nav-item"} onClick={() => go(key)}>{label}</button>
  );
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">KSG</div>
          <div><strong>KSG Lost &amp; Found</strong><small>Smart campus system</small></div>
        </div>
        <nav className="side-nav">
          {navBtn("dashboard", "Dashboard")}
          {navBtn("items", "Items")}
          {navBtn("feedback", "Feedback")}
          {user?.role === "admin" && navBtn("admin", "Admin")}
        </nav>
        <div className="side-footer">
          {user ? (
            <>
              <div className="user-box"><strong>{user.username || user.name || "User"}</strong>
                {user.email && <div className="muted">{user.email}</div>}
                {user.role && <div className="muted">{user.role}</div>}
                {mostUsedId && <div className="muted">Most used: {mostUsedId}</div>}
              </div>
              {logout && <button className="btn-ghost" onClick={logout}>Logout</button>}
            </>
          ) : (
            <>
              <div className="user-box"><strong>Guest</strong>
                <div className="muted">Browse only. Login with @ksg.ac.ke to post or claim.</div>
              </div>
              <button className="btn-ghost" onClick={() => go("login")}>Login</button>
            </>
          )}
        </div>
      </aside>
      <div className="content">
        <header className="topbar">
          <div><h1>{(TITLES[page] || TITLES.dashboard)[0]}</h1><p>{(TITLES[page] || TITLES.dashboard)[1]}</p></div>
          <ThemeToggle />
        </header>
        {page === "login" && !user && <Login onSuccess={() => go("dashboard")} />}
        {page === "dashboard" && <Dashboard mostUsedId={mostUsedId} refreshKey={refreshKey} onNavigate={go} />}
        {page === "items" && (<>
          {canPost ? (
            <ItemForm onCreated={() => setRefreshKey((k) => k + 1)} />
          ) : (
            <div className="card">
              <h3>{user ? "Posting restricted" : "Login required to post"}</h3>
              <p className="muted">{user ? "Your account email is not @ksg.ac.ke, so you cannot post or claim. Logout and register/login with your KSG email." : "Guests can browse below. Login or register with your @ksg.ac.ke email to post an item or claim one."}</p>
              {!user && <button onClick={() => go("login")}>Login / Register</button>}
              {user && logout && <button onClick={logout}>Logout</button>}
            </div>
          )}
          <ItemList refreshKey={refreshKey} />
        </>)}
        {page === "feedback" && <FeedbackForm />}
        {page === "admin" && user?.role === "admin" && <AdminPanel />}
        {page === "admin" && user?.role !== "admin" && <div className="card"><p className="error">Admin only.</p></div>}
      </div>
    </div>
  );
}
export default function App() {
  return (<AuthProvider><Shell /></AuthProvider>);
}

