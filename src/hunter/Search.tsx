import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { useS } from '../store/store';
import * as E from '../domain/engine';
import { priceBreakdown } from '../domain/pricing';
import { eur, parseEur } from '../domain/money';
import { weekday } from '../domain/time';
import { MODALITIES, REGIONS, SPECIES } from '../domain/seed';
import { Button, Chip, Empty, Field, Figure, Input, Meter, Select, cx } from '../ui/ui';
import { Topo } from '../ui/Topo';
import { MapView } from '../ui/MapView';
import { approxArea, speciesLabel } from '../ui/helpers';
import { PageHead } from './HunterApp';

const KEY = 'jornada-filtros';
const EMPTY = { species: '', region: '', from: '', to: '', modality: '', min: '', max: '' };

export function Search() {
  const s = useS();
  const [f, setF] = useState<typeof EMPTY>(() => {
    try { return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(KEY) ?? '{}') }; } catch { return EMPTY; }
  });
  const [view, setView] = useState<'lista' | 'mapa'>('lista');
  const [showFilters, setShowFilters] = useState(false);
  const upd = (k: keyof typeof EMPTY, v: string) => {
    const n = { ...f, [k]: v };
    setF(n);
    try { sessionStorage.setItem(KEY, JSON.stringify(n)); } catch { /* ignore */ }
  };
  const clear = () => { setF(EMPTY); try { sessionStorage.removeItem(KEY); } catch { /* ignore */ } };

  const min = f.min ? parseEur(f.min) : NaN;
  const max = f.max ? parseEur(f.max) : NaN;
  const results = s.jornadas
    .filter((j) => E.isListed(s, j))
    .filter((j) => {
      const z = E.getZone(s, j.zoneId);
      const total = priceBreakdown(j.basePrice).hunterTotal;
      return (!f.species || j.species.includes(f.species)) && (!f.region || z.region === f.region) && (!f.modality || j.modality === f.modality)
        && (!f.from || j.date >= f.from) && (!f.to || j.date <= f.to) && (isNaN(min) || total >= min) && (isNaN(max) || total <= max);
    })
    .sort((a, b) => E.jornadaStart(a) - E.jornadaStart(b));
  const active = Object.values(f).some(Boolean);

  return (
    <div>
      <PageHead title="Jornadas disponíveis">
        <p className="text-sm text-stone-500 mt-1">{results.length} {results.length === 1 ? 'jornada' : 'jornadas'} {active ? 'com estes filtros' : 'nas próximas semanas'}</p>
      </PageHead>
      <div className="px-4 space-y-3">
        <div className="-mx-4 px-4 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Espécie">
          {['', ...SPECIES].map((x) => (
            <button key={x || 'todas'} onClick={() => upd('species', x)} aria-pressed={f.species === x}
              className={cx('h-9 px-3.5 rounded-full text-sm whitespace-nowrap border transition-colors duration-150', f.species === x ? 'bg-mato-800 border-mato-800 text-stone-50' : 'bg-white border-stone-900/10 text-stone-700 hover:border-stone-900/25')}>
              {x ? speciesLabel(x) : 'Todas as espécies'}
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
        {showFilters && (
          <div className="grid grid-cols-2 gap-3 bg-white rounded-xl border border-stone-900/[0.08] p-4">
            <Field label="Região"><Select value={f.region} onChange={(e) => upd('region', e.target.value)}><option value="">Todas</option>{REGIONS.map((x) => <option key={x}>{x}</option>)}</Select></Field>
            <Field label="Modalidade"><Select value={f.modality} onChange={(e) => upd('modality', e.target.value)}><option value="">Todas</option>{MODALITIES.map((x) => <option key={x}>{x}</option>)}</Select></Field>
            <Field label="De"><Input type="date" value={f.from} onChange={(e) => upd('from', e.target.value)} /></Field>
            <Field label="Até"><Input type="date" value={f.to} onChange={(e) => upd('to', e.target.value)} /></Field>
            <Field label="Preço mín. €"><Input inputMode="decimal" value={f.min} onChange={(e) => upd('min', e.target.value)} placeholder="0" /></Field>
            <Field label="Preço máx. €"><Input inputMode="decimal" value={f.max} onChange={(e) => upd('max', e.target.value)} placeholder="500" /></Field>
            <Field label="Espécie"><Select value={f.species} onChange={(e) => upd('species', e.target.value)}><option value="">Todas</option>{SPECIES.map((x) => <option key={x} value={x}>{speciesLabel(x)}</option>)}</Select></Field>
            <div className="flex items-end">{active && <Button variant="ghost" className="w-full" onClick={clear}><X aria-hidden size={16} strokeWidth={1.5} />Limpar filtros</Button>}</div>
          </div>
        )}
      </div>

      {results.length === 0 ? (
        <Empty>
          <p>Sem jornadas para estes filtros</p>
          <Button small variant="secondary" className="mt-2" onClick={clear}>Limpar filtros</Button>
        </Empty>
      ) : view === 'mapa' ? (
        <div className="p-4 space-y-2">
          <MapView height={360} shapes={{ circles: [...new Set(results.map((j) => j.zoneId))].map((zid) => {
            const z = E.getZone(s, zid);
            const a = approxArea(z);
            return { center: a.center, radiusM: a.radiusM, label: `${z.name} (área aproximada)` };
          }) }} />
          <p className="text-xs text-stone-500">Mostramos apenas a área aproximada. O perímetro e o ponto de encontro ficam visíveis após a reserva confirmada.</p>
          {results.map((j) => <ResultCard key={j.id} id={j.id} compact />)}
        </div>
      ) : (
        <ul className="p-4 space-y-4">{results.map((j) => <li key={j.id}><ResultCard id={j.id} /></li>)}</ul>
      )}
    </div>
  );
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function ResultCard({ id, compact }: { id: string; compact?: boolean }) {
  const s = useS();
  const j = E.getJornada(s, id);
  const z = E.getZone(s, j.zoneId);
  const free = E.freeSlots(s, j);
  const resale = E.resaleSlots(s, j);
  const total = priceBreakdown(j.basePrice).hunterTotal;
  const [y, m, d] = j.date.split('-').map(Number);
  return (
    <Link to={`/c/jornada/${j.id}`} className="group block bg-white rounded-2xl border border-stone-900/[0.08] overflow-hidden shadow-[0_1px_2px_rgba(31,27,22,0.04)] hover:border-stone-900/20 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-mato-600">
      {!compact && (
        <div className="relative h-24">
          <Topo seed={z.id} />
          <div className="absolute inset-x-0 bottom-0 px-4 pb-2.5 pt-6 bg-gradient-to-t from-mato-900/70 to-transparent flex items-end justify-between">
            <span className="text-xs text-stone-100">{z.region} · zona {z.type}</span>
            <span className="text-xs text-latao-200">{j.admissionMode === 'sorteio' ? 'Sorteio' : 'Reserva imediata'}</span>
          </div>
        </div>
      )}
      <div className="p-4 flex gap-4">
        <div className="w-12 flex-none text-center border-r border-stone-900/[0.08] pr-4" aria-label={`${d}/${m}/${y}`}>
          <div className="text-[11px] text-stone-500 leading-none">{weekday(j.date).slice(0, 3)}</div>
          <Figure className="block text-[30px] leading-none text-stone-900 mt-1">{d}</Figure>
          <div className="text-[11px] text-stone-500 leading-none mt-1">{MONTHS[m - 1]}</div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-medium text-stone-900 leading-snug">{z.name}</div>
          <div className="text-sm text-stone-600 mt-0.5">{j.species.map(speciesLabel).join(', ')} · {j.modality}</div>
          <div className="text-xs text-stone-500 mt-0.5">Início às <span className="font-mono">{j.startTime}</span></div>
          <div className="mt-3 flex items-center gap-2">
            <Meter value={j.slots - free} max={j.slots} className="flex-1" />
            <span className="text-xs text-stone-600 whitespace-nowrap">{free} de {j.slots} vagas</span>
          </div>
          {resale > 0 && <div className="mt-2"><Chip tone="amber">Vaga de revenda</Chip></div>}
        </div>
        <div className="text-right flex-none">
          <Figure className="block text-[22px] leading-none text-stone-900 whitespace-nowrap">{eur(total)}</Figure>
          <div className="text-[11px] text-stone-500 mt-1 whitespace-nowrap">total c/ taxa</div>
        </div>
      </div>
    </Link>
  );
}
