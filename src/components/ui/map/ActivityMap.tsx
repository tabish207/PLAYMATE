"use client";

import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { SPORTS_CATALOG } from "@/lib/constants/sports";

interface ActivityMapPoint {
  id: string;
  title: string;
  sportId: string;
  lat: number;
  lng: number;
  area: string;
  venueName: string | null;
  pricePkr: number;
}

interface ActivityMapProps {
  activities: ActivityMapPoint[];
  selectedActivityId?: string | null;
  onSelectActivity?: (id: string) => void;
}

const ISLAMABAD_CENTER: [number, number] = [73.0479, 33.6844];

export function ActivityMap({ activities, selectedActivityId, onSelectActivity }: ActivityMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);

  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    if (!token || !mapContainerRef.current) return;

    mapboxgl.accessToken = token;

    if (!mapRef.current) {
      mapRef.current = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: "mapbox://styles/mapbox/light-v11",
        center: ISLAMABAD_CENTER,
        zoom: 12.5,
      });

      mapRef.current.addControl(new mapboxgl.NavigationControl(), "top-right");
    }

    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    activities.forEach((act) => {
      const sport = SPORTS_CATALOG.find((s) => s.id === act.sportId);
      const color = sport?.color ?? "#FF665A";

      const lng = act.lng || 73.04 + (Math.random() - 0.5) * 0.08;
      const lat = act.lat || 33.69 + (Math.random() - 0.5) * 0.08;

      const el = document.createElement("div");
      el.className = "marker-pin";
      el.style.backgroundColor = color;
      el.style.width = "28px";
      el.style.height = "28px";
      el.style.borderRadius = "50%";
      el.style.border = "3px solid #FFFFFF";
      el.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)";
      el.style.cursor = "pointer";

      const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
        <div style="font-family: inherit; padding: 4px;">
          <span style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #5C5C58;">${sport?.name ?? act.sportId}</span>
          <h4 style="font-size: 14px; font-weight: 800; color: #242424; margin: 2px 0;">${act.title}</h4>
          <p style="font-size: 12px; color: #5C5C58; margin: 0;">${act.venueName || "Venue decided together"} (${act.area})</p>
          <a href="/activities/${act.id}" style="display: inline-block; margin-top: 6px; font-size: 11px; font-weight: 700; color: #FF665A; text-decoration: underline;">View Match &rarr;</a>
        </div>
      `);

      const marker = new mapboxgl.Marker(el)
        .setLngLat([lng, lat])
        .setPopup(popup)
        .addTo(mapRef.current!);

      el.addEventListener("click", () => {
        onSelectActivity?.(act.id);
      });

      markersRef.current.push(marker);
    });
  }, [activities, onSelectActivity]);

  return (
    <div className="relative h-full w-full min-h-[450px] overflow-hidden rounded-3xl border border-[#E5E3DC]">
      <div ref={mapContainerRef} className="absolute inset-0 h-full w-full" />
      {!process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#FAF8F3]/90 p-6 text-center backdrop-blur-xs">
          <p className="text-sm font-extrabold text-[#242424]">Mapbox Token Missing</p>
          <p className="mt-1 max-w-xs text-xs text-[#5C5C58]">
            Add your `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` in `.env.local` to render interactive Mapbox tiles.
          </p>
        </div>
      )}
    </div>
  );
}