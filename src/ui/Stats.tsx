import { useS } from '../store/store';
import * as E from '../domain/engine';
import { declarationState, validatedEntries } from '../domain/harvest';
import { eur } from '../domain/money';
import { Bar, Card, Stat, Table } from './ui';
import { speciesLabel } from './helpers';
import type { Jornada } from '../domain/types';

/** §9 indicators over a set of jornadas. Aggregates only — no per-hunter data. */
export function StatsPanel({ jornadas, scope }: { jornadas: Jornada[]; scope: string }) {
  const s = useS();
  const jIds = new Set(jornadas.map((j) => j.id));
  const bookings = s.bookings.filter((b) => jIds.has(b.jornadaId));
  const done = jornadas.filter((j) => j.status !== 'cancelada' && j.status !== 'rascunho' && E.jornadaEnd(j) < s.now);
  const doneIds = new Set(done.map((j) => j.id));
  const doneBookings = bookings.filter((b) => doneIds.has(b.jornadaId) && E.CONFIRMED_LIKE.includes(b.status));

  // Harvest by species and season — declared vs validated
  const harvest = new Map<string, { declared: number; validated: number }>();
  for (const d of s.declarations) {
    const b = bookings.find((x) => x.id === d.bookingId);
    if (!b || d.syncStatus !== 'sincronizado') continue;
    const season = E.getJornada(s, b.jornadaId).season;
    for (const e of d.entries) {
      const k = `${season}|${e.species}`;
      const h = harvest.get(k) ?? { declared: 0, validated: 0 };
      h.declared += e.quantity;
      harvest.set(k, h);
    }
    for (const e of validatedEntries(d) ?? []) {
      const k = `${season}|${e.species}`;
      const h = harvest.get(k) ?? { declared: 0, validated: 0 };
      h.validated += e.quantity;
      harvest.set(k, h);
    }
  }
  // Coverage
  const cov = { declarado: 0, validado: 0, corrigido: 0, zero: 0, semResposta: 0, porDeclarar: 0 };
  let present = 0;
  let absent = 0;
  for (const b of doneBookings) {
    const j = E.getJornada(s, b.jornadaId);
    const attended = s.attendance.some((a) => a.bookingId === b.id && a.status === 'presente');
    if (b.status === 'ausente') { absent++; continue; }
    if (attended) present++;
    const st = declarationState(attended, s.declarations.find((d) => d.bookingId === b.id), E.jornadaEnd(j), s.now);
    if (st === 'declarado') cov.declarado++;
    else if (st === 'validado') cov.validado++;
    else if (st === 'corrigido') cov.corrigido++;
    else if (st === 'zero_abates') cov.zero++;
    else if (st === 'sem_resposta') cov.semResposta++;
    else if (st === 'sem_declaração') cov.porDeclarar++;
  }
  const covTotal = cov.declarado + cov.validado + cov.corrigido + cov.zero + cov.semResposta + cov.porDeclarar;
  // Occupancy and value
  const published = jornadas.filter((j) => j.status === 'publicada');
  const slots = published.reduce((a, j) => a + j.slots, 0);
  const taken = published.reduce((a, j) => a + s.bookings.filter((b) => b.jornadaId === j.id && E.CONFIRMED_LIKE.includes(b.status)).length, 0);
  const totals = E.ledgerTotals(s.ledger.filter((l) => bookings.some((b) => b.id === l.bookingId)));
  // Territorial distribution
  const byRegion = new Map<string, number>();
  for (const j of jornadas.filter((x) => x.status === 'publicada')) {
    const r = E.getZone(s, j.zoneId).region;
    byRegion.set(r, (byRegion.get(r) ?? 0) + 1);
  }
  const totalHarvest = [...harvest.values()].reduce((a, h) => a + h.validated, 0);

  return (
    <div className="space-y-4">
      <p className="text-xs text-stone-500">Âmbito: <strong>{scope}</strong>. Valores agregados; valores declarados e validados são mostrados em separado.</p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Ocupação (jornadas publicadas)" value={`${slots ? Math.round((taken / slots) * 100) : 0}%`} sub={`${taken} de ${slots} vagas`} />
        <Stat label="Valor transacionado" value={eur(totals.hunterPaid - totals.refunds)} sub={`pago ${eur(totals.hunterPaid)} · reembolsos ${eur(totals.refunds)}`} />
        <Stat label="Presenças (jornadas concluídas)" value={`${present}`} sub={`${absent} ausente(s)`} />
        <Stat label="Abates por participante (validados)" value={present ? (totalHarvest / present).toFixed(2).replace('.', ',') : '—'} sub="esforço e resultado" />
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <Card title={`Abates por espécie e época — ${scope}`}>
          <Table head={['Época', 'Espécie', 'Declarado', 'Validado']} rows={[...harvest.entries()].sort().map(([k, v]) => {
            const [season, sp] = k.split('|');
            return [season, speciesLabel(sp), v.declared, v.validated];
          })} empty="Ainda sem declarações." />
        </Card>
        <Card title={`Cobertura das declarações — ${scope}`}>
          <div className="space-y-2">
            <Bar label="Declarado (por validar)" value={cov.declarado} max={covTotal} />
            <Bar label="Validado" value={cov.validado} max={covTotal} />
            <Bar label="Corrigido" value={cov.corrigido} max={covTotal} />
            <Bar label="Zero abates" value={cov.zero} max={covTotal} />
            <Bar label="Sem resposta" value={cov.semResposta} max={covTotal} />
            <Bar label="Ainda no prazo" value={cov.porDeclarar} max={covTotal} />
          </div>
          <p className="text-xs text-stone-500 mt-2">Base: {covTotal} caçadores presentes em jornadas concluídas. “Zero abates” e “Sem resposta” são contados em separado.</p>
        </Card>
        <Card title={`Ocupação por jornada — ${scope}`}>
          <div className="space-y-2 max-h-72 overflow-auto">
            {published.map((j) => {
              const n = s.bookings.filter((b) => b.jornadaId === j.id && E.CONFIRMED_LIKE.includes(b.status)).length;
              return <Bar key={j.id} label={`${j.date.split('-').reverse().join('/')} · ${E.getZone(s, j.zoneId).name}`} value={n} max={j.slots} text={`${n}/${j.slots}`} />;
            })}
          </div>
        </Card>
        <Card title={`Distribuição territorial — ${scope}`}>
          <div className="space-y-2">
            {[...byRegion.entries()].map(([r, n]) => <Bar key={r} label={r} value={n} max={Math.max(...byRegion.values())} text={`${n} jornada(s)`} />)}
          </div>
        </Card>
      </div>
    </div>
  );
}
