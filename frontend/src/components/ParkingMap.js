import React, { useState, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { fetchNearbyLots } from "../api";

// Fix Leaflet default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

// Blue dot icon for user location
const userIcon = L.divIcon({
  className: "user-location-icon",
  html: `<div style="
    width: 18px;
    height: 18px;
    background: #3b82f6;
    border-radius: 50%;
    border: 3px solid white;
    box-shadow: 0 0 8px rgba(0,0,255,0.6);
  "></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

// Colored parking markers
function getMarkerIcon(lot) {
  const pct = lot.available_count / lot.slot_count;
  let color;
  if (pct <= 0) color = "#6b7280";
  else if (pct < 0.2) color = "#ef4444";
  else if (pct < 0.5) color = "#f59e0b";
  else color = "#22c55e";

  return L.divIcon({
    className: "custom-marker",
    html: `<div style="
      background: ${color};
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 11px;
      font-weight: bold;
    ">${lot.available_count}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export default function ParkingMap({ lots, onSelectLot }) {
  const [userLocation, setUserLocation] = useState(null);
  const [nearbyLots, setNearbyLots] = useState([]);
  const mapRef = useRef();

  const center = [33.749, -84.388];

  const handleFindParking = () => {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const coords = [latitude, longitude];

        setUserLocation(coords);

        const map = mapRef.current;
        if (map) map.setView(coords, 16);

        const results = await fetchNearbyLots(latitude, longitude, 1.0);
        setNearbyLots(results);
      },
      (err) => {
        console.error("Location error:", err);
        alert("Unable to access your location.");
      },
      { enableHighAccuracy: true }
    );
  };

  return (
    <>
      {/* Find Parking Button */}
      <button
        onClick={handleFindParking}
        style={{
          position: "absolute",
          zIndex: 1000,
          top: "10px",
          left: "10px",
          padding: "10px 14px",
          background: "#2563eb",
          color: "white",
          borderRadius: "8px",
          border: "none",
          cursor: "pointer",
          fontWeight: "bold",
        }}
      >
        Find Parking Near Me
      </button>

      <MapContainer
        center={center}
        zoom={14}
        className="parking-map"
        scrollWheelZoom={true}
        whenCreated={(map) => (mapRef.current = map)}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* User Location Marker */}
        {userLocation && (
          <Marker position={userLocation} icon={userIcon}>
            <Popup>You are here</Popup>
          </Marker>
        )}

        {/* Nearby Lots */}
        {nearbyLots.map((lot) => (
          <Marker
            key={`nearby-${lot.id}`}
            position={[lot.latitude, lot.longitude]}
            icon={getMarkerIcon(lot)}
            eventHandlers={{ click: () => onSelectLot(lot) }}
          >
            <Popup>
              <h3>{lot.name}</h3>
              <p>{lot.address}</p>
              <p><strong>${lot.hourly_price.toFixed(2)}/hr</strong></p>
              <p>{lot.available_count}/{lot.slot_count} spots available</p>
            </Popup>
          </Marker>
        ))}

        {/* All Lots */}
        {lots.map((lot) => (
          <Marker
            key={lot.id}
            position={[lot.latitude, lot.longitude]}
            icon={getMarkerIcon(lot)}
            eventHandlers={{ click: () => onSelectLot(lot) }}
          >
            <Popup>
              <h3>{lot.name}</h3>
              <p>{lot.address}</p>
              <p><strong>${lot.hourly_price.toFixed(2)}/hr</strong></p>
              <p>{lot.available_count}/{lot.slot_count} spots available</p>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </>
  );
}
