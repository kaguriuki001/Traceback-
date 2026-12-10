export default function Lightbox({ src, alt, onClose }) {
  if (!src) return null;
  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true">
      <img className="lightbox-img" src={src} alt={alt || "item"} onClick={(e) => e.stopPropagation()} />
      <button className="btn ghost lightbox-close" onClick={onClose} aria-label="Close">x</button>
    </div>
  );
}
