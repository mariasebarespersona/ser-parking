# SER Predictor

Proyecto: SER Predictor — prototipo (MVP) para predecir zonas con mayor probabilidad de encontrar un hueco cerca de un destino. Esta versión es una UI rica con mapa centrado en Madrid, modo demo, visualización tipo heatmap y backend (FastAPI) con fallback demo cuando la BD no está disponible.

Repositorio remoto sugerido: https://github.com/mariasebarespersona/ser-parking

Contenido del repositorio
- `web/` — frontend Next.js (app dir) con Leaflet, Tailwind y componentes React.
- `api/` — backend FastAPI que consulta Postgres/PostGIS (o devuelve demo si no hay BD).
- `docker-compose.yml` — orquesta `web`, `api` y `redis` para desarrollo.
- `supabase/` — SQL inicial y vistas (si usas Supabase/PostGIS).

Características principales
- Interfaz tipo landing con hero y mapa prominente (Madrid por defecto).
- Búsqueda de destino con Nominatim (prototipo).
- Modo demo que genera recomendaciones sintéticas alrededor de Madrid.
- Visualizaciones: markers, heat-like blurred circles y tarjetas de recomendación.
- Backend con fallback para desarrollo (si `SUPABASE_DB_URL` no está configurada devuelve datos demo).

Requisitos
- Docker & Docker Compose (recomendado) o Node 18+ y Python 3.11+ localmente.

Variables de entorno importantes
- `SUPABASE_DB_URL` — URL de conexión Postgres/PostGIS (opcional; si no está definido el backend sirve datos demo).
- `NEXT_PUBLIC_API_BASE` — si quieres apuntar el frontend a otro backend distinto de `http://localhost:8000`.

Cómo ejecutar (Docker, recomendado)
1. Desde la raíz del proyecto:

```bash
docker compose up -d --build
```

2. Abre el frontend en `http://localhost:3003` (según `docker-compose.yml`) o `http://localhost:3000` si corres local.
3. Backend (FastAPI) escucha por defecto en `http://localhost:8000`.

Ejecutar en local sin Docker
1. Frontend:

```bash
cd web
npm install
npm run dev -p 3000
```

2. Backend (opcional):

```bash
cd api
# config: crea api/.env con SUPABASE_DB_URL=...
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Capturas / QA visual
- Incluye un script de puppeteer opcional `scripts/screenshot.js` en `web/` para generar capturas automáticas.

Desarrollo y estructura
- `web/app/page.tsx` — layout principal y lógica del mapa/hero.
- `web/components/` — componentes UI: `DestinationSearch`, `ControlsBar`, `RecommendationCard`, etc.
- `api/app/main.py` — endpoint `/api/recommendations` con SQL de ejemplo y fallback demo.

Contribuir
- Haz fork del repo, crea una rama descriptiva (`feature/ui-improvements`), realiza cambios y abre un PR.

Cómo subir este código a tu repositorio en GitHub
Si el repositorio remoto existe y tienes permisos, en la raíz del proyecto:

```bash
git init
git add .
git commit -m "Initial commit — UI + API improvements"
git remote add origin https://github.com/mariasebarespersona/ser-parking.git
git branch -M main
git push -u origin main
```

Si el repositorio aún no existe en GitHub crea uno con ese nombre antes de `git push` o usa el botón `Create repository` en GitHub.

Notas de diseño
- La UI está inspirada en una landing moderna con hero izquierdo y mapa derecho (ver archivo `web/app/page.tsx`). Evité texto relacionado con pagos; la UX se centra en la predicción y exploración del mapa.

Problemas conocidos
- Si ves errores 500 en `/api/recommendations`, el frontend ahora tiene fallback y el proxy de Next también sirve datos demo; revisa logs del backend con `docker compose logs -f api` para investigar el error original.
- Algunos tilesets pueden arrojar errores CORS o 403 en entornos locales; usa el selector de tiles o cambia `NEXT_PUBLIC_API_BASE` según necesites.

Licencia
- MIT (añade LICENCE si quieres explicitar).

Contacto
- María Sebares — mariasebarespersona (GitHub)


