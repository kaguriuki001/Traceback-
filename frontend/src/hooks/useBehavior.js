import { useCallback, useEffect, useRef, useState } from "react";
import api from "../api/api.js";

const KEY = "ksgBehavior";
const RECENT_KEY = "ksgRecentSearches";

export function useBehavior() {
  const [counts, setCounts] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; }
  });
  const queue = useRef([]);
  const timer = useRef(null);

  const flush = useCallback(() => {
    if (!queue.current.length) return;
    const batch = queue.current;
    queue.current = [];
    api.post("/analytics/events/batch", { events: batch }).catch(() => {});
  }, []);

  useEffect(() => {
    timer.current = setInterval(flush, 4000);
    return () => { clearInterval(timer.current); flush(); };
  }, [flush]);

  const track = useCallback((id, meta = {}) => {
    setCounts((prev) => {
      const next = { ...prev, [id]: (prev[id] || 0) + 1 };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      return next;
    });
    queue.current.push({ type: "ui_click", target: id, meta, at: new Date().toISOString() });
    if (queue.current.length >= 8) flush();
  }, [flush]);

  return { track, counts };
}

export function rememberSearch(q) {
  if (!q || q.length < 2) return;
  try {
    const prev = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    const next = [q, ...prev.filter((x) => x !== q)].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {}
}

export function lastSearchHint() {
  try {
    const arr = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return arr[0] || "";
  } catch { return ""; }
}
