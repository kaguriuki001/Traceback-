import { useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";

export default function QRCodeCard({ url, onClose }) {
  const wrapRef = useRef(null);

  const download = () => {
    const canvas = wrapRef.current?.querySelector("canvas");
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = "ksg-lost-found-qr.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const target = url || window.location.origin;

  return (
    <div className="qr-card">
      <div className="qr-header">
        <h3>📱 Scan to open</h3>
        {onClose && (
          <button className="btn ghost tiny" onClick={onClose} aria-label="Close">
            ×
          </button>
        )}
      </div>

      <div ref={wrapRef} className="qr-canvas-wrap">
        <QRCodeCanvas
          value={target}
          size={180}
          level="H"
          includeMargin
          bgColor="#ffffff"
          fgColor="#0b6b3a"
        />
      </div>

      <p className="qr-url">{target}</p>

      <button className="btn primary tiny" onClick={download}>
        ⬇ Download PNG
      </button>
    </div>
  );
}