from fastapi import FastAPI, Query
import asyncpg, os, datetime
from typing import Optional

app = FastAPI()
DB_URL = os.getenv("SUPABASE_DB_URL")
_pool = None

async def get_pool():
    global _pool
    if DB_URL is None or DB_URL.strip() == "":
        return None
    if _pool is None:
        _pool = await asyncpg.create_pool(dsn=DB_URL, min_size=1, max_size=4)
    return _pool

def hour_of_week(dt: datetime.datetime) -> int:
    # Lunes=0…Domingo=6  -> 0..167
    dow = dt.weekday()
    return dow * 24 + dt.hour

@app.get("/api/recommendations")
async def recommendations(
    lat: float = Query(...),
    lng: float = Query(...),
    at: Optional[str] = None,          # ISO8601 opcional
    radius_m: int = 600,
    max: int = 8
):
    dt = datetime.datetime.fromisoformat(at.replace("Z","")) if at else datetime.datetime.utcnow()
    how = hour_of_week(dt)

    sql = """
    -- EJEMPLO: ajusta a tus tablas reales
    -- Busca segmentos (o centroides) cerca del destino y puntúa por probabilidad prevista
    WITH dest AS (
      SELECT ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography AS g
    ),
    nearby AS (
      SELECT
        s.id,
        s.street_name,
        ST_Y(ST_Centroid(s.geom)) AS lat,
        ST_X(ST_Centroid(s.geom)) AS lng,
        ST_Distance(s.geom::geography, (SELECT g FROM dest)) AS distance_m
      FROM segments s
      WHERE ST_DWithin(s.geom::geography, (SELECT g FROM dest), $3)
    ),
    scored AS (
      SELECT
        n.*,
        p.probability,   -- 0..1 (tabla de predicción por hora/zona)
        CEIL( GREATEST(1, n.distance_m / 80.0) )::int AS eta_min
      FROM nearby n
      LEFT JOIN parking_predictions p
      ON p.segment_id = n.id AND p.hour_of_week = $4
    )
    SELECT id, street_name, lat, lng,
           COALESCE(probability, 0.3) AS probability,
           distance_m, eta_min
    FROM scored
    ORDER BY probability DESC, distance_m ASC
    LIMIT $5;
    """

    try:
        pool = await get_pool()
        if pool is None:
            raise RuntimeError("DB not configured; serving demo data")
        async with pool.acquire() as con:
            rows = await con.fetch(sql, lng, lat, radius_m, how, max)

        recs = [{
            "id": str(r["id"]),
            "street": r["street_name"],
            "lat": float(r["lat"]),
            "lng": float(r["lng"]),
            "probability": float(r["probability"]),
            "distance_m": float(r["distance_m"]),
            "eta_min": int(r["eta_min"]),
        } for r in rows]

    except Exception:
        # Fallback: demo recommendations around requested point
        import math
        recs = []
        n = min(max, 10)
        for i in range(n):
            angle = (i / n) * math.pi * 2
            r_m = 80 + i * (radius_m / max(1, n))
            dlat = (r_m / 111000.0) * math.cos(angle)
            dlng = (r_m / 111000.0) * math.sin(angle) / max(0.1, math.cos(lat * math.pi/180))
            prob = max(0.2, 0.9 - i * 0.06)
            recs.append({
                "id": f"demo-{i}",
                "street": f"Segmento demo {i+1}",
                "lat": lat + dlat,
                "lng": lng + dlng,
                "probability": float(prob),
                "distance_m": float(r_m),
                "eta_min": int(max(1, math.ceil(r_m/80.0))),
            })

    return { "pos": { "lat": lat, "lng": lng }, "recommendations": recs }
