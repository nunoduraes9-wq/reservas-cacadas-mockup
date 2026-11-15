import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useS } from '../store/store';
import * as E from '../domain/engine';
import { priceBreakdown } from '../domain/pricing';
import { eur, parseEur } from '../domain/money';
import { fmtDate, weekday } from '../domain/time';
import { MODALITIES, REGIONS, SPECIES } from '../domain/seed';
import { Button, Chip, Empty, Field, Input, Select, Tag, cx } from '../ui/ui';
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
  const [showFilters, setShowFilters] = useState(true);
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
      <PageHead title="Pesquisar jornadas" />
      <div className="px-4 space-y-3">
        <button className="text-sm text-mato-700 hover:text-mato-800 transition-colors duration-150" onClick={() => setShowFilters((v) => !v)}>{showFilters ? 'Esconder filtros' : 'Mostrar filtros'}</button>
        {showFilters && (
          <div className="grid grid-cols-2 gap-3 bg-white rounded-xl border border-stone-900/[0.08] p-4">
            <Field label="Espécie"><Select value={f.species} onChange={(e) => upd('species', e.target.value)}><option value="">Todas</option>{SPECIES.map((x) => <option key={x} value={x}>{speciesLabel(x)}</option>)}</Select></Field>
            <Field label="Região"><Select value={f.region} onChange={(e) => upd('region', e.target.value)}><option value="">Todas</option>{REGIONS.map((x) => <option key={x}>{x}</option>)}</Select></Field>
            <Field label="De"><Input type="date" value={f.from} onChange={(e) => upd('from', e.target.value)} /></Field>
            <Field label="Até"><Input type="date" value={f.to} onChange={(e) => upd('to', e.target.value)} /></Field>
            <Field label="Modalidade"><Select value={f.modality} onChange={(e) => upd('modality', e.target.value)}><option value="">Todas</option>{MODALITIES.map((x) => <option key={x}>{x}</option>)}</Select></Field>
            <div className="col-span-2 grid grid-cols-2 gap-3">
              <Field label="Preço mín. €"><Input inputMode="decimal" value={f.min} onChange={(e) => upd('min', e.target.value)} placeholder="0" /></Field>
              <Field label="Preço máx. €"><Input inputMode="decimal" value={f.max} onChange={(e) => upd('max', e.target.value)} placeholder="500" /></Field>
            </div>
            {active && <Button small variant="ghost" className="col-span-2" onClick={clear}>Limpar filtros</Button>}
          </div>
        )}
        <div className="flex items-center justify-between">
          <span className="text-xs text-stone-500">{results.length} jornada(s)</span>
          <div className="inline-flex rounded-lg border border-stone-300 overflow-hidden text-xs" role="group" aria-label="Vista">
            {(['lista', 'mapa'] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} className={cx('px-3 py-1', view === v ? 'bg-mato-700 text-white' : 'bg-white')}>{v === 'lista' ? 'Lista' : 'Mapa'}</button>
            ))}
          </div>
        </div>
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
        <ul className="p-4 space-y-3">{results.map((j) => <li key={j.id}><ResultCard id={j.id} /></li>)}</ul>
      )}
    </div>
  );
}

function ResultCard({ id, compact }: { id: string; compact?: boolean }) {
  const s = useS();
  const j = E.getJornada(s, id);
  const z = E.getZone(s, j.zoneId);
  const free = E.freeSlots(s, j);
  const resale = E.resaleSlots(s, j);
  const total = priceBreakdown(j.basePrice).hunterTotal;
  return (
    <Link to={`/c/jornada/${j.id}`} className="block bg-white rounded-xl border border-stone-900/[0.08] p-4 hover:border-stone-900/20 transition-colors duration-150">
      <div className="flex justify-between gap-2">
        <div>
          <div className="font-medium text-stone-900">{z.name}</div>
          <div className="text-xs text-stone-500">{z.region} · {fmtDate(j.date)} ({weekday(j.date)}) · {j.startTime}</div>
        </div>
        <div className="text-right">
          <div className="font-medium text-stone-900 whitespace-nowrap tabular-nums">{eur(total)}</div>
          <div className="text-[11px] text-stone-500 whitespace-nowrap">total c/ taxa</div>
        </div>
      </div>
      {!compact && (
        <div className="flex flex-wrap gap-1 mt-3">
          {j.species.map((sp) => <Tag key={sp}>{speciesLabel(sp)}</Tag>)}
          <Tag>{j.modality}</Tag>
        </div>
      )}
      <div className="flex flex-wrap gap-1 mt-2 items-center">
        <Chip tone={j.admissionMode === 'sorteio' ? 'purple' : 'blue'}>{j.admissionMode === 'sorteio' ? 'Sorteio' : 'Reserva imediata'}</Chip>
        <span className="text-xs text-stone-600">{free} de {j.slots} vagas livres</span>
        {resale > 0 && <Chip tone="amber">Vaga de revenda</Chip>}
      </div>
    </Link>
  );
}
