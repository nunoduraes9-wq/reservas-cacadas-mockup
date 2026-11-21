import { useState, type ReactNode } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { useAct, useMe, useS } from '../store/store';
import * as E from '../domain/engine';
import { eur } from '../domain/money';
import { fmtDate, fmtDateTime } from '../domain/time';
import { BOOKING_STATUS_LABEL } from '../domain/engine';
import { BarChart3, Building2, CreditCard, LayoutDashboard, MessageSquare, Percent, ScrollText } from 'lucide-react';
import { BookingChip, Button, Card, Chip, Field, Input, Modal, Select, SideNav, Stat, Table, Textarea, Wordmark, cx, cap } from '../ui/ui';
import { MapView } from '../ui/MapView';
import { IcnfCheck } from '../ui/IcnfCheck';
import { defaultCalendar, fmtDays, fmtPeriod, speciesLabel } from '../domain/species';
import { StatsPanel } from '../ui/Stats';
import { AuditTable } from '../ui/AuditTable';
import { LEDGER_LABEL } from '../entity/FinanceReports';
import type { Booking, Complaint, LedgerType } from '../domain/types';

const NAV = [
  ['visao', 'Visão geral', LayoutDashboard], ['entidades', 'Entidades e zonas', Building2], ['pagamentos', 'Pagamentos', CreditCard],
  ['comissoes', 'Comissões e reembolsos', Percent], ['reclamacoes', 'Reclamações e sugestões', MessageSquare], ['estatisticas', 'Estatísticas', BarChart3], ['auditoria', 'Auditoria', ScrollText],
] as const;

function Shell({ children }: { children: ReactNode }) {
  const me = useMe()!;
  const s = useS();
  return (
    <div className="flex min-h-[calc(100vh-24px)]">
      <aside className="w-64 bg-mato-900 flex-none hidden md:flex flex-col">
        <div className="px-5 h-20 flex items-center border-b border-white/[0.06] mb-3"><Wordmark inverse sub="Backoffice" /></div>
        <SideNav base="/a" items={NAV} label="Backoffice" />
        <div className="mx-3 mb-3 px-3 py-3 rounded-lg bg-white/[0.04] text-xs text-mato-200"><div className="text-stone-100 text-sm">{me.name}</div>Sessão de demonstração</div>
      </aside>
      <div className="flex-1 min-w-0">
        <header className="bg-white border-b border-stone-900/[0.08] px-8 h-16 flex justify-between items-center">
          <div className="text-[15px] font-medium text-stone-900">Administração da plataforma</div>
          <div className="text-xs text-stone-500">agora <span className="font-code">{fmtDateTime(s.now)}</span></div>
        </header>
        <nav className="md:hidden flex flex-wrap gap-1 p-2">{NAV.map(([to, label]) => <NavLink key={to} to={`/a/${to}`} className={({ isActive }) => cx('text-xs px-2 py-1 rounded-md', isActive ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-700')}>{label}</NavLink>)}</nav>
        <main className="px-8 py-8 max-w-[1440px]">{children}</main>
      </div>
    </div>
  );
}

const H1 = ({ children }: { children: ReactNode }) => <h1 className="font-display text-[34px] leading-tight text-stone-900 mb-6">{children}</h1>;

export function AdminRoutes() {
  return (
    <Shell>
      <Routes>
        <Route path="visao" element={<Overview />} />
        <Route path="entidades" element={<EntitiesZones />} />
        <Route path="pagamentos" element={<Payments />} />
        <Route path="comissoes" element={<Commissions />} />
        <Route path="reclamacoes" element={<Complaints />} />
        <Route path="estatisticas" element={<Statistics />} />
        <Route path="auditoria" element={<Audit />} />
        <Route path="*" element={<Navigate to="/a/visao" replace />} />
      </Routes>
    </Shell>
  );
}

function Overview() {
  const s = useS();
  const t = E.ledgerTotals(s.ledger);
  const byStatus = new Map<Booking['status'], number>();
  for (const b of s.bookings) byStatus.set(b.status, (byStatus.get(b.status) ?? 0) + 1);
  return (
    <div className="space-y-4">
      <H1>Visão geral</H1>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Entidades ativas" value={s.entities.filter((e) => e.verificationStatus === 'verificada' && !e.suspended).length} sub={`${s.entities.filter((e) => e.verificationStatus === 'pendente').length} por verificar`} />
        <Stat label="Jornadas publicadas" value={s.jornadas.filter((j) => j.status === 'publicada' && E.jornadaEnd(j) > s.now).length} sub="por realizar" />
        <Stat label="Valor transacionado" value={eur(t.hunterPaid - t.refunds)} sub={`pago ${eur(t.hunterPaid)} · reembolsado ${eur(t.refunds)}`} />
        <Stat label="Receita bruta da plataforma" value={eur(t.platformRevenue)} sub="comissões + penalizações + retenções" />
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <Card title="Reservas por estado">
          <Table head={['Estado', 'N.º']} rows={[...byStatus.entries()].map(([k, v]) => [BOOKING_STATUS_LABEL[k], v])} />
        </Card>
        <Card title="Receita da plataforma">
          <Table head={['Componente', 'Valor']} rows={[
            ['Taxas dos caçadores (5%)', eur(t.hunterFees)], ['Comissões das entidades (5%)', eur(t.entityCommissions)],
            ['Penalizações de entidades', eur(t.penalties)], ['Retenções em revendas', eur(t.retentions)],
            [<strong key="t">Total bruto</strong>, <strong key="v">{eur(t.platformRevenue)}</strong>],
          ]} />
          <p className="text-xs text-stone-500 mt-2">Valores brutos, antes de impostos e custos de pagamento.</p>
        </Card>
      </div>
    </div>
  );
}

function EntitiesZones() {
  const s = useS();
  const me = useMe()!;
  const act = useAct();
  const [reject, setReject] = useState<{ kind: 'entidade' | 'zona' | 'suspender'; id: string } | null>(null);
  const [reason, setReason] = useState('');
  const [zonePreview, setZonePreview] = useState<string | null>(null);
  const zp = s.zones.find((z) => z.id === zonePreview);
  return (
    <div className="space-y-4">
      <H1>Entidades e zonas</H1>
      <Card title="Fila de verificação de entidades">
        <Table head={['Entidade', 'Tipo', 'NIF', 'Contacto', 'Documentos', 'Estado', 'Ações']} rows={s.entities.map((e) => [
          e.name, e.type, e.nif, e.contact, e.documents.join(', '),
          <span key="s" className="flex gap-1 flex-wrap"><Chip tone={e.verificationStatus === 'verificada' ? 'green' : e.verificationStatus === 'rejeitada' ? 'red' : 'amber'}>{cap(e.verificationStatus)}</Chip>{e.suspended && <Chip tone="red">Suspensa</Chip>}</span>,
          <div key="a" className="flex gap-1 flex-wrap">
            {e.verificationStatus !== 'verificada' && <Button small onClick={() => act((d) => E.setEntityVerification(d, me.id, e.id, 'verificada'), `${e.name} verificada.`)}>Aprovar</Button>}
            {e.verificationStatus === 'pendente' && <Button small variant="secondary" onClick={() => { setReject({ kind: 'entidade', id: e.id }); setReason(''); }}>Rejeitar</Button>}
            {e.verificationStatus === 'verificada' && (e.suspended
              ? <Button small variant="secondary" onClick={() => act((d) => E.setEntitySuspended(d, me.id, e.id, false), 'Entidade reativada.')}>Reativar</Button>
              : <Button small variant="danger" onClick={() => { setReject({ kind: 'suspender', id: e.id }); setReason(''); }}>Suspender</Button>)}
          </div>,
        ])} />
      </Card>
      <Card title="Fila de validação de zonas">
        <Table head={['Zona', 'Código de processo', 'Entidade', 'Região', 'Estado', 'Ações']} rows={s.zones.map((z) => [
          z.name, z.processCode, E.getEntity(s, z.entityId).name, `${z.municipality}, ${z.region}`,
          <Chip key="s" tone={z.validationStatus === 'validada' ? 'green' : z.validationStatus === 'rejeitada' ? 'red' : 'amber'}>{cap(z.validationStatus)}</Chip>,
          <div key="a" className="flex gap-1 flex-wrap">
            <Button small variant="secondary" onClick={() => setZonePreview(z.id)}>Ver perímetro</Button>
            {z.validationStatus !== 'validada' && <Button small onClick={() => act((d) => E.setZoneValidation(d, me.id, z.id, 'validada'), `${z.name} validada.`)}>Validar</Button>}
            {z.validationStatus === 'pendente' && <Button small variant="secondary" onClick={() => { setReject({ kind: 'zona', id: z.id }); setReason(''); }}>Rejeitar</Button>}
          </div>,
        ])} />
      </Card>
      <Modal open={!!zp} title={zp ? `${zp.name} (processo ${zp.processCode})` : ''} onClose={() => setZonePreview(null)} footer={<Button onClick={() => setZonePreview(null)}>Fechar</Button>}>
        {zp && <>
          <IcnfCheck code={zp.processCode} name={zp.name} />
          <MapView height={260} icnf="on" shapes={{ polygons: [{ points: zp.perimeter }], markers: [{ at: [zp.meetingPoint.lat, zp.meetingPoint.lng], label: 'Ponto de encontro' }] }} />
          <p className="text-xs">{zp.perimeter.length} vértices · ponto de encontro: {zp.meetingPoint.description}</p>
          <Table head={['Espécie', 'Período', 'Dias de caça']} rows={zp.species.map((sp) => { const c = zp.calendar?.find((x) => x.species === sp) ?? defaultCalendar(sp); return [speciesLabel(sp), fmtPeriod(c), fmtDays(c)]; })} />
        </>}
      </Modal>
      <Modal open={!!reject} title={reject?.kind === 'suspender' ? 'Suspender entidade' : 'Rejeitar'} onClose={() => setReject(null)} footer={<>
        <Button variant="secondary" onClick={() => setReject(null)}>Cancelar</Button>
        <Button variant="danger" onClick={() => {
          const r = reject!;
          const ok = act((d) => {
            if (r.kind === 'entidade') E.setEntityVerification(d, me.id, r.id, 'rejeitada', reason);
            else if (r.kind === 'zona') E.setZoneValidation(d, me.id, r.id, 'rejeitada', reason);
            else { if (!reason.trim()) throw new Error('Indique o motivo.'); E.setEntitySuspended(d, me.id, r.id, true, reason); }
          }, 'Registado.');
          if (ok) setReject(null);
        }}>Confirmar</Button>
      </>}>
        <Field label="Motivo (obrigatório)"><Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
      </Modal>
    </div>
  );
}

function Payments() {
  const s = useS();
  const me = useMe()!;
  const act = useAct();
  const [ref, setRef] = useState('');
  const transfers = s.payments.filter((p) => p.method === 'transferência' && p.status === 'pendente');
  const expired = s.bookings.filter((b) => b.status === 'expirada' && !b.cancelledBy).sort((a, b) => b.holdExpiresAt - a.holdExpiresAt);
  return (
    <div className="space-y-4">
      <H1>Pagamentos</H1>
      <Card title="Transferências pendentes">
        <form className="flex gap-2 mb-3 max-w-md" onSubmit={(e) => { e.preventDefault(); if (act((d) => E.confirmTransferByReference(d, me.id, ref), `Recebimento confirmado (${ref.toUpperCase()}).`)) setRef(''); }}>
          <Input placeholder="Referência, ex.: JR-7K3Q9-T" value={ref} onChange={(e) => setRef(e.target.value)} aria-label="Referência" />
          <Button type="submit" disabled={!ref.trim()}>Confirmar</Button>
        </form>
        <Table head={['Referência', 'Caçador', 'Jornada', 'Montante', 'Prazo', '']} rows={transfers.map((p) => {
          const b = E.getBooking(s, p.bookingId);
          const j = E.getJornada(s, b.jornadaId);
          return [<span key="r" className="font-code">{p.reference}</span>, E.userName(s, b.hunterId), `${fmtDate(j.date)} · ${E.getZone(s, j.zoneId).name}`, eur(p.amount),
            fmtDateTime(b.holdExpiresAt), <Button key="c" small onClick={() => act((d) => E.confirmPayment(d, me.id, p.id), `Recebimento confirmado (${p.reference}).`)}>Confirmar recebimento</Button>];
        })} empty="Sem transferências pendentes." />
      </Card>
      <Card title="Retenções expiradas">
        <Table head={['Reserva', 'Caçador', 'Método', 'Expirou em', 'Estado']} rows={expired.map((b) => [
          b.code, E.userName(s, b.hunterId), b.paymentMethod ?? '—', fmtDateTime(b.holdExpiresAt), <BookingChip key="s" b={b} />,
        ])} />
      </Card>
    </div>
  );
}

function Commissions() {
  const s = useS();
  const me = useMe()!;
  const act = useAct();
  const [entity, setEntity] = useState('');
  const [type, setType] = useState('');
  const entityOfBooking = (bid: string) => E.zoneOfJornada(s, E.getJornada(s, E.getBooking(s, bid).jornadaId)).entityId;
  const rows = s.ledger.filter((l) => (!entity || entityOfBooking(l.bookingId) === entity) && (!type || l.type === type));
  const t = E.ledgerTotals(rows);
  const refunds = s.ledger.filter((l) => l.type === 'reembolso' && (!entity || entityOfBooking(l.bookingId) === entity));
  return (
    <div className="space-y-4">
      <H1>Comissões e reembolsos</H1>
      <div className="flex gap-3">
        <Field label="Entidade"><Select value={entity} onChange={(e) => setEntity(e.target.value)}><option value="">Todas</option>{s.entities.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</Select></Field>
        <Field label="Tipo de movimento"><Select value={type} onChange={(e) => setType(e.target.value)}><option value="">Todos</option>{Object.entries(LEDGER_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Comissões (caçador + entidade)" value={eur(t.hunterFees + t.entityCommissions)} />
        <Stat label="Penalizações" value={eur(t.penalties)} />
        <Stat label="Retenções" value={eur(t.retentions)} />
        <Stat label="Reembolsos por processar" value={eur(E.ledgerTotals(refunds).refundsPending)} />
      </div>
      <Card title="Reembolsos a processar">
        <Table head={['Reserva', 'Caçador', 'Montante', 'Motivo', 'Estado', '']} rows={refunds.map((l) => {
          const b = E.getBooking(s, l.bookingId);
          return [b.code, E.userName(s, b.hunterId), eur(l.amount), l.note ?? '', l.processedAt ? <Chip key="s" tone="green">Reembolsado {fmtDate(l.processedAt)}</Chip> : <Chip key="s" tone="amber">Por processar</Chip>,
            !l.processedAt && <Button key="b" small onClick={() => act((d) => E.markRefundProcessed(d, me.id, l.id), 'Marcado como reembolsado.')}>Marcar como reembolsado</Button>];
        })} empty="Sem reembolsos." />
      </Card>
      <Card title="Movimentos (todas as entidades)">
        <Table head={['Data', 'Reserva', 'Entidade', 'Movimento', 'Parte', 'Valor']} rows={rows.slice().reverse().slice(0, 300).map((l) => [
          fmtDateTime(l.at), E.getBooking(s, l.bookingId).code, E.getEntity(s, entityOfBooking(l.bookingId)).name, LEDGER_LABEL[l.type as LedgerType], l.party,
          <span key="v" className={l.amount < 0 ? 'text-red-700' : ''}>{eur(l.amount)}</span>,
        ])} />
      </Card>
    </div>
  );
}

function Complaints() {
  const s = useS();
  const me = useMe()!;
  const act = useAct();
  const list = s.complaints.slice().sort((a, b) => b.createdAt - a.createdAt);
  const [sel, setSel] = useState<string | null>(list[0]?.id ?? null);
  const c = s.complaints.find((x) => x.id === sel);
  const [note, setNote] = useState('');
  const b = c?.bookingId ? E.getBooking(s, c.bookingId) : undefined;
  const set = (st: Complaint['status']) => act((d) => E.updateComplaint(d, me.id, c!.id, st, st === 'resolvida' ? note : note || undefined), 'Estado atualizado.');
  return (
    <div className="space-y-4">
      <H1>Reclamações e sugestões</H1>
      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Lista">
          <Table head={['Data', 'Tipo', 'De', 'Assunto', 'Estado', '']} rows={list.map((x) => [
            fmtDate(x.createdAt), x.kind === 'sugestão' ? 'Sugestão' : x.bookingId ? 'Reclamação' : 'Reclamação (app)', E.userName(s, x.fromUserId), x.subject,
            <Chip key="s" tone={x.status === 'resolvida' ? 'green' : x.status === 'em análise' ? 'blue' : 'amber'}>{x.status}</Chip>,
            <Button key="b" small variant="secondary" onClick={() => { setSel(x.id); setNote(x.resolutionNote ?? ''); }}>Abrir</Button>,
          ])} empty="Sem reclamações nem sugestões." />
        </Card>
        {c && (
          <Card title={c.subject}>
            <p className="text-sm whitespace-pre-wrap">{c.text}</p>
            <p className="text-xs text-stone-500 mt-1">De {E.userName(s, c.fromUserId)} · {fmtDateTime(c.createdAt)} · estado: {c.status}</p>
            {b && (
              <div className="mt-3 text-sm bg-stone-50 rounded p-2">
                Reserva <span className="font-code">{b.code}</span> · {E.getZone(s, E.getJornada(s, b.jornadaId).zoneId).name} · {fmtDate(E.getJornada(s, b.jornadaId).date)} <BookingChip b={b} />
                {(() => { const d = s.declarations.find((x) => x.bookingId === b.id); return d?.correction ? <div className="text-xs mt-1">Correção: {JSON.stringify(d.correction.before)} → {JSON.stringify(d.correction.after)} — {d.correction.reason}</div> : null; })()}
              </div>
            )}
            <Field label="Resposta (a pessoa vê-a na app)"><Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            <div className="flex gap-2 mt-2">
              <Button small variant="secondary" onClick={() => set('em análise')}>Em análise</Button>
              <Button small onClick={() => set('resolvida')}>Resolver</Button>
              <Button small variant="ghost" onClick={() => set('aberta')}>Reabrir</Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

function Statistics() {
  const s = useS();
  return (
    <div>
      <H1>Estatísticas</H1>
      <div role="note" className="mb-4 rounded-lg bg-sky-50 border border-sky-200 p-3 text-sm text-sky-900">Os dados descrevem as entidades aderentes, não todo o país.</div>
      <StatsPanel jornadas={s.jornadas} scope="todas as entidades aderentes" />
    </div>
  );
}

function Audit() {
  const s = useS();
  return (
    <div>
      <H1>Auditoria</H1>
      <AuditTable entries={s.audit} />
    </div>
  );
}
