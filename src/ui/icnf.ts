// Zonas de caça oficiais do ICNF (serviço público ArcGIS "BDG/zonas_caca").
// num_def é o número do processo da zona (o "9101" de "9101-ICNF"), fig_ord o tipo (ZCM, ZCT, ZCA, ZCN)
// e desig_fig o nome. O serviço aceita pedidos do browser (CORS), por isso não é preciso servidor próprio.
import L from 'leaflet';

export const ICNF_URL = 'https://sigservices.icnf.pt/server/rest/services/BDG/zonas_caca/MapServer';

export interface IcnfZone {
  process: number;
  type: string;
  name: string;
  ring?: [number, number][]; // [lat, lng]
}

const R = 20037508.342789244;

// Desenho próprio (limites em castanho, fundo quase transparente) em vez das cores do ICNF,
// para as zonas oficiais não taparem o mapa base.
const STYLE = encodeURIComponent(JSON.stringify([{
  id: 0, source: { type: 'mapLayer', mapLayerId: 0 },
  drawingInfo: { renderer: { type: 'simple', symbol: { type: 'esriSFS', style: 'esriSFSSolid', color: [154, 112, 64, 35],
    outline: { type: 'esriSLS', style: 'esriSLSSolid', color: [96, 66, 30, 230], width: 0.8 } } } },
}]));

/** Mosaicos de 256 px pedidos ao "export" do serviço, em Web Mercator como o mapa base. */
export class IcnfTiles extends L.TileLayer {
  constructor() {
    super('', { maxZoom: 18, attribution: 'Zonas de caça © ICNF' });
  }
  getTileUrl(c: L.Coords) {
    const span = (2 * R) / 2 ** c.z;
    const xmin = -R + c.x * span;
    const ymax = R - c.y * span;
    return `${ICNF_URL}/export?bbox=${xmin},${ymax - span},${xmin + span},${ymax}&bboxSR=3857&imageSR=3857&size=256,256&format=png32&transparent=true&f=image&dynamicLayers=${STYLE}`;
  }
}

async function query(params: Record<string, string>) {
  const qs = new URLSearchParams({ outFields: 'num_def,fig_ord,desig_fig', f: 'json', ...params });
  const r = await fetch(`${ICNF_URL}/0/query?${qs}`);
  if (!r.ok) throw new Error(`ICNF respondeu ${r.status}`);
  const data = await r.json();
  if (data.error) throw new Error(data.error.message ?? 'Erro do ICNF');
  return data.features as { attributes: { num_def: number; fig_ord: string; desig_fig: string }; geometry?: { rings: number[][][] } }[];
}

const toZone = (f: Awaited<ReturnType<typeof query>>[number]): IcnfZone => ({ process: f.attributes.num_def, type: f.attributes.fig_ord, name: f.attributes.desig_fig });

/** Que zona de caça oficial há neste ponto (ou null se não houver). */
export async function icnfZoneAt(lat: number, lng: number): Promise<IcnfZone | null> {
  const f = await query({ geometry: `${lng},${lat}`, geometryType: 'esriGeometryPoint', inSR: '4326', spatialRel: 'esriSpatialRelIntersects', returnGeometry: 'false' });
  return f[0] ? toZone(f[0]) : null;
}

/** Zona pelo número de processo, com o perímetro (o maior anel, simplificado a ~200 pontos). */
export async function icnfZoneByProcess(process: number): Promise<IcnfZone | null> {
  const f = await query({ where: `num_def=${Math.trunc(process)}`, returnGeometry: 'true', outSR: '4326', maxAllowableOffset: '0.0005' });
  if (!f[0]) return null;
  const rings = f[0].geometry?.rings ?? [];
  const biggest = rings.reduce<number[][]>((a, b) => (b.length > a.length ? b : a), []);
  const step = Math.max(1, Math.ceil(biggest.length / 200));
  const ring = biggest.filter((_, i) => i % step === 0).map(([x, y]) => [y, x] as [number, number]);
  return { ...toZone(f[0]), ring };
}

/** "9101-ICNF", "9101" ou "ZCM 9101" → 9101. */
export function processNumber(code: string): number | null {
  const m = code.match(/\d+/);
  return m ? Number(m[0]) : null;
}
