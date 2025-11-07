"use client";
import { useState } from "react";

type Props = {
  onPick: (p: { lat: number; lng: number; label: string }) => void;
};

export default function DestinationSearch({ onPick }: Props) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<{display_name:string, lat:string, lon:string}[]>([]);
  const [loading, setLoading] = useState(false);

  async function search() {
    if (!q.trim()) return;
    setLoading(true);
    try {
      // Nominatim: para prototipo. En producción usa Mapbox/Google.
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=5`;
      const r = await fetch(url, { headers: { "Accept": "application/json" } });
      const j = await r.json();
      setResults(j || []);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <label className="text-sm text-neutral-400">Destino</label>
      <div className="flex gap-3">
        <div className="relative flex-1">
          <input
            value={q}
            onChange={e=>setQ(e.target.value)}
            onKeyDown={(e)=> { if (e.key === 'Enter') search(); }}
            placeholder="Calle, número, barrio…"
            className="w-full rounded-2xl bg-neutral-900 border border-neutral-800 px-4 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-accent"
          />
          {q && (
            <button
              onClick={()=>{ setQ(''); setResults([]); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 text-base"
              aria-label="Limpiar"
            >✕</button>
          )}
        </div>
        <button onClick={search} className="rounded-2xl bg-accent px-5 py-3 font-semibold hover:brightness-105">
          {loading ? "Buscando…" : "Buscar"}
        </button>
      </div>
      {results.length > 0 && (
        <ul className="divide-y divide-neutral-800 rounded-xl overflow-hidden border border-neutral-800">
          {results.map((r, i) => (
            <li
              key={i}
              onClick={() => onPick({ lat: +r.lat, lng: +r.lon, label: r.display_name })}
              className="cursor-pointer bg-neutral-900 hover:bg-neutral-800 p-3 text-sm"
            >
              {r.display_name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
