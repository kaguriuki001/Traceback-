import { useState } from "react";
export function useBehavior() {
  const [counts, setCounts] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ksgBehavior") || "{}"); } catch { return {}; }
  });
  const track = (id) => {
    setCounts((prev) => {
      const next = { ...prev, [id]: (prev[id] || 0) + 1 };
      localStorage.setItem("ksgBehavior", JSON.stringify(next));
      return next;
    });
  };
  const mostUsedId = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  return { track, mostUsedId, counts };
}
