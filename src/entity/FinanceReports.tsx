import { useState } from 'react';
import * as E from '../domain/engine';
import { eur } from '../domain/money';
import { fmtDate, fmtDateTime } from '../domain/time';
import { BookingChip, Button, Card, Chip, Select, Stat, Table } from '../ui/ui';
import { downloadText } from '../ui/helpers';
import { StatsPanel } from '../ui/Stats';
import { AuditTable } from '../ui/AuditTable';
import { H1, useScope } from './EntityApp';

const LEDGER_LABEL: Record<string, string> = {
  pagamento: 'Pagamento do caçador', comissão_caçador: 'Taxa do caçador (5%)', comissão_entidade: 'Comissão da entidade (5%)', reembolso: 'Reembolso ao caçador',
  penalização_entidade: 'Penalização da entidade (2,5%)', retenção_plataforma: 'Retenção da plataforma (2,5%)', valor_entidade: 'Valor para a entidade (95%)',
};
export { LEDGER_LABEL };

export function Resale() {
  const { s, jornadas, bookings } = useScope();
  const cancelled = bookings.filter((b) => b.status === 'cancelada_pelo_caçador').sort((a, b) => a.cancelledAt! - b.cancelledAt!);
  const open = jornadas.filter((j) => E.resaleSlots(s, j) > 0 && E.jornadaStart(j) > s.now);
  return (
    <div className="space-y-4">
      <H1>Cancelamentos e revenda</H1>
      <Card title="Vagas em revenda (abertas)">
        <Table head={['Jornada', 'Vagas de revenda', 'Fila (FIFO)']} rows={open.map((j) => [
          `${fmtDate(j.date)} · ${E.getZone(s, j.zoneId).name}`, E.resaleSlots(s, j),
          E.pendingResales(s, j.id).map((b, i) => `${i + 1}. ${b.code} (${E.userName(s, b.hunterId)})`).join(' · '),
        ])} empty="Sem vagas em revenda." />
      </Card>
      <Card title="Cancelamentos pelos caçadores (por ordem de cancelamento)">
        <Table head={['#', 'Cancelada em', 'Reserva', 'Caçador', 'Jornada', 'Situação', 'Revendida a', 'Reembolso']} rows={cancelled.map((b, i) => {
          const j = E.getJornada(s, b.jornadaId);
          const to = b.resoldToBookingId ? E.getBooking(s, b.resoldToBookingId) : undefined;
          const t = E.ledgerTotals(E.bookingLedger(s, b.id));
          return [i + 1, fmtDateTime(b.cancelledAt!), <span key="c" className="font-mono text-xs">{b.code}</span>, E.userName(s, b.hunterId),
            `${fmtDate(j.date)} · ${E.getZone(s, j.zoneId).name}`, <BookingChip key="s" b={b} />,
            to ? `${to.code} (${E.userName(s, to.hunterId)})` : '—', b.resaleStatus === 'aguarda_revenda' ? 'a decidir' : eur(t.refunds)];
        })} empty="Sem cancelamentos." />
      </Card>
      <Card title="Cancelamentos pela entidade">
        <Table head={['Reserva', 'Caçador', 'Jornada', 'Reembolso', 'Penalização']} rows={bookings.filter((b) => b.status === 'cancelada_pela_entidade').map((b) => {
          const j = E.getJornada(s, b.jornadaId);
          const t = E.ledgerTotals(E.bookingLedger(s, b.id));
          return [b.code, E.userName(s, b.hunterId), `${fmtDate(j.date)} · ${E.getZone(s, j.zoneId).name}`, eur(t.refunds), eur(t.penalties)];
        })} />
      </Card>
    </div>
  );
}

export function Finance() {
  const { s, entity, jornadas, bookings } = useScope();
  const ids = new Set(bookings.map((b) => b.id));
  const ledger = s.ledger.filter((l) => ids.has(l.bookingId));
  const t = E.ledgerTotals(ledger);
  const pending = s.payments.filter((p) => p.status === 'pendente' && ids.has(p.bookingId));
  const [sel, setSel] = useState('');
  const withLedger = bookings.filter((b) => ledger.some((l) => l.bookingId === b.id));
  const selB = withLedger.find((b) => b.id === sel) ?? withLedger[0];
  return (
    <div className="space-y-4">
      <H1 actions={<Button onClick={() => downloadText(`reservas-${entity.id}.csv`, E.bookingCsv(s, bookings))}>Exportar CSV</Button>}>Financeiro</H1>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Recebido (pagamentos confirmados)" value={eur(t.hunterPaid)} sub={`${pending.length} pendente(s): ${eur(pending.reduce((a, p) => a + p.amount, 0))}`} />
        <Stat label="Comissões da entidade (5%)" value={eur(t.entityCommissions)} sub="líquido de anulações" />
        <Stat label="Penalizações" value={eur(t.penalties)} sub="cancelamentos pela entidade" />
        <Stat label="Líquido a receber" value={eur(t.entityNet)} sub={`reembolsos a caçadores: ${eur(t.refunds)}`} />
      </div>
      <Card title="Líquido por jornada">
        <Table head={['Jornada', 'Estado', 'Reservas pagas', 'Valor entidade', 'Penalizações', 'Líquido']} rows={jornadas.filter((j) => bookings.some((b) => b.jornadaId === j.id)).map((j) => {
          const jb = new Set(bookings.filter((b) => b.jornadaId === j.id).map((b) => b.id));
          const jt = E.ledgerTotals(ledger.filter((l) => jb.has(l.bookingId)));
          return [`${fmtDate(j.date)} · ${E.getZone(s, j.zoneId).name}`, E.jornadaStatus(s, j), bookings.filter((b) => b.jornadaId === j.id && b.confirmedAt).length,
            eur(jt.entityGross), eur(jt.penalties), <strong key="n">{eur(jt.entityNet)}</strong>];
        })} />
      </Card>
      <Card title="Penalizações por jornadas canceladas">
        <Table head={['Jornada', 'Cancelada em', 'Reservas reembolsadas', 'Reembolsos', 'Penalização']} rows={jornadas.filter((j) => j.status === 'cancelada').map((j) => {
          const jb = bookings.filter((b) => b.jornadaId === j.id && b.status === 'cancelada_pela_entidade');
          const jt = E.ledgerTotals(ledger.filter((l) => jb.some((b) => b.id === l.bookingId)));
          const n = jb.filter((b) => E.bookingLedger(s, b.id).some((l) => l.type === 'penalização_entidade')).length;
          return [`${fmtDate(j.date)} · ${E.getZone(s, j.zoneId).name}`, j.cancelledAt ? fmtDateTime(j.cancelledAt) : '—', n, eur(jt.refunds),
            <strong key="p">{n} × {eur(n ? jt.penalties / n : 0)} = {eur(jt.penalties)}</strong>];
        })} empty="Nenhuma jornada cancelada." />
      </Card>
      <Card title="Extrato por reserva" actions={
        <Select value={selB?.id ?? ''} onChange={(e) => setSel(e.target.value)} className="!w-auto" aria-label="Reserva">
          {withLedger.map((b) => <option key={b.id} value={b.id}>{b.code} · {E.userName(s, b.hunterId)} · {fmtDate(E.getJornada(s, b.jornadaId).date)}</option>)}
        </Select>
      }>
        {selB && <>
          <div className="mb-2 flex gap-2 items-center"><BookingChip b={selB} />{selB.resaleOfBookingId && <Chip tone="amber">Revenda de {E.getBooking(s, selB.resaleOfBookingId).code}</Chip>}</div>
          <Table head={['Data', 'Movimento', 'Parte', 'Valor', 'Nota']} rows={E.bookingLedger(s, selB.id).map((l) => [
            fmtDateTime(l.at), LEDGER_LABEL[l.type], l.party, <span key="v" className={l.amount < 0 ? 'text-red-700' : ''}>{eur(l.amount)}</span>, l.note ?? '',
          ])} />
          {(() => { const bt = E.ledgerTotals(E.bookingLedger(s, selB.id)); return (
            <p className="text-sm mt-2">Resultado: caçador pagou {eur(bt.hunterPaid)}, reembolso {eur(bt.refunds)} · entidade {eur(bt.entityNet)} · plataforma {eur(bt.platformRevenue)}</p>
          ); })()}
        </>}
      </Card>
    </div>
  );
}

export function Reports() {
  const { jornadas, zoneId, zones } = useScope();
  return (
    <div>
      <H1>Relatórios</H1>
      <StatsPanel jornadas={jornadas} scope={zoneId ? `zona ${zones[0]?.name}` : 'zonas próprias'} />
    </div>
  );
}

export function History() {
  const { s, entity, allZones } = useScope();
  const zoneIds = new Set(allZones.map((z) => z.id));
  const jIds = new Set(s.jornadas.filter((j) => zoneIds.has(j.zoneId)).map((j) => j.id));
  const bIds = new Set(s.bookings.filter((b) => jIds.has(b.jornadaId)).map((b) => b.id));
  const own = new Set<string>([entity.id, ...zoneIds, ...jIds, ...bIds,
    ...s.payments.filter((p) => bIds.has(p.bookingId)).map((p) => p.id),
    ...s.declarations.filter((d) => bIds.has(d.bookingId)).map((d) => d.id),
    ...s.applications.filter((a) => jIds.has(a.jornadaId)).map((a) => a.id)]);
  return (
    <div>
      <H1>Histórico</H1>
      <AuditTable entries={s.audit.filter((a) => own.has(a.targetId))} />
    </div>
  );
}
