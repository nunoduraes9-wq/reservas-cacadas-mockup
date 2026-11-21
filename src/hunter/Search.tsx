import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { FILTERS_KEY_PREFIX, useMe, useS } from '../store/store';
import * as E from '../domain/engine';
import { priceBreakdown } from '../domain/pricing';
import { eur, parseEur } from '../domain/money';
import { MODALITIES, REGIONS } from '../domain/seed';
import { SpeciesSearch } from '../ui/SpeciesSearch';
import { Button, Chip, Empty, Field, Input, Meter, cap, cx } from '../ui/ui';
import { DateTile } from '../ui/Topo';
import { MapView } from '../ui/MapView';
import { approxArea, speciesLabel } from '../ui/helpers';
import { PageHead } from './HunterApp';

type Filters = { species: string[]; regions: string[]; modalities: string[]; from: string; to: string; min: string; max: string };
const EMPTY: Filters = { species: [], regions: [], modalities: [], from: '', to: '', min: '', max: '' };

/** Reads saved filters, including the older format with one value per filter. */
function loadFilters(key: string): Filters {
  try {
    const raw = JSON.parse(sessionStorage.getItem(key) ?? '{}');
    const list = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : typeof v === 'string' && v ? [v] : []);
    return { ...EMPTY, ...raw, species: list(raw.species), regions: list(raw.regions ?? raw.region), modalities: list(raw.modalities ?? raw.modality) };
  } catch {
    return EMPTY;
  }
}

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/** Remounted per user, so each demo user starts from their own saved filters. */
export function Search() {
  const userId = useS().currentUserId;
  return <SearchView key={userId ?? ''} />;
}

function SearchView() {
  const s = useS();
  const me = useMe()!;
  // Saved per user, so switching user in the demo menu starts with that user's own filters.
  const KEY = `${FILTERS_KEY_PREFIX}:${s.currentUserId}`;
  const [f, setF] = useState<Filters>(() => loadFilters(KEY));
  const [view, setView] = useState<'lista' | 'mapa'>('lista');
  const [showFilters, setShowFilters] = useState(false);
  // Updates go through the previous state, so quick taps on several chips all count.
  const upd = <K extends keyof Filters>(k: K, v: Filters[K] | ((cur: Filters[K]) => Filters[K])) => setF((prev) => {
    const n = { ...prev, [k]: typeof v === 'function' ? (v as (cur: Filters[K]) => Filters[K])(prev[k]) : v };
    try { sessionStorage.setItem(KEY, JSON.stringify(n)); } catch { /* ignore */ }
    return n;
  });
  const clear = () => { setF(EMPTY); try { sessionStorage.removeItem(KEY); } catch { /* ignore */ } };

  const min = f.min ? parseEur(f.min) : NaN;
  const max = f.max ? parseEur(f.max) : NaN;
  const listed = s.jornadas.filter((j) => E.isListed(s, j));
  // Quick chips: the species that have jornadas now, most offered first. Any other species is one search away.
  const counts = new Map<string, number>();
  for (const j of listed) for (const sp of j.species) counts.set(sp, (counts.get(sp) ?? 0) + 1);
  const quick = [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)! || speciesLabel(a).localeCompare(speciesLabel(b), 'pt'));
  for (const sp of f.species) if (!quick.includes(sp)) quick.unshift(sp);
  // Several values in one filter widen the search (perdiz or coelho); different filters narrow it.
  const results = listed
    .filter((j) => {
      const z = E.getZone(s, j.zoneId);
      const total = priceBreakdown(E.jornadaPriceFor(s, me.id, j)).hunterTotal;
      return (!f.species.length || j.species.some((sp) => f.species.includes(sp))) && (!f.regions.length || f.regions.includes(z.region))
        && (!f.modalities.length || f.modalities.includes(j.modality))
        && (!f.from || j.date >= f.from) && (!f.to || j.date <= f.to) && (isNaN(min) || total >= min) && (isNaN(max) || total <= max);
    })
    .sort((a, b) => E.jornadaStart(a) - E.jornadaStart(b));
  const active = f.species.length + f.regions.length + f.modalities.length > 0 || !!(f.from || f.to || f.min || f.max);
  // Filters set in the collapsed panel stay visible as removable tags, so nothing hides jornadas silently.
  const extra: { key: string; label: string; remove: () => void }[] = [
    ...f.regions.map((r) => ({ key: `r-${r}`, label: r, remove: () => upd('regions', (cur) => toggle(cur, r)) })),
    ...f.modalities.map((m) => ({ key: `m-${m}`, label: cap(m), remove: () => upd('modalities', (cur) => toggle(cur, m)) })),
    ...(f.from ? [{ key: 'from', label: `Desde ${f.from.split('-').reverse().join('/')}`, remove: () => upd('from', '') }] : []),
    ...(f.to ? [{ key: 'to', label: `Até ${f.to.split('-').reverse().join('/')}`, remove: () => upd('to', '') }] : []),
    ...(f.min ? [{ key: 'min', label: `Mín. ${f.min} €`, remove: () => upd('min', '') }] : []),
    ...(f.max ? [{ key: 'max', label: `Máx. ${f.max} €`, remove: () => upd('max', '') }] : []),
  ];
  const missing = f.species.filter((sp) => !counts.has(sp));
  const chip = (on: boolean) => cx('h-9 px-3.5 rounded-full text-sm whitespace-nowrap border transition-colors duration-150', on ? 'bg-mato-800 border-mato-800 text-stone-50' : 'bg-white border-stone-900/10 text-stone-700 hover:border-stone-900/25');

  return (
    <div>
      <PageHead title="Jornadas disponíveis">
        <p className="text-sm text-stone-500 mt-1">{results.length} {results.length === 1 ? 'jornada' : 'jornadas'} {active ? 'com estes filtros' : 'nas próximas semanas'}</p>
      </PageHead>
      <div className="px-4 space-y-3">
        <div className="-mx-4 px-4 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Espécies (pode escolher várias)">
          <button onClick={() => upd('species', [])} aria-pressed={!f.species.length} className={chip(!f.species.length)}>Todas as espécies</button>
          {quick.map((x) => (
            <button key={x} onClick={() => upd('species', (cur) => toggle(cur, x))} aria-pressed={f.species.includes(x)} className={chip(f.species.includes(x))}>
              {speciesLabel(x)}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2">
          <button className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-stone-900/10 bg-white text-sm text-stone-800 hover:border-stone-900/25 transition-colors duration-150" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters}>
            <SlidersHorizontal aria-hidden size={16} strokeWidth={1.5} />Filtros{active && <span className="h-1.5 w-1.5 rounded-full bg-latao-500" aria-label="ativos" />}
          </button>
          <div className="inline-flex rounded-lg border border-stone-900/10 bg-white p-0.5 text-sm" role="group" aria-label="Vista">
            {(['lista', 'mapa'] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={cx('h-8 px-3 rounded-md transition-colors duration-150', view === v ? 'bg-stone-100 text-stone-900 font-medium' : 'text-stone-500 hover:text-stone-900')}>{v === 'lista' ? 'Lista' : 'Mapa'}</button>
            ))}
          </div>
        </div>
        {!showFilters && extra.length > 0 && (
          <div className="flex flex-wrap gap-2" aria-label="Filtros ativos">
            {extra.map((x) => (
              <button key={x.key} onClick={x.remove} className="inline-flex items-center gap-1.5 h-8 pl-3 pr-2 rounded-full bg-latao-100 text-sm text-latao-700 hover:bg-latao-200 transition-colors duration-150" aria-label={`Remover filtro ${x.label}`}>
                {x.label}<X aria-hidden size={14} strokeWidth={1.5} />
              </button>
            ))}
          </div>
        )}
        {showFilters && (
          <div className="space-y-4 bg-white rounded-xl border border-stone-900/[0.08] p-4">
            <div>
              <div className="text-sm font-medium text-stone-800 mb-1">Espécies</div>
              <SpeciesSearch icons={false} exclude={f.species} onPick={(sp) => upd('species', (cur) => [...cur, sp])} label="Acrescentar espécie" placeholder="Perdiz, tordo, pato, javali…" />
              {f.species.length > 0 && <p className="text-xs text-stone-500 mt-1.5">{f.species.map(speciesLabel).join(', ')}</p>}
            </div>
            <MultiChips label="Regiões" options={REGIONS} value={f.regions} onToggle={(o) => upd('regions', (cur) => toggle(cur, o))} />
            <MultiChips label="Modalidades" options={MODALITIES} value={f.modalities} onToggle={(o) => upd('modalities', (cur) => toggle(cur, o))} format={cap} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="De"><Input type="date" value={f.from} onChange={(e) => upd('from', e.target.value)} /></Field>
              <Field label="Até"><Input type="date" value={f.to} onChange={(e) => upd('to', e.target.value)} /></Field>
              <Field label="Preço mín. €"><Input inputMode="decimal" value={f.min} onChange={(e) => upd('min', e.target.value)} placeholder="0" /></Field>
              <Field label="Preço máx. €"><Input inputMode="decimal" value={f.max} onChange={(e) => upd('max', e.target.value)} placeholder="500" /></Field>
            </div>
            {active && <Button variant="ghost" className="w-full" onClick={clear}><X aria-hidden size={16} strokeWidth={1.5} />Limpar filtros</Button>}
          </div>
        )}
      </div>

      {results.length === 0 ? (
        <Empty>
          <p>{missing.length && missing.length === f.species.length ? `Ainda não há jornadas de ${missing.map((x) => speciesLabel(x).toLowerCase()).join(' nem de ')} publicadas` : 'Sem jornadas para estes filtros'}</p>
          <Button small variant="secondary" className="mt-2" onClick={clear}>Limpar filtros</Button>
        </Empty>
      ) : view === 'mapa' ? (
        <div className="p-4 space-y-2">
          <MapView height={360} icnf shapes={{ circles: [...new Set(results.map((j) => j.zoneId))].map((zid) => {
            const z = E.getZone(s, zid);
            const a = approxArea(z);
            return { center: a.center, radiusM: a.radiusM, label: `${z.name} (área aproximada)` };
          }) }} />
          <p className="text-xs text-stone-500">Os círculos são a área aproximada de cada zona; o ponto de encontro só aparece depois da reserva confirmada. Ligue "Zonas de caça (ICNF)" para ver os limites oficiais e toque no mapa para saber que zona é.</p>
          {results.map((j) => <ResultCard key={j.id} id={j.id} />)}
        </div>
      ) : (
        <ul className="p-4 space-y-3">{results.map((j) => <li key={j.id}><ResultCard id={j.id} /></li>)}</ul>
      )}
    </div>
  );
}

function MultiChips({ label, options, value, onToggle, format = (x: string) => x }: { label: string; options: string[]; value: string[]; onToggle: (o: string) => void; format?: (x: string) => string }) {
  return (
    <div role="group" aria-label={label}>
      <div className="text-sm font-medium text-stone-800 mb-1.5">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button key={o} onClick={() => onToggle(o)} aria-pressed={value.includes(o)}
            className={cx('h-8 px-3 rounded-full text-sm border transition-colors duration-150', value.includes(o) ? 'bg-mato-800 border-mato-800 text-stone-50' : 'bg-white border-stone-900/10 text-stone-700 hover:border-stone-900/25')}>
            {format(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

function ResultCard({ id }: { id: string }) {
  const s = useS();
  const me = useMe()!;
  const j = E.getJornada(s, id);
  const z = E.getZone(s, j.zoneId);
  const free = E.freeSlots(s, j);
  const resale = E.resaleSlots(s, j);
  const mine = E.jornadaPriceFor(s, me.id, j);
  const total = priceBreakdown(mine).hunterTotal;
  const lunch = j.extras?.some((x) => /almo/i.test(x.label));
  return (
    <Link to={`/c/jornada/${j.id}`} className="flex gap-4 bg-white rounded-2xl border border-stone-900/[0.08] p-3 pr-4 shadow-[0_1px_2px_rgba(31,27,22,0.04)] hover:border-stone-900/20 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-mato-600">
      <DateTile seed={z.id} date={j.date} />
      <div className="flex-1 min-w-0 py-0.5">
        <div className="flex items-start justify-between gap-3">
          <div className="font-medium text-stone-900 leading-snug">{z.name}</div>
          <div className="text-right flex-none">
            <div className="font-display text-[20px] leading-tight text-stone-900 whitespace-nowrap">{eur(total)}</div>
            <div className="text-[11px] text-stone-500 whitespace-nowrap">{mine < j.basePrice ? 'o seu preço' : 'total c/ taxa'}</div>
          </div>
        </div>
        <div className="text-sm text-stone-600 mt-0.5">{j.species.map(speciesLabel).join(', ')} · {j.modality}</div>
        <div className="text-xs text-stone-500 mt-1">{z.region} · <span className="font-code">{j.startTime}</span> · {j.admissionMode === 'sorteio' ? 'sorteio' : 'reserva imediata'}</div>
        <div className="mt-2.5 flex items-center gap-2">
          <Meter value={j.slots - free} max={j.slots} className="flex-1" />
          <span className="text-xs text-stone-600 whitespace-nowrap">{free} de {j.slots} vagas</span>
        </div>
        {(resale > 0 || lunch) && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {resale > 0 && <Chip tone="amber">Vaga de revenda</Chip>}
            {lunch && <Chip tone="brown">Almoço no local</Chip>}
          </div>
        )}
      </div>
    </Link>
  );
}
