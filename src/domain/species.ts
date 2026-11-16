// Game species catalogue (espécies cinegéticas) and the per-zone hunting calendar.
// The default periods and daily limits follow the FENCAÇA "Calendário Venatório para as Épocas
// 2024/2025, 2025/2026, 2026/2027 — Terrenos Ordenados" (based on Portaria n.º 67/2024).
// The default hunting days (quintas, domingos e feriados for caça menor) are a mockup assumption.
// Each zone confirms or narrows them for its own management plan; jornadas are checked against the
// zone's values, not against this table.

export type SpeciesGroup = 'caça maior' | 'caça menor';
/** Which drawing represents the species (one per family; see src/ui/SpeciesArt.tsx). */
export type SpeciesArt = 'perdiz' | 'faisao' | 'coelho' | 'pato' | 'pombo' | 'tordo' | 'limicola' | 'corvideo' | 'raposa' | 'javali' | 'cervideo' | 'muflao';

export interface GameSpecies {
  id: string;
  label: string;
  group: SpeciesGroup;
  /** As the official calendar splits them. */
  status: 'migradora' | 'sedentária';
  kind: 'mamífero' | 'ave';
  art: SpeciesArt;
  /** Extra search words (family names, plurals). */
  keywords?: string[];
  /** Default period, as MM-DD (or "3D", the third Sunday of August). When from > to the period crosses the new year. */
  from: string;
  to: string;
  /** Default hunting days: 0 = domingo … 6 = sábado. */
  days: number[];
  holidays: boolean;
  /** Daily limit per hunter in the official calendar; absent when it is set by the zone's management plan. */
  dailyLimit?: number;
  /** Species that share the same daily limit, in words ("pato-real e galeirão"). */
  limitShared?: string;
}

/** One species in one zone: when it may be hunted there. */
export interface SpeciesCalendar {
  species: string;
  from: string; // MM-DD, or "3D" (terceiro domingo de agosto)
  to: string; // MM-DD; "02-29" means the last day of February in every year
  days: number[]; // 0 = domingo … 6 = sábado
  holidays: boolean; // also on national public holidays
}

/** Third Sunday of August: the opening day of several species in the official calendar. */
export const THIRD_SUNDAY_OF_AUGUST = '3D';
const D3 = THIRD_SUNDAY_OF_AUGUST;
/** Last day of February (29 in leap years, 28 otherwise). */
const END_FEB = '02-29';

const QD = [4, 0]; // quintas e domingos
const ALL = [0, 1, 2, 3, 4, 5, 6];
const DUCK = ['pato', 'patos', 'aquáticas', 'aves aquáticas'];
const THRUSH = ['tordo', 'tordos'];
const PIGEON = ['pombo', 'pombos'];
const CORVID = ['corvídeos', 'predadores'];
const WADER = ['limícolas'];
const DEER = ['cervídeos'];

type Opts = { keywords?: string[]; limit?: number; shared?: string };
const menor = (id: string, label: string, status: GameSpecies['status'], kind: GameSpecies['kind'], art: SpeciesArt, from: string, to: string, o: Opts = {}): GameSpecies =>
  ({ id, label, group: 'caça menor', status, kind, art, from, to, days: QD, holidays: true, keywords: o.keywords, dailyLimit: o.limit, limitShared: o.shared });
const maior = (id: string, label: string, art: SpeciesArt, keywords: string[] = []): GameSpecies =>
  ({ id, label, group: 'caça maior', status: 'sedentária', kind: 'mamífero', art, from: '06-01', to: '05-31', days: ALL, holidays: false, keywords });

export const GAME_SPECIES: GameSpecies[] = [
  // espécies migradoras
  menor('pato-real', 'Pato-real', 'migradora', 'ave', 'pato', D3, '01-20', { keywords: DUCK, limit: 10, shared: 'pato-real e galeirão' }),
  menor('galeirao', 'Galeirão', 'migradora', 'ave', 'pato', D3, '01-20', { keywords: ['aquáticas', 'aves aquáticas'], limit: 10, shared: 'pato-real e galeirão' }),
  menor('galinha-de-agua', 'Galinha-de-água', 'migradora', 'ave', 'pato', D3, '01-20', { keywords: ['aquáticas', 'aves aquáticas'], limit: 5 }),
  menor('pombo-bravo', 'Pombo-bravo', 'migradora', 'ave', 'pombo', D3, '02-20', { keywords: PIGEON, limit: 50, shared: 'pombo-bravo e pombo-torcaz' }),
  menor('pombo-torcaz', 'Pombo-torcaz', 'migradora', 'ave', 'pombo', D3, '02-20', { keywords: PIGEON, limit: 50, shared: 'pombo-bravo e pombo-torcaz' }),
  menor('codorniz', 'Codorniz', 'migradora', 'ave', 'perdiz', '09-01', '11-30', { limit: 10 }),
  menor('narceja-comum', 'Narceja-comum', 'migradora', 'ave', 'limicola', '11-01', '01-20', { keywords: ['narceja', 'narcejas', ...WADER], limit: 8, shared: 'narcejas' }),
  menor('narceja-galega', 'Narceja-galega', 'migradora', 'ave', 'limicola', '11-01', '01-20', { keywords: ['narceja', 'narcejas', ...WADER], limit: 8, shared: 'narcejas' }),
  menor('tarambola-dourada', 'Tarambola-dourada', 'migradora', 'ave', 'limicola', '11-01', '01-20', { keywords: ['tarambola', ...WADER], limit: 5 }),
  menor('galinhola', 'Galinhola', 'migradora', 'ave', 'limicola', '11-01', '02-10', { keywords: ['narceja-real', ...WADER], limit: 3 }),
  menor('tordo-comum', 'Tordo-comum', 'migradora', 'ave', 'tordo', '11-01', '02-20', { keywords: THRUSH, limit: 40, shared: 'tordos' }),
  menor('tordo-ruivo', 'Tordo-ruivo', 'migradora', 'ave', 'tordo', '11-01', '02-20', { keywords: THRUSH, limit: 40, shared: 'tordos' }),
  menor('tordo-zornal', 'Tordo-zornal', 'migradora', 'ave', 'tordo', '11-01', '02-20', { keywords: THRUSH, limit: 40, shared: 'tordos' }),
  menor('tordeia', 'Tordeia', 'migradora', 'ave', 'tordo', '11-01', '02-20', { keywords: THRUSH, limit: 40, shared: 'tordos' }),
  // outros patos (nota e)
  menor('frisada', 'Frisada', 'migradora', 'ave', 'pato', '10-01', '01-20', { keywords: DUCK, limit: 1 }),
  menor('pato-trombeteiro', 'Pato-trombeteiro', 'migradora', 'ave', 'pato', '10-01', '01-20', { keywords: DUCK, limit: 1 }),
  menor('zarro-comum', 'Zarro-comum', 'migradora', 'ave', 'pato', '10-01', '01-20', { keywords: ['zarro', ...DUCK], limit: 1 }),
  menor('zarro-negrinha', 'Zarro-negrinha', 'migradora', 'ave', 'pato', '10-01', '01-20', { keywords: ['zarro', 'negrinha', ...DUCK], limit: 1 }),
  menor('marrequinha', 'Marrequinha', 'migradora', 'ave', 'pato', '10-01', '01-20', { keywords: DUCK, limit: 10 }),
  menor('arrabio', 'Arrábio', 'migradora', 'ave', 'pato', '10-01', '01-20', { keywords: DUCK, limit: 10 }),
  menor('piadeira', 'Piadeira', 'migradora', 'ave', 'pato', '10-01', '01-20', { keywords: DUCK, limit: 10 }),
  // espécies sedentárias · caça menor
  menor('coelho-bravo', 'Coelho-bravo', 'sedentária', 'mamífero', 'coelho', '09-01', '12-31', { keywords: ['coelho'] }),
  menor('lebre', 'Lebre', 'sedentária', 'mamífero', 'coelho', '09-01', '12-31'),
  menor('perdiz-vermelha', 'Perdiz-vermelha', 'sedentária', 'ave', 'perdiz', '10-01', '01-31', { keywords: ['perdiz'] }),
  menor('faisao', 'Faisão', 'sedentária', 'ave', 'faisao', '10-01', '01-31'),
  menor('pombo-da-rocha', 'Pombo-da-rocha', 'sedentária', 'ave', 'pombo', D3, '12-31', { keywords: PIGEON, limit: 25 }),
  menor('gralha-preta', 'Gralha-preta', 'sedentária', 'ave', 'corvideo', D3, END_FEB, { keywords: ['gralha', ...CORVID] }),
  menor('pega-rabuda', 'Pega-rabuda', 'sedentária', 'ave', 'corvideo', D3, END_FEB, { keywords: ['pega', ...CORVID] }),
  menor('raposa', 'Raposa', 'sedentária', 'mamífero', 'raposa', '10-01', END_FEB, { keywords: ['predadores'] }),
  menor('saca-rabos', 'Saca-rabos', 'sedentária', 'mamífero', 'raposa', '10-01', END_FEB, { keywords: ['predadores', 'manguço'] }),
  // caça maior: todo o ano (1 jun – 31 mai); batidas e montarias só de 1 out ao fim de fevereiro
  maior('javali', 'Javali', 'javali', ['porco', 'montaria']),
  maior('gamo', 'Gamo', 'cervideo', DEER),
  maior('veado', 'Veado', 'cervideo', ['cervo', ...DEER]),
  maior('corco', 'Corço', 'cervideo', DEER),
  maior('muflao', 'Muflão', 'muflao'),
];

/** Batidas e montarias (caça maior) only from 1 October to the last day of February (nota c). */
export const DRIVEN_HUNT_MODALITIES = ['batida', 'montaria'];
export const DRIVEN_HUNT_PERIOD = { from: '10-01', to: END_FEB };
/** Corrico and falconry for rabbit and hare run from 1 September to the last day of February (nota d). */
export const LONG_SEASON_MODALITIES = ['corrico', 'cetraria'];
export const LONG_SEASON_SPECIES = ['coelho-bravo', 'lebre'];
export const LONG_SEASON_PERIOD = { from: '09-01', to: END_FEB };

const BY_ID = new Map(GAME_SPECIES.map((sp) => [sp.id, sp]));

export function getSpecies(id: string): GameSpecies | undefined {
  return BY_ID.get(id);
}

export function speciesLabel(id: string): string {
  return BY_ID.get(id)?.label ?? id.charAt(0).toUpperCase() + id.slice(1);
}

/** Lower case, no accents, single spaces: "Faisão" and "faisao" match. */
export function norm(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[-\s]+/g, ' ').trim();
}

/** Accent-insensitive search over names, family words and the group ("caça maior", "aves"). */
export function searchSpecies(query: string): GameSpecies[] {
  const q = norm(query);
  if (!q) return GAME_SPECIES;
  const scored = GAME_SPECIES.map((sp) => {
    const name = norm(sp.label);
    const words = [...(sp.keywords ?? []), sp.group, sp.kind === 'ave' ? 'aves' : 'mamiferos'].map(norm);
    const score = name.startsWith(q) ? 0 : name.split(' ').some((w) => w.startsWith(q)) ? 1 : name.includes(q) ? 2 : words.some((w) => w.startsWith(q)) ? 3 : -1;
    return { sp, score };
  }).filter((x) => x.score >= 0);
  return scored.sort((a, b) => a.score - b.score || a.sp.label.localeCompare(b.sp.label, 'pt')).map((x) => x.sp);
}

export function defaultCalendar(species: string): SpeciesCalendar {
  const sp = BY_ID.get(species);
  return sp ? { species, from: sp.from, to: sp.to, days: [...sp.days], holidays: sp.holidays } : { species, from: '10-01', to: END_FEB, days: [...QD], holidays: true };
}

/** "máx. 40 por dia", with detail "(tordos, em conjunto)"; or, when the official calendar leaves it to the zone, the plan. */
export function fmtDailyLimit(species: string, detail = false): string {
  const sp = BY_ID.get(species);
  if (!sp) return '';
  if (!sp.dailyLimit) return 'limite no plano da zona';
  return `máx. ${sp.dailyLimit} por dia${detail && sp.limitShared ? ` (${sp.limitShared}, em conjunto)` : ''}`;
}

// ── calendar arithmetic

export const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const WEEKDAYS_LONG = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export function weekdayOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Easter Sunday (Gregorian, anonymous algorithm). */
function easter(y: number): string {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), gg = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - gg + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function shift(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}

const FIXED_HOLIDAYS: Record<string, string> = {
  '01-01': 'Ano Novo', '04-25': 'Dia da Liberdade', '05-01': 'Dia do Trabalhador', '06-10': 'Dia de Portugal',
  '08-15': 'Assunção de Nossa Senhora', '10-05': 'Implantação da República', '11-01': 'Dia de Todos-os-Santos',
  '12-01': 'Restauração da Independência', '12-08': 'Imaculada Conceição', '12-25': 'Natal',
};

/** Name of the national mandatory public holiday on that date, if any. */
export function holidayName(date: string): string | undefined {
  const fixed = FIXED_HOLIDAYS[date.slice(5)];
  if (fixed) return fixed;
  const e = easter(Number(date.slice(0, 4)));
  if (date === shift(e, -2)) return 'Sexta-feira Santa';
  if (date === e) return 'Páscoa';
  if (date === shift(e, 60)) return 'Corpo de Deus';
  return undefined;
}

/** "3D" becomes that year's third Sunday of August (15 to 21 August); MM-DD is returned as is. */
export function resolveDayMonth(md: string, year: number): string {
  if (md !== THIRD_SUNDAY_OF_AUGUST) return md;
  const firstWeekday = weekdayOf(`${year}-08-01`);
  return `08-${String(1 + ((7 - firstWeekday) % 7) + 14).padStart(2, '0')}`;
}

export function inPeriod(date: string, from: string, to: string): boolean {
  const md = date.slice(5);
  const y = Number(date.slice(0, 4));
  const f = resolveDayMonth(from, y), t = resolveDayMonth(to, y);
  return f <= t ? md >= f && md <= t : md >= f || md <= t;
}

export function fmtDayMonth(md: string): string {
  if (md === THIRD_SUNDAY_OF_AUGUST) return '3.º dom. de ago';
  if (md === END_FEB) return 'fim de fev';
  const [m, d] = md.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

export function fmtPeriod(c: Pick<SpeciesCalendar, 'from' | 'to'>): string {
  return `${fmtDayMonth(c.from)} – ${fmtDayMonth(c.to)}`;
}

/** "qui, dom e feriados", "todos os dias". Week shown Monday first, as hunters read it. */
export function fmtDays(c: Pick<SpeciesCalendar, 'days' | 'holidays'>): string {
  if (c.days.length === 7) return 'todos os dias';
  const names = [1, 2, 3, 4, 5, 6, 0].filter((d) => c.days.includes(d)).map((d) => WEEKDAYS[d]);
  if (c.holidays) names.push('feriados');
  if (names.length === 0) return 'nenhum dia';
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}

export function isValidDayMonth(md: string): boolean {
  if (md === THIRD_SUNDAY_OF_AUGUST) return true;
  const m = /^(\d{2})-(\d{2})$/.exec(md);
  if (!m) return false;
  const month = Number(m[1]), day = Number(m[2]);
  const max = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return !!max && day >= 1 && day <= max;
}

/**
 * Why a jornada on `date` may not include these species in this zone. Empty when it is allowed:
 * the date is inside each species' period, and on one of its hunting days (or a public holiday when allowed).
 */
export function calendarProblems(calendar: SpeciesCalendar[] | undefined, species: string[], date: string, modality?: string): string[] {
  const out: string[] = [];
  const wd = weekdayOf(date);
  const hol = holidayName(date);
  const driven = !!modality && DRIVEN_HUNT_MODALITIES.includes(modality);
  const longSeason = !!modality && LONG_SEASON_MODALITIES.includes(modality);
  for (const sp of species) {
    const c = calendar?.find((x) => x.species === sp) ?? defaultCalendar(sp);
    const name = speciesLabel(sp);
    const extended = longSeason && LONG_SEASON_SPECIES.includes(sp) && inPeriod(date, c.from, LONG_SEASON_PERIOD.to);
    if (!inPeriod(date, c.from, c.to) && !extended) out.push(`${name}: fora do período de caça da zona (${fmtPeriod(c)}).`);
    else if (driven && getSpecies(sp)?.group === 'caça maior' && !inPeriod(date, DRIVEN_HUNT_PERIOD.from, DRIVEN_HUNT_PERIOD.to))
      out.push(`${name}: ${modality === 'montaria' ? 'montarias' : 'batidas'} só de 1 out ao fim de fevereiro.`);
    else if (!c.days.includes(wd) && !(hol && c.holidays))
      out.push(`${name}: ${hol ? `${hol} (${WEEKDAYS_LONG[wd]})` : WEEKDAYS_LONG[wd]} não é dia de caça nesta zona (${fmtDays(c)}).`);
  }
  return out;
}
