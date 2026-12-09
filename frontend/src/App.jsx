import { useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { useBehavior } from "./hooks/useBehavior.js";
import Login from "./components/Login.jsx";
import ThemeToggle from "./components/ThemeToggle.jsx";
import Dashboard from "./components/Dashboard.jsx";
import ItemForm from "./components/ItemForm.jsx";
import ItemList from "./components/ItemList.jsx";
import FeedbackForm from "./components/FeedbackForm.jsx";
const TITLES = {
  dashboard: ["Dashboard", "Overview of reported items"],
  items: ["Items", "Report and browse items"],
  feedback: ["Feedback", "Tell us how it is working"],
};
function Shell() {
  const { user, logout } = useAuth();
  const { track, mostUsedId } = useBehavior();
  const [page, setPage] = useState("dashboard");
  const [refreshKey, setRefreshKey] = useState(0);
  const go = (p) => { setPage(p); if (track) track(p); };
  if (!user) return (
    <div className="login-wrap">
      <div style={{ position: "absolute", top: 16, right: 16 }}><ThemeToggle /></div>
      <Login />
    </div>
  );
  const navBtn = (key, label) => (
    <button key={key} className={page === key ? "nav-item active" : "nav-item"} onClick={() => go(key)}>{label}</button>
  );
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">KSG</div>
          <div><strong>KSG Lost & Found</strong><small>Smart campus system</small></div>
        </div>
        <nav className="side-nav">
          {navBtn("dashboard", "Dashboard")}
          {navBtn("items", "Items")}
          {navBtn("feedback", "Feedback")}
        </nav>
        <div className="side-footer">
          <div className="user-box"><strong>{user.username || user.name || "User"}</strong>
            {mostUsedId && <div className="muted">Most used: {mostUsedId}</div>}
          </div>
          {logout && <button className="btn-ghost" onClick={logout}>Logout</button>}
        </div>
      </aside>
      <div className="content">
        <header className="topbar">
          <div><h1>{TITLES[page][0]}</h1><p>{TITLES[page][1]}</p></div>
          <ThemeToggle />
        </header>
        {page === "dashboard" && <Dashboard mostUsedId={mostUsedId} refreshKey={refreshKey} onNavigate={go} />}
        {page === "items" && (<>
          <ItemForm onCreated={() => setRefreshKey((k) => k + 1)} />
          <ItemList refreshKey={refreshKey} />
        </>)}
        {page === "feedback" && <FeedbackForm />}
      </div>
    </div>
  );
}
export default function App() {
  return (<AuthProvider><Shell /></AuthProvider>);
}
