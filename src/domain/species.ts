// Game species catalogue (espécies cinegéticas) and the per-zone hunting calendar.
// The default periods and days are INDICATIVE, loosely based on the national hunting calendar
// (Portaria n.º 67/2024 and later ICNF decisions). Each zone confirms or narrows them for its own
// management plan; jornadas are checked against the zone's values, not against this table.

export type SpeciesGroup = 'caça maior' | 'caça menor';

export interface GameSpecies {
  id: string;
  label: string;
  group: SpeciesGroup;
  kind: 'mamífero' | 'ave';
  /** Extra search words (family names, plurals). */
  keywords?: string[];
  /** Default period, as MM-DD. When from > to the period crosses the new year. */
  from: string;
  to: string;
  /** Default hunting days: 0 = domingo … 6 = sábado. */
  days: number[];
  holidays: boolean;
}

/** One species in one zone: when it may be hunted there. */
export interface SpeciesCalendar {
  species: string;
  from: string; // MM-DD
  to: string; // MM-DD
  days: number[]; // 0 = domingo … 6 = sábado
  holidays: boolean; // also on national public holidays
}

const QD = [4, 0]; // quintas e domingos
const ALL = [0, 1, 2, 3, 4, 5, 6];
const DUCK = ['pato', 'patos', 'aquáticas', 'aves aquáticas'];
const THRUSH = ['tordo', 'tordos'];
const PIGEON = ['pombo', 'pombos'];
const CORVID = ['corvídeos', 'predadores'];

const g = (id: string, label: string, group: SpeciesGroup, kind: GameSpecies['kind'], from: string, to: string, days: number[], keywords: string[] = []): GameSpecies =>
  ({ id, label, group, kind, from, to, days, holidays: days.length < 7, keywords });

export const GAME_SPECIES: GameSpecies[] = [
  // caça menor · mamíferos
  g('coelho-bravo', 'Coelho-bravo', 'caça menor', 'mamífero', '10-01', '12-31', QD, ['coelho']),
  g('lebre', 'Lebre', 'caça menor', 'mamífero', '10-01', '12-31', QD),
  g('raposa', 'Raposa', 'caça menor', 'mamífero', '10-01', '02-28', QD, ['predadores']),
  g('saca-rabos', 'Saca-rabos', 'caça menor', 'mamífero', '10-01', '02-28', QD, ['predadores', 'manguço']),
  // caça menor · aves
  g('perdiz-vermelha', 'Perdiz-vermelha', 'caça menor', 'ave', '10-01', '01-31', QD, ['perdiz']),
  g('codorniz', 'Codorniz', 'caça menor', 'ave', '08-15', '09-30', QD),
  g('faisao', 'Faisão', 'caça menor', 'ave', '10-01', '12-31', QD),
  g('rola-comum', 'Rola-comum', 'caça menor', 'ave', '08-24', '08-31', QD, ['rola', 'rola-brava']),
  g('pombo-torcaz', 'Pombo-torcaz', 'caça menor', 'ave', '10-01', '02-28', QD, PIGEON),
  g('pombo-bravo', 'Pombo-bravo', 'caça menor', 'ave', '10-01', '02-28', QD, PIGEON),
  g('pombo-da-rocha', 'Pombo-da-rocha', 'caça menor', 'ave', '10-01', '02-28', QD, PIGEON),
  g('tordo-comum', 'Tordo-comum', 'caça menor', 'ave', '10-01', '02-28', QD, THRUSH),
  g('tordo-ruivo', 'Tordo-ruivo', 'caça menor', 'ave', '10-01', '02-28', QD, THRUSH),
  g('tordo-zornal', 'Tordo-zornal', 'caça menor', 'ave', '10-01', '02-28', QD, THRUSH),
  g('tordeia', 'Tordeia', 'caça menor', 'ave', '10-01', '02-28', QD, THRUSH),
  g('estorninho-malhado', 'Estorninho-malhado', 'caça menor', 'ave', '10-01', '02-28', QD, ['estorninho']),
  g('galinhola', 'Galinhola', 'caça menor', 'ave', '11-01', '02-28', QD),
  g('narceja-comum', 'Narceja-comum', 'caça menor', 'ave', '10-01', '01-31', QD, ['narceja', 'narcejas']),
  g('narceja-galega', 'Narceja-galega', 'caça menor', 'ave', '10-01', '01-31', QD, ['narceja', 'narcejas']),
  g('tarambola-dourada', 'Tarambola-dourada', 'caça menor', 'ave', '10-01', '01-31', QD, ['tarambola']),
  g('abibe', 'Abibe', 'caça menor', 'ave', '10-01', '01-31', QD),
  g('gralha-preta', 'Gralha-preta', 'caça menor', 'ave', '10-01', '02-28', QD, ['gralha', ...CORVID]),
  g('pega-rabuda', 'Pega-rabuda', 'caça menor', 'ave', '10-01', '02-28', QD, ['pega', ...CORVID]),
  g('gaio', 'Gaio', 'caça menor', 'ave', '10-01', '02-28', QD, CORVID),
  g('pato-real', 'Pato-real', 'caça menor', 'ave', '10-01', '01-31', QD, DUCK),
  g('frisada', 'Frisada', 'caça menor', 'ave', '10-01', '01-31', QD, DUCK),
  g('piadeira', 'Piadeira', 'caça menor', 'ave', '10-01', '01-31', QD, DUCK),
  g('marrequinha', 'Marrequinha', 'caça menor', 'ave', '10-01', '01-31', QD, DUCK),
  g('pato-trombeteiro', 'Pato-trombeteiro', 'caça menor', 'ave', '10-01', '01-31', QD, DUCK),
  g('arrabio', 'Arrábio', 'caça menor', 'ave', '10-01', '01-31', QD, DUCK),
  g('zarro', 'Zarro', 'caça menor', 'ave', '10-01', '01-31', QD, DUCK),
  g('negrinha', 'Negrinha', 'caça menor', 'ave', '10-01', '01-31', QD, DUCK),
  g('galeirao', 'Galeirão', 'caça menor', 'ave', '10-01', '01-31', QD, ['aquáticas', 'aves aquáticas']),
  // caça maior
  g('javali', 'Javali', 'caça maior', 'mamífero', '10-01', '02-28', ALL, ['porco', 'montaria']),
  g('veado', 'Veado', 'caça maior', 'mamífero', '09-15', '02-28', ALL, ['cervo', 'cervídeos']),
  g('gamo', 'Gamo', 'caça maior', 'mamífero', '09-15', '02-28', ALL, ['cervídeos']),
  g('corco', 'Corço', 'caça maior', 'mamífero', '04-01', '07-31', ALL, ['cervídeos']),
  g('muflao', 'Muflão', 'caça maior', 'mamífero', '10-01', '02-28', ALL),
];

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
  return sp ? { species, from: sp.from, to: sp.to, days: [...sp.days], holidays: sp.holidays } : { species, from: '10-01', to: '02-28', days: [...QD], holidays: true };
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

export function inPeriod(date: string, from: string, to: string): boolean {
  const md = date.slice(5);
  return from <= to ? md >= from && md <= to : md >= from || md <= to;
}

export function fmtDayMonth(md: string): string {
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
export function calendarProblems(calendar: SpeciesCalendar[] | undefined, species: string[], date: string): string[] {
  const out: string[] = [];
  const wd = weekdayOf(date);
  const hol = holidayName(date);
  for (const sp of species) {
    const c = calendar?.find((x) => x.species === sp) ?? defaultCalendar(sp);
    const name = speciesLabel(sp);
    if (!inPeriod(date, c.from, c.to)) out.push(`${name}: fora do período de caça da zona (${fmtPeriod(c)}).`);
    else if (!c.days.includes(wd) && !(hol && c.holidays))
      out.push(`${name}: ${hol ? `${hol} (${WEEKDAYS_LONG[wd]})` : WEEKDAYS_LONG[wd]} não é dia de caça nesta zona (${fmtDays(c)}).`);
  }
  return out;
}
