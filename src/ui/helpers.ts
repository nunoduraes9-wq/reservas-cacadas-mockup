import type { AppState, Jornada, Zone } from '../domain/types';
import { fmtDate } from '../domain/time';
import { getZone, getEntity } from '../domain/engine';

export function centroid(z: Zone): [number, number] {
  const n = z.perimeter.length;
  return [z.perimeter.reduce((a, p) => a + p[0], 0) / n, z.perimeter.reduce((a, p) => a + p[1], 0) / n];
}

/** Approximate area shown before confirmation: a large circle with a deliberately shifted centre. */
export function approxArea(z: Zone): { center: [number, number]; radiusM: number } {
  const [lat, lng] = centroid(z);
  return { center: [Math.round((lat + 0.021) * 100) / 100, Math.round((lng - 0.017) * 100) / 100], radiusM: 9000 };
}

/** A pseudo-GPS point inside the zone perimeter (used by "Usar localização atual"). */
export function gpsInside(z: Zone, salt = 0): { lat: number; lng: number } {
  const [lat, lng] = centroid(z);
  const a = ((salt % 7) - 3) * 0.003;
  return { lat: Math.round((lat + a) * 1e5) / 1e5, lng: Math.round((lng - a * 1.3) * 1e5) / 1e5 };
}

export function pointInPolygon(lat: number, lng: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i];
    const [yj, xj] = poly[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function jornadaTitle(s: AppState, j: Jornada): string {
  const z = getZone(s, j.zoneId);
  return `${z.name} · ${fmtDate(j.date)}`;
}

export function entityNameOfZone(s: AppState, zoneId: string): string {
  return getEntity(s, getZone(s, zoneId).entityId).name;
}

export function speciesLabel(sp: string): string {
  return sp.charAt(0).toUpperCase() + sp.slice(1);
}

export function downloadText(fileName: string, text: string, mime = 'text/csv;charset=utf-8') {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
