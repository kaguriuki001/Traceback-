import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";

// Fallback if no item coords: Margaret Konia's Office
const FALLBACK_LOCATION = { lat: -1.23897, lng: 36.74440 }; 

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

function FitToMarker({ marker }) {
  const map = useMap();
  useEffect(() => { if (marker) map.setView([marker.lat, marker.lng], 17, { animate: true }); }, [marker, map]);
  return null;
}

export default function ItemMap({ item }) {
  const [userPos, setUserPos] = useState(null);
  
  // Use the item's saved coords, or fallback
  const destination = item.coords || FALLBACK_LOCATION;

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (p) => setUserPos({ lat: p.coords.latitude, lng: p.coords.longitude }), () => {}, { enableHighAccuracy: false, timeout: 5000 }
      );
    }
  }, []);

  const origin = userPos ? `${userPos.lat},${userPos.lng}` : "";
  const directionsUrl = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${origin};${destination.lat},${destination.lng}`;

  return (
    <div style={{ marginTop: 12 }}>
      <MapContainer center={[destination.lat, destination.lng]} zoom={17} scrollWheelZoom={false} style={{ height: "280px", borderRadius: "14px" }}>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        
        <Marker position={[destination.lat, destination.lng]}>
          <Popup><b>Found Here: {item.locationFound || "Campus"}</b></Popup>
        </Marker>
        
        {userPos && (
          <>
            <Marker position={[userPos.lat, userPos.lng]}><Popup>You are here</Popup></Marker>
            <Polyline positions={[[userPos.lat, userPos.lng], [destination.lat, destination.lng]]} color="#0b6b3a" weight={3} dashArray="6 6" />
          </>
        )}
        <FitToMarker marker={destination} />
      </MapContainer>
      <a className="btn primary full" href={directionsUrl} target="_blank" rel="noopener noreferrer" style={{ marginTop: 10, textDecoration: "none" }}>
        🚶 Get walking directions to {item.locationFound || "Item"}
      </a>
    </div>
  );
}