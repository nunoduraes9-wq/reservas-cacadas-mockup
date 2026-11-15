import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MapShape {
  polygons?: { points: [number, number][]; color?: string; label?: string }[];
  circles?: { center: [number, number]; radiusM: number; color?: string; label?: string }[];
  markers?: { at: [number, number]; label: string; color?: string }[];
}

/**
 * Small Leaflet wrapper. OpenStreetMap tiles are optional: if they fail to load, the shapes are still
 * drawn on a plain background with a notice, so the map never blocks a flow.
 */
export function MapView({ shapes, height = 220, onPick, fitTo, className }: { shapes: MapShape; height?: number; onPick?: (lat: number, lng: number) => void; fitTo?: [number, number][]; className?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const [tilesFailed, setTilesFailed] = useState(false);
  const key = JSON.stringify(shapes);
  const fitKey = JSON.stringify(fitTo ?? null);

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { zoomControl: true, attributionControl: true, zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false }).setView([39.5, -8], 6);
    let errors = 0;
    const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' });
    tiles.on('tileerror', () => {
      errors += 1;
      if (errors > 3) setTilesFailed(true);
    });
    tiles.addTo(m);
    layer.current = L.layerGroup().addTo(m);
    m.on('click', (e: L.LeafletMouseEvent) => pickRef.current?.(e.latlng.lat, e.latlng.lng));
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    const g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const bounds: L.LatLngExpression[] = [];
    for (const p of shapes.polygons ?? []) {
      L.polygon(p.points, { color: p.color ?? '#37582b', weight: 2, fillOpacity: 0.15 }).bindTooltip(p.label ?? '').addTo(g);
      bounds.push(...p.points);
    }
    for (const c of shapes.circles ?? []) {
      L.circle(c.center, { radius: c.radiusM, color: c.color ?? '#9a7040', weight: 1, dashArray: '4 4', fillOpacity: 0.12 }).bindTooltip(c.label ?? 'Área aproximada').addTo(g);
      const dLat = c.radiusM / 111_000;
      const dLng = dLat / Math.cos((c.center[0] * Math.PI) / 180);
      bounds.push([c.center[0] - dLat, c.center[1] - dLng], [c.center[0] + dLat, c.center[1] + dLng]);
    }
    for (const mk of shapes.markers ?? []) {
      L.circleMarker(mk.at, { radius: 7, color: '#fff', weight: 2, fillColor: mk.color ?? '#b91c1c', fillOpacity: 1 }).bindTooltip(mk.label).addTo(g);
      bounds.push(mk.at);
    }
    const fb = fitTo && fitTo.length ? fitTo : bounds;
    if (fb.length) m.fitBounds(L.latLngBounds(fb as L.LatLngTuple[]).pad(0.2), { maxZoom: 13, animate: false });
    const t = setTimeout(() => { if (map.current === m) m.invalidateSize({ animate: false }); }, 50);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, fitKey]);

  return (
    <div className={className} style={{ position: 'relative' }}>
      <div ref={el} style={{ height, background: '#e7e5df' }} className="rounded-lg overflow-hidden z-0" aria-label="Mapa" />
      {tilesFailed && (
        <div className="absolute top-2 left-12 right-2 z-[500] rounded bg-white/90 text-xs text-stone-600 px-2 py-1">
          Mapa base indisponível (sem ligação aos mosaicos) — a mostrar apenas as formas.
        </div>
      )}
    </div>
  );
}
