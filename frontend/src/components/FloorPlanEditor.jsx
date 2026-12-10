import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { CAMPUS_CENTER } from "./campusData.js";

export default function FloorPlanEditor({ onClose }) {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const drawLayer = useRef(null);
  const verts = useRef([]);
  const previewLine = useRef(null);

  const [draft, setDraft] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [feature, setFeature] = useState({ name: "", floor: "G", category: "facility", desc: "" });
  const [collection, setCollection] = useState({ type: "FeatureCollection", features: [] });

  useEffect(() => {
    if (mapInstance.current || !mapRef.current) return;
    const map = L.map(mapRef.current, {
      center: CAMPUS_CENTER,
      zoom: 19,
      zoomControl: true,
    });
    mapInstance.current = map;

    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      { maxZoom: 20 }
    ).addTo(map);

    drawLayer.current = L.layerGroup().addTo(map);

    /* click → add vertex */
    map.on("click", (e) => {
      const { lat, lng } = e.latlng;
      verts.current.push([lng, lat]);
      setDraft([...verts.current]);
      L.circleMarker([lat, lng], {
        radius: 5, color: "#c9a227", fillColor: "#c9a227", fillOpacity: 1,
      }).addTo(drawLayer.current);

      /* redraw preview line */
      if (previewLine.current) map.removeLayer(previewLine.current);
      if (verts.current.length > 1) {
        previewLine.current = L.polyline(
          verts.current.map(([x, y]) => [y, x]),
          { color: "#c9a227", weight: 2, dashArray: "4 4" }
        ).addTo(map);
      }
    });

    /* double-click → close polygon */
    map.on("dblclick", (e) => {
      e.originalEvent.preventDefault();
      if (verts.current.length >= 3) setShowForm(true);
    });

    return () => { map.remove(); mapInstance.current = null; };
  }, []);

  const saveFeature = () => {
    if (!feature.name) return;
    const coords = [...verts.current];
    coords.push(coords[0]); // close ring
    const f = {
      type: "Feature",
      properties: { ...feature },
      geometry: { type: "Polygon", coordinates: [coords] },
    };
    const next = {
      ...collection,
      features: [...collection.features, f],
    };
    setCollection(next);
    drawLayer.current.clearLayers();
    L.geoJSON(f, {
      style: { color: "#0b6b3a", weight: 2, fillOpacity: 0.3 },
    })
      .bindTooltip(feature.name, { sticky: true })
      .addTo(drawLayer.current);
    verts.current = [];
    setDraft([]);
    setShowForm(false);
    setFeature({ name: "", floor: "G", category: "facility", desc: "" });
  };

  const cancelDraft = () => {
    verts.current = [];
    setDraft([]);
    drawLayer.current.clearLayers();
    if (previewLine.current) mapInstance.current.removeLayer(previewLine.current);
    setShowForm(false);
  };

  const exportJSON = async () => {
    const text = JSON.stringify(collection, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      alert("GeoJSON copied to clipboard. Paste into campusData.js as `features` array.");
    } catch {
      prompt("Copy this JSON manually:", text);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--card)",
          borderRadius: 16,
          border: "1px solid var(--line)",
          padding: 20,
          width: "100%",
          maxWidth: 900,
          maxHeight: "90vh",
          overflow: "auto",
          display: "grid",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0 }}>🗺 Floor Plan Editor</h2>
          <button className="btn ghost tiny" onClick={onClose}>Close</button>
        </div>
        <p style={{ fontSize: 12, color: "var(--muted)", margin: 0 }}>
          Click to place vertices · double-click to close the polygon · fill the form · save.
          Exported JSON replaces the `features` array in <code>campusData.js</code>.
        </p>

        <div
          ref={mapRef}
          style={{ width: "100%", height: 420, borderRadius: 12, border: "1px solid var(--line)" }}
        />

        <div style={{ fontSize: 12, color: "var(--muted)" }}>
          Vertices placed: <b>{draft.length}</b>
          {draft.length > 0 && (
            <button className="btn ghost tiny" style={{ marginLeft: 10 }} onClick={cancelDraft}>
              Clear draft
            </button>
          )}
        </div>

        {showForm && (
          <div className="panel" style={{ marginBottom: 0 }}>
            <h3 style={{ marginTop: 0 }}>Save this building / room</h3>
            <div style={{ display: "grid", gap: 10 }}>
              <label className="form-field">
                <span>Name *</span>
                <input value={feature.name} onChange={(e) => setFeature({ ...feature, name: e.target.value })} />
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <label className="form-field">
                  <span>Floor</span>
                  <select value={feature.floor} onChange={(e) => setFeature({ ...feature, floor: e.target.value })}>
                    <option value="G">Ground</option>
                    <option value="1">Floor 1</option>
                    <option value="2">Floor 2</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>Category</span>
                  <select value={feature.category} onChange={(e) => setFeature({ ...feature, category: e.target.value })}>
                    <option value="office">office</option>
                    <option value="academic">academic</option>
                    <option value="facility">facility</option>
                    <option value="residential">residential</option>
                    <option value="security">security</option>
                    <option value="medical">medical</option>
                  </select>
                </label>
              </div>
              <label className="form-field">
                <span>Description</span>
                <input value={feature.desc} onChange={(e) => setFeature({ ...feature, desc: e.target.value })} />
              </label>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn ghost" onClick={cancelDraft}>Cancel</button>
                <button className="btn primary" onClick={saveFeature}>Save building</button>
              </div>
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn primary" onClick={exportJSON} disabled={collection.features.length === 0}>
            📋 Export {collection.features.length} building(s)
          </button>
          <button className="btn ghost" onClick={() => { setCollection({ type: "FeatureCollection", features: [] }); drawLayer.current.clearLayers(); }}>
            Reset all
          </button>
        </div>
      </div>
    </div>
  );
}