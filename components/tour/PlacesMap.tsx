"use client";

import Link from "next/link";
import { useMemo } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";

export type MapPlace = { slug: string; name: string; area: string; lat: number; lng: number; has360: boolean };

const pin = (has360: boolean) =>
  L.divIcon({
    className: "",
    html: `<span style="display:grid;place-items:center;width:34px;height:34px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:${
      has360 ? "linear-gradient(135deg,#ffd54a,#f5b800)" : "linear-gradient(135deg,#4a98f7,#1460d4)"
    };box-shadow:0 6px 14px rgb(0 0 0 / .35);border:2px solid #fff"><span style="transform:rotate(45deg);font:800 11px/1 sans-serif;color:${
      has360 ? "#3b2a00" : "#fff"
    }">${has360 ? "360" : "●"}</span></span>`,
    iconSize: [34, 34],
    iconAnchor: [4, 34],
    popupAnchor: [13, -30],
  });

export function PlacesMap({ places }: { places: MapPlace[] }) {
  const icons = useMemo(() => ({ yes: pin(true), no: pin(false) }), []);
  const bounds = useMemo(() => L.latLngBounds(places.map((p) => [p.lat, p.lng] as [number, number])).pad(0.15), [places]);
  if (!places.length) return null;
  return (
    <MapContainer bounds={bounds} scrollWheelZoom={false} className="h-[420px] w-full rounded-3xl ring-1 ring-white/70" aria-label="Bản đồ các địa điểm di sản">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {places.map((p) => (
        <Marker key={p.slug} position={[p.lat, p.lng]} icon={p.has360 ? icons.yes : icons.no} title={p.name}>
          <Popup>
            <strong>{p.name}</strong>
            <br />
            <span>{p.area}</span>
            <br />
            <Link href={`/kham-pha/${p.slug}`}>{p.has360 ? "Tham quan 360° →" : "Xem hồ sơ di sản →"}</Link>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
