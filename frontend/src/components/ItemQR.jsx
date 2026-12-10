import { QRCodeCanvas } from "qrcode.react";

export default function ItemQR({ item, size = 140 }) {
  const url = window.location.origin; // Points to the web app itself
  return (
    <div style={{ marginTop: 12, padding: 16, background: "var(--bg)", borderRadius: 12, display: "flex", gap: 16, alignItems: "center", border: "1px solid var(--line)" }}>
      <QRCodeCanvas value={url} size={size} level="M" includeMargin />
      <div>
        <div style={{ fontWeight: 700, fontSize: 14, color: "var(--ink)" }}>Scan to open Web App</div>
        <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>{url}</div>
      </div>
    </div>
  );
}