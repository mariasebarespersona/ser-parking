"use client";

import { MapContainer, TileLayer, Marker, CircleMarker, Popup, Pane } from "react-leaflet";
import L from 'leaflet';
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useState } from "react";
import DestinationSearch from "../components/DestinationSearch";
import ControlsBar from "../components/ControlsBar";
import RecommendationCard from "../components/RecommendationCard";

type Rec = {
  id: string; street: string; lat: number; lng: number;
  probability: number; distance_m: number; eta_min: number;
};
type ApiResponse = { pos: { lat:number; lng:number }; recommendations: Rec[] };

export default function Page() {
  const [dest, setDest] = useState<{lat:number; lng:number; label?:string} | null>(null);
  const [atISO, setAtISO] = useState<string>(new Date().toISOString());
  const [radiusM, setRadiusM] = useState<number>(600);
  const [recs, setRecs] = useState<Rec[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [mapInstance, setMapInstance] = useState<any | null>(null);
  const [tileset, setTileset] = useState<string>('osm');
  const [sheetOpen, setSheetOpen] = useState<boolean>(false);
  const [theme, setTheme] = useState<'default' | 'emerald' | 'sunset'>('default');
  const [showHeat, setShowHeat] = useState<boolean>(true);
  const [pageLoadedAt, setPageLoadedAt] = useState<string | null>(null);

  useEffect(()=>{
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme === 'default' ? '' : theme);
    }
    // show a small runtime badge so it's easy to verify the UI refreshed
    setPageLoadedAt(new Date().toLocaleString());
  }, [theme]);

  const center = useMemo(()=> dest ? [dest.lat, dest.lng] as [number, number] : [40.4168,-3.7038], [dest]);
  const pulseIcon = useMemo(()=> L.divIcon({ className: 'pulse-marker', html: '<span class="pulse"></span><span class="dot"></span>', iconSize: [24,24], iconAnchor:[12,12] }), []);

  async function fetchRecs() {
    if (!dest) return;
    setError(null);
    setLoading(true);
    try {
      const u = new URL("/api/recommendations", window.location.origin);
      u.searchParams.set("lat", String(dest.lat));
      u.searchParams.set("lng", String(dest.lng));
      u.searchParams.set("at", atISO);
      u.searchParams.set("radius_m", String(radiusM));
      u.searchParams.set("max", "8");
      const r = await fetch(u.toString());
      if (!r.ok) {
        const txt = await r.text().catch(()=>"");
        throw new Error(`API ${r.status} ${txt}`);
      }
      const j: ApiResponse = await r.json();
      const items = (j.recommendations || []).slice().sort((a,b)=> b.probability - a.probability);
      setRecs(items);
    } catch (e) {
      console.error(e);
      setRecs([]);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  function centerMadrid() {
    const mlat = 40.4168, mlng = -3.7038;
    if (mapInstance) {
      try { mapInstance.flyTo([mlat, mlng], 14, { duration: 0.8 }); } catch(e){}
      setDest({ lat: mlat, lng: mlng, label: 'Madrid, España' });
    } else {
      setDest({ lat: 40.4168, lng: -3.7038, label: 'Madrid, España' });
    }
  }

  function generateDemoRecs(centerLat = 40.4168, centerLng = -3.7038) {
    const demo: Rec[] = [];
    for (let i=0;i<9;i++) {
      const angle = (i/9) * Math.PI*2;
      const rMeters = 50 + i*70;
      // approx offset in degrees (very rough)
      const dLat = (rMeters/111000) * Math.cos(angle);
      const dLng = (rMeters/111000) * Math.sin(angle) / Math.cos(centerLat * Math.PI/180);
      demo.push({
        id: `demo-${i}`,
        street: `Calle demo ${i+1}`,
        lat: centerLat + dLat,
        lng: centerLng + dLng,
        probability: Math.max(0.15, Math.min(0.95, 0.95 - i*0.08)),
        distance_m: rMeters,
        eta_min: Math.ceil(Math.max(1, rMeters/80))
      });
    }
    return demo;
  }

  function runDemo() {
    const mlat = 40.4168, mlng = -3.7038;
    setDest({ lat: mlat, lng: mlng, label: 'Madrid, España' });
    const items = generateDemoRecs(mlat, mlng);
    setRecs(items);
    setSheetOpen(true);
    if (mapInstance) mapInstance.flyTo([mlat, mlng], 15, { duration: 0.8 });
  }

  return (
    <div className="min-h-screen w-full">
      {/* Navbar */}
      <header className="site-header mx-auto max-w-7xl px-6 py-4 flex items-center justify-between">
        <div className="site-logo">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
            <circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.12"/>
            <path d="M8 13c1-2 3-3 5-3s4 1 5 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M12 7v1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <div>SER Predictor</div>
        </div>

          <div className="header-actions">
          <nav className="text-sm text-neutral-400 hidden sm:flex gap-6">
            <a className="nav-link" href="#como">Cómo funciona</a>
            <a className="nav-link" href="#resultados">Resultados</a>
          </nav>

          <div className="theme-pill" role="tablist" aria-label="Temas">
            <button onClick={()=> setTheme('default')} className="text-xs">Azul</button>
            <button onClick={()=> setTheme('emerald')} className="text-xs">Verde</button>
            <button onClick={()=> setTheme('sunset')} className="text-xs">Atardecer</button>
          </div>

          <button className="cta-open" onClick={()=> window.alert('Abrir app (mock)')}>Abrir app</button>
          {pageLoadedAt && (
            <div className="ml-4 text-xs text-neutral-400" title="UI load timestamp">UI: {pageLoadedAt}</div>
          )}
        </div>
      </header>

      {/* HERO */}
      <section className="mx-auto max-w-7xl px-6 pt-4 pb-10">
        <div className="hero-container">
          <div className="hero-left">
            <div className="logo">SER Predictor</div>
            <h1 className="big-title font-extrabold mt-4">Predicción inteligente de zonas libres
              <span className="block subtext">Encuentra dónde es más probable encontrar un hueco cerca de tu destino</span>
            </h1>

            <div className="hero-illustration" aria-hidden>
              <svg viewBox="0 0 600 200" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="g" x1="0" x2="1">
                    <stop offset="0%" stop-color="#4f8cff" stop-opacity="0.9" />
                    <stop offset="100%" stop-color="#22d3ee" stop-opacity="0.9" />
                  </linearGradient>
                </defs>
                <rect x="0" y="0" width="600" height="200" rx="12" fill="rgba(255,255,255,0.02)" />
                <g transform="translate(24,28)">
                  <circle cx="40" cy="60" r="28" fill="url(#g)" opacity="0.16" />
                  <rect x="120" y="8" width="80" height="60" rx="8" fill="#0e1724" stroke="rgba(255,255,255,0.03)" />
                  <rect x="210" y="28" width="40" height="40" rx="6" fill="#0e1724" stroke="rgba(255,255,255,0.03)" />
                  <path d="M40 60 L120 40 L200 90" stroke="url(#g)" stroke-width="6" stroke-linecap="round" fill="none" opacity="0.9" />
                </g>
              </svg>
            </div>

            <div className="mt-6 card">
              <DestinationSearch onPick={(p)=> setDest(p)} />
              <div className="mt-3">
                <ControlsBar onChange={({atISO, radiusM}) => { setAtISO(atISO); setRadiusM(radiusM); }} />
              </div>

              <div className="mt-4 flex gap-3 items-center">
                <button
                  disabled={!dest || loading}
                  onClick={() => { setSheetOpen(true); fetchRecs(); }}
                  className="btn-primary disabled:opacity-50"
                >{loading ? <div className="spinner"/> : 'Generar recomendaciones'}</button>
                <button className="btn-ghost" onClick={runDemo}>Demo</button>
                <div className="ml-auto text-xs muted">MVP</div>
              </div>

              <div className="mt-3 flex gap-2 items-center">
                <button className="btn small" onClick={()=> setDest({lat:40.4169, lng:-3.7038, label:'Puerta del Sol, Madrid'})}>Sol</button>
                <button className="btn small" onClick={()=> setDest({lat:40.4066, lng:-3.6890, label:'Atocha, Madrid'})}>Atocha</button>
                <button className="btn small" onClick={()=> setDest({lat:40.4531, lng:-3.6883, label:'Bernabéu, Madrid'})}>Bernabéu</button>
              </div>
            </div>
          </div>

          <div className="hero-right">
            <div className="map-hero" style={{ position: 'relative' }}>
              <MapContainer
                center={[40.4168, -3.7038]}
                zoom={13}
                className="h-full w-full"
                scrollWheelZoom
                whenCreated={(m)=> setMapInstance(m)}
              >
                <TileLayer
                  attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a> &amp; contributors'
              url={tileset === 'carto' ? "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" : tileset === 'stamen' ? "https://stamen-tiles.a.ssl.fastly.net/toner-lite/{z}/{x}/{y}.png" : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"}
                  maxZoom={19}
                />

                {showHeat && (
                  <Pane name="heat" style={{ zIndex: 449 }}>
                    {recs.map(r => {
                      const w = 40 + Math.round(r.probability * 160);
                      const color = r.probability > 0.6 ? '#22d3ee' : r.probability > 0.3 ? '#4f8cff' : '#5563ff';
                      return (
                        <CircleMarker key={`h-${r.id}`} center={[r.lat, r.lng]} radius={w}
                          pathOptions={{ color: color, fillColor: color, fillOpacity: 0.18, opacity: 0 }}
                          className="heat-dot" />
                      );
                    })}
                  </Pane>
                )}

                {dest && (
                  <Marker position={[dest.lat, dest.lng]} icon={pulseIcon}>
                    <Popup>Destino</Popup>
                  </Marker>
                )}

                {recs.map(r => {
                  const isHover = r.id === hoverId;
                  const radius = 10 + Math.round(r.probability * 15);
                  return (
                    <CircleMarker
                      key={r.id}
                      center={[r.lat, r.lng]}
                      radius={isHover ? radius + 6 : radius}
                      pathOptions={{ color: isHover ? "#22d3ee" : "#60a5fa", opacity: 0.9 }}
                    >
                      <Popup>
                        <div className="text-sm">
                          <div className="font-medium">{r.street}</div>
                          <div className="text-xs text-neutral-600">{(r.probability*100).toFixed(0)}% — {Math.round(r.distance_m)} m</div>
                        </div>
                      </Popup>
                    </CircleMarker>
                  );
                })}
              </MapContainer>

              {/* Always-visible OSM embed as guaranteed fallback/visual for Madrid */}
              <div className="osm-fallback">
                <iframe
                  className="osm-embed"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${-3.73}%2C${40.36}%2C${-3.68}%2C${40.45}&layer=mapnik&marker=40.4168%2C-3.7038`}
                  title="Mapa de Madrid"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="como" className="mx-auto max-w-7xl px-6 pb-10">
        <h3 className="text-center text-2xl font-bold mb-6">Cómo funciona</h3>
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="overlay-panel rounded-xl p-4">
            <div className="text-lg font-semibold mb-1">Elige destino</div>
            <div className="text-sm text-neutral-400">Busca una dirección y ajusta hora y radio.</div>
          </div>
          <div className="overlay-panel rounded-xl p-4">
            <div className="text-lg font-semibold mb-1">Genera recomendaciones</div>
            <div className="text-sm text-neutral-400">Calculamos zonas con mayor probabilidad de hueco.</div>
          </div>
          <div className="overlay-panel rounded-xl p-4">
            <div className="text-lg font-semibold mb-1">Muévete</div>
            <div className="text-sm text-neutral-400">Explora en el mapa y camina la última milla.</div>
          </div>
        </div>
      </section>

      {/* Results */}
      <section id="resultados" className="mx-auto max-w-7xl px-6 pb-14">
        <div className="flex items-center justify-between mb-3">
          <div className="text-sm text-neutral-300">Recomendaciones</div>
          <div className="text-xs text-neutral-400">{recs.length} resultados</div>
        </div>
        {error && (
          <div className="rounded-lg border border-red-700 bg-red-900/30 p-3 text-sm text-red-200 mb-3">
            <div className="font-medium">Error al obtener recomendaciones</div>
            <div className="text-xs mt-1 text-red-100">{error}</div>
            <div className="mt-2 flex gap-2">
              <button onClick={fetchRecs} className="rounded px-3 py-1 bg-red-700/80 text-sm">Reintentar</button>
            </div>
          </div>
        )}
        {!loading && recs.length === 0 && !error && (
          <div className="text-sm text-neutral-400">Sin resultados aún. Busca un destino y pulsa "Generar recomendaciones".</div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {recs.map((r, idx) => (
            <div key={r.id} style={{ animationDelay: `${idx*40}ms` }} className="slide-up">
              <RecommendationCard rec={{...r, rank: idx+1}} onHover={setHoverId} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
