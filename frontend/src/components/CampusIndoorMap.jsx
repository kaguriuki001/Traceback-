import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-routing-machine";
import "leaflet-routing-machine/dist/leaflet-routing-machine.css";
import {
  buildings as ALL_BUILDINGS,
  CAMPUS_CENTER,
  FLOORS,
  CATEGORY_COLORS,
} from "./campusData.js";

export default function CampusIndoorMap({ itemLocation, highlightName }) {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const geoLayer = useRef(null);
  const userMarker = useRef(null);
  const routingControl = useRef(null);

  const [floor, setFloor] = useState("G");
  const [selected, setSelected] = useState(null); // full feature
  const [satellite, setSatellite] = useState(true);
  const [userPos, setUserPos] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [routing, setRouting] = useState(false);

  /* ── init map ── */
  useEffect(() => {
    if (mapInstance.current || !mapRef.current) return;
    const map = L.map(mapRef.current, {
      center: CAMPUS_CENTER,
      zoom: 18,
      zoomControl: true,
      attributionControl: false,
    });
    mapInstance.current = map;

    return () => {
      if (routingControl.current) {
        try { map.removeControl(routingControl.current); } catch {}
        routingControl.current = null;
      }
      map.remove();
      mapInstance.current = null;
    };
  }, []);

  /* ── basemap swap ── */
  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;
    map.eachLayer((l) => {
      if (l instanceof L.TileLayer) map.removeLayer(l);
    });
    if (satellite) {
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 20 }
      ).addTo(map);
    } else {
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 20 }).addTo(map);
    }
  }, [satellite]);

  /* ── building polygons per floor ── */
  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;
    if (geoLayer.current) map.removeLayer(geoLayer.current);

    const filtered = {
      ...ALL_BUILDINGS,
      features: ALL_BUILDINGS.features.filter((f) => f.properties.floor === floor),
    };

    geoLayer.current = L.geoJSON(filtered, {
      style: (feature) => {
        const isHighlight =
          highlightName &&
          feature.properties.name.toLowerCase().includes(String(highlightName).toLowerCase());
        const color = CATEGORY_COLORS[feature.properties.category] || CATEGORY_COLORS.default;
        return {
          color: isHighlight ? "#ffffff" : color,
          weight: isHighlight ? 4 : 2,
          dashArray: isHighlight ? "6 4" : undefined,
          fillColor: color,
          fillOpacity: isHighlight ? 0.6 : 0.35,
        };
      },
      onEachFeature: (feature, layer) => {
        layer.bindTooltip(feature.properties.name, { sticky: true, direction: "top" });
        layer.on("click", () => {
          setSelected(feature);
          map.fitBounds(layer.getBounds(), { padding: [40, 40] });
        });
      },
    }).addTo(map);

    if (highlightName) {
      const target = geoLayer.current.getLayers().find((l) =>
        l.feature.properties.name.toLowerCase().includes(String(highlightName).toLowerCase())
      );
      if (target) map.fitBounds(target.getBounds(), { padding: [40, 40] });
    }
  }, [floor, highlightName]);

  /* ── geolocation ── */
  useEffect(() => {
    const map = mapInstance.current;
    if (!map || !navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (userMarker.current) map.removeLayer(userMarker.current);
        userMarker.current = L.circleMarker([latitude, longitude], {
          radius: 8, color: "#0891b2", fillColor: "#0891b2", fillOpacity: 0.9, weight: 3,
        }).addTo(map).bindTooltip("You are here");
        setUserPos([latitude, longitude]);
      },
      () => {},
      { enableHighAccuracy: true, timeout: 6000 }
    );
  }, []);

  /* ── route helpers ── */
  const buildingCenter = (feature) => {
    const coords = feature.geometry.coordinates[0];
    const lats = coords.map((c) => c[1]);
    const lngs = coords.map((c) => c[0]);
    return [
      (Math.min(...lats) + Math.max(...lats)) / 2,
      (Math.min(...lngs) + Math.max(...lngs)) / 2,
    ];
  };

  const startRoute = () => {
    const map = mapInstance.current;
    if (!map || !userPos || !selected) return;
    if (routingControl.current) {
      try { map.removeControl(routingControl.current); } catch {}
      routingControl.current = null;
    }

    const center = buildingCenter(selected);
    routingControl.current = L.Routing.control({
      waypoints: [L.latLng(userPos[0], userPos[1]), L.latLng(center[0], center[1])],
      lineOptions: {
        styles: [{ color: "#0b6b3a", weight: 5, opacity: 0.85 }],
      },
      show: false,
      addWaypoints: false,
      draggableWaypoints: false,
      fitSelectedRoutes: true,
      showAlternatives: false,
      routeWhileDragging: false,
    }).addTo(map);

    routingControl.current.on("routesfound", (e) => {
      const r = e.routes?.[0];
      if (r) {
        const km = (r.summary.totalDistance / 1000).toFixed(2);
        const min = Math.round(r.summary.totalTime / 60);
        setRouteInfo({ km, min });
      }
    });
    setRouting(true);
  };

  const clearRoute = () => {
    const map = mapInstance.current;
    if (map && routingControl.current) {
      try { map.removeControl(routingControl.current); } catch {}
      routingControl.current = null;
    }
    setRouting(false);
    setRouteInfo(null);
  };

  return (
    <div style={{ display: "grid", gap: 10 }}>
      {/* control bar */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        {FLOORS.map((f) => (
          <button
            key={f.id}
            className={`btn tiny ${floor === f.id ? "primary" : "ghost"}`}
            onClick={() => setFloor(f.id)}
          >
            {f.label}
          </button>
        ))}
        <button
          className="btn tiny ghost"
          style={{ marginLeft: "auto" }}
          onClick={() => setSatellite((s) => !s)}
        >
          {satellite ? "🗺 Street view" : "🛰 Satellite"}
        </button>
      </div>

      {/* map */}
      <div
        ref={mapRef}
        style={{
          width: "100%",
          height: 340,
          borderRadius: 12,
          overflow: "hidden",
          border: "1px solid var(--line)",
        }}
      />

      {/* legend */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", fontSize: 11, color: "var(--muted)" }}>
        {Object.entries(CATEGORY_COLORS)
          .filter(([k]) => k !== "default")
          .map(([k, c]) => (
            <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: c }} />
              {k}
            </span>
          ))}
      </div>

      {/* selected building */}
      {selected && (
        <div
          style={{
            padding: "10px 12px",
            background: "var(--bg)",
            border: "1px solid var(--line)",
            borderRadius: 10,
            fontSize: 13,
            display: "grid",
            gap: 8,
          }}
        >
          <div>
            <b>{selected.properties.name}</b>
            {selected.properties.desc && (
              <div style={{ opacity: 0.7, marginTop: 2 }}>{selected.properties.desc}</div>
            )}
            <div style={{ opacity: 0.55, marginTop: 4, fontSize: 11 }}>
              Floor {selected.properties.floor === "G" ? "Ground" : selected.properties.floor} · {selected.properties.category}
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {!routing && (
              <button
                className="btn primary tiny"
                onClick={startRoute}
                disabled={!userPos}
                title={!userPos ? "Enable location access to get directions" : "Draw route from your position"}
              >
                🧭 Get directions
              </button>
            )}
            {routing && (
              <button className="btn ghost tiny" onClick={clearRoute}>
                ✕ Clear route
              </button>
            )}
            {!userPos && (
              <span style={{ fontSize: 11, color: "var(--muted)", alignSelf: "center" }}>
                Enable location to route here
              </span>
            )}
          </div>

          {routeInfo && (
            <div style={{ fontSize: 12, color: "var(--green)", fontWeight: 700 }}>
              📏 {routeInfo.km} km · ⏱ ~{routeInfo.min} min
            </div>
          )}
        </div>
      )}

      <p style={{ fontSize: 11, color: "var(--muted)", margin: 0 }}>
        {itemLocation
          ? `📍 Marker points to: ${itemLocation}.`
          : "🛰 Showing KSG Lower Kabete. Tap a building for details."}
      </p>
    </div>
  );
}