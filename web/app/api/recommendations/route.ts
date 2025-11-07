import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat = searchParams.get("lat");
  const lng = searchParams.get("lng");
  const at = searchParams.get("at");           // ISO opcional (por defecto ahora)
  const radius_m = searchParams.get("radius_m") ?? "600";
  const max = searchParams.get("max") ?? "8";

  const url = new URL(process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000/api/recommendations");
  url.searchParams.set("lat", lat ?? "");
  url.searchParams.set("lng", lng ?? "");
  if (at) url.searchParams.set("at", at);
  url.searchParams.set("radius_m", radius_m);
  url.searchParams.set("max", max);

  try {
    const r = await fetch(url.toString());
    const text = await r.text();
    if (!r.ok) throw new Error(`upstream ${r.status}`);
    return new Response(text, { status: r.status, headers: { "content-type": "application/json" } });
  } catch (e) {
    // Fallback: return demo recommendations so UI still works in dev when backend is down
    const latN = Number(lat) || 40.4168;
    const lngN = Number(lng) || -3.7038;
    const radius = Number(radius_m) || 600;
    const maxItems = Math.min(Number(max) || 8, 12);
    const recs: any[] = [];
    for (let i = 0; i < maxItems; i++) {
      const angle = (i / maxItems) * Math.PI * 2;
      const r_m = 80 + i * (radius / Math.max(1, maxItems));
      const dLat = (r_m / 111000.0) * Math.cos(angle);
      const dLng = (r_m / 111000.0) * Math.sin(angle) / Math.max(0.1, Math.cos(latN * Math.PI / 180));
      const prob = Math.max(0.2, 0.9 - i * 0.06);
      recs.push({
        id: `demo-${i}`,
        street: `Segmento demo ${i+1}`,
        lat: latN + dLat,
        lng: lngN + dLng,
        probability: prob,
        distance_m: r_m,
        eta_min: Math.max(1, Math.ceil(r_m / 80)),
      });
    }

    return new Response(JSON.stringify({ pos: { lat: latN, lng: lngN }, recommendations: recs }), { status: 200, headers: { 'content-type': 'application/json' } });
  }
}
