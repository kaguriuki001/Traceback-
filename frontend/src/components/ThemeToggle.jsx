import { useEffect, useState } from "react";
export default function ThemeToggle() {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem("ksg-theme") === "dark"; }
    catch (e) { return false; }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    try { localStorage.setItem("ksg-theme", dark ? "dark" : "light"); }
    catch (e) {}
  }, [dark]);
  return (
    <button type="button" className="theme-toggle"
      onClick={() => setDark(dark ? false : true)}>
      {dark ? "Light mode" : "Dark mode"}
    </button>
  );
}
