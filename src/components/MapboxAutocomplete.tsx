"use client";

import { useState, useEffect, useRef } from "react";
import { MapPin } from "lucide-react";

interface Suggestion {
  id: string;
  place_name: string;
  center: [number, number]; // [longitude, latitude]
}

export function MapboxAutocomplete({
  onSelectLocation,
  defaultValue = "",
}: {
  onSelectLocation: (venue: string, lat: number, lng: number) => void;
  defaultValue?: string;
}) {
  const [query, setQuery] = useState(defaultValue);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!query || query.length < 3 || !MAPBOX_TOKEN) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        // Global search endpoint without bbox restriction
        const res = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
            query
          )}.json?access_token=${MAPBOX_TOKEN}&autocomplete=true&limit=5`
        );
        const data = await res.json();
        if (data.features) {
          setSuggestions(data.features);
          setIsOpen(true);
        }
      } catch (err) {
        console.error("Geocoding error:", err);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, MAPBOX_TOKEN]);

  return (
    <div ref={wrapperRef} className="relative w-full">
      <div className="relative">
        <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          placeholder="Search global venue, stadium, or city (e.g., Wembley Stadium, London)..."
          className="w-full h-12 rounded-2xl border border-white/[0.08] bg-zinc-900/90 pl-11 pr-4 text-xs font-medium text-white placeholder:text-zinc-500 focus:border-emerald-500/50 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 backdrop-blur-xl"
        />
      </div>

      {isOpen && suggestions.length > 0 && (
        <ul className="absolute z-50 mt-2 w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-zinc-900/95 shadow-2xl backdrop-blur-2xl max-h-60 overflow-y-auto">
          {suggestions.map((item) => (
            <li
              key={item.id}
              onClick={() => {
                setQuery(item.place_name);
                setIsOpen(false);
                onSelectLocation(item.place_name, item.center[1], item.center[0]);
              }}
              className="flex items-center gap-2.5 px-4 py-3 text-xs text-zinc-300 hover:bg-emerald-500/10 hover:text-emerald-400 cursor-pointer transition-colors border-b border-white/[0.04] last:border-0"
            >
              <MapPin className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span className="line-clamp-1">{item.place_name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}