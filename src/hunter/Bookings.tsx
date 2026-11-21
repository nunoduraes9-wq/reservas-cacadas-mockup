import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useAct, useMe, useS } from '../store/store';
import * as E from '../domain/engine';
import { eur } from '../domain/money';
import { settle } from '../domain/pricing';
import { declarationState } from '../domain/harvest';
import { fmtDate, fmtDateTime } from '../domain/time';
import { BookingChip, Button, Card, Chip, DeclChip, Empty, Field, Input, Modal, OfflineHint, Tabs, Textarea, cap, cx } from '../ui/ui';
import { speciesLabel } from '../ui/helpers';
import { SpeciesGlyphs } from '../ui/SpeciesArt';
import { DateTile } from '../ui/Topo';
import { PageHead } from './HunterApp';
import type { Booking } from '../domain/types';

type Tab = 'proximas' | 'pendentes' | 'candidaturas' | 'historico';

export function MyBookings() {
  const s = useS();
  const me = useMe()!;
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'proximas';
  const mine = s.bookings.filter((b) => b.hunterId === me.id || b.bookedBy === me.id).sort((a, b) => E.jornadaStart(E.getJornada(s, a.jornadaId)) - E.jornadaStart(E.getJornada(s, b.jornadaId)));
  const upcoming = mine.filter((b) => ['confirmada', 'presente', 'declarada'].includes(b.status) && E.jornadaEnd(E.getJornada(s, b.jornadaId)) + 48 * 3600_000 > s.now);
  const pending = mine.filter((b) => b.status === 'pendente_pagamento');
  const history = mine.filter((b) => !upcoming.includes(b) && !pending.includes(b)).reverse();
  const apps = s.applications.filter((a) => a.hunterId === me.id);

  return (
    <div>
      <PageHead title="As minhas reservas" />
      <div className="px-4">
        <Tabs<Tab> value={tab} onChange={(t) => setParams({ tab: t })} tabs={[
          { id: 'proximas', label: <>Próximas <Count n={upcoming.length} /></> },
          { id: 'pendentes', label: <>Pendentes <Count n={pending.length} /></> },
          { id: 'candidaturas', label: <>Candidaturas <Count n={apps.length} /></> },
          { id: 'historico', label: 'Histórico' },
        ]} />
      </div>
      <div className="p-4 space-y-3">
        {tab === 'proximas' && (upcoming.length ? upcoming.map((b) => <BookingRow key={b.id} b={b} />) : <Empty>Sem reservas próximas</Empty>)}
        {tab === 'pendentes' && (pending.length ? pending.map((b) => <BookingRow key={b.id} b={b} />) : <Empty>Sem pagamentos pendentes</Empty>)}
        {tab === 'historico' && (history.length ? history.map((b) => <BookingRow key={b.id} b={b} />) : <Empty>Sem histórico</Empty>)}
        {tab === 'candidaturas' && (apps.length ? apps.map((a) => {
          const j = E.getJornada(s, a.jornadaId);
          const z = E.getZone(s, j.zoneId);
          const offered = a.offeredBookingId ? E.getBooking(s, a.offeredBookingId) : undefined;
          return (
            <div key={a.id} className="flex gap-4 bg-white rounded-2xl border border-stone-900/[0.08] p-3 pr-4">
              <DateTile seed={z.id} date={j.date} small />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/c/jornada/${j.id}`} className="font-medium text-stone-900 leading-snug">{z.name}</Link>
                  <Chip tone={a.status === 'selecionada' ? 'green' : a.status === 'não selecionada' ? 'amber' : a.status === 'expirada' ? 'gray' : 'blue'}>{cap(a.status)}</Chip>
                </div>
                <div className="text-xs text-stone-500 mt-1">
                  Grupo {a.priorityGroup} · sorteio {j.lotteryAt ? fmtDateTime(j.lotteryAt) : '—'}
                  {a.drawPosition && ` · posição ${a.drawPosition}`}{a.reservePosition && ` · suplente n.º ${a.reservePosition}`}
                </div>
                {offered?.status === 'pendente_pagamento' && (
                  <Link to={`/c/reserva/${offered.id}/pagamento`}><Button small className="mt-3">Pagar até {fmtDateTime(offered.holdExpiresAt)}</Button></Link>
                )}
                {offered && offered.status !== 'pendente_pagamento' && <Link className="text-xs text-mato-700 hover:text-mato-800 block mt-2" to={`/c/reserva/${offered.id}`}>Ver reserva <span className="font-code">{offered.code}</span></Link>}
              </div>
            </div>
          );
        }) : <Empty>Sem candidaturas a sorteios</Empty>)}
      </div>
    </div>
  );
}

const Count = ({ n }: { n: number }) => <span className="ml-0.5 text-stone-400 tabular-nums font-normal">{n}</span>;

function BookingRow({ b }: { b: Booking }) {
  const s = useS();
  const me = useMe()!;
  const j = E.getJornada(s, b.jornadaId);
  const z = E.getZone(s, j.zoneId);
  return (
    <Link to={b.status === 'pendente_pagamento' ? `/c/reserva/${b.id}/pagamento` : `/c/reserva/${b.id}`} className="flex gap-4 bg-white rounded-2xl border border-stone-900/[0.08] p-3 pr-4 shadow-[0_1px_2px_rgba(31,27,22,0.04)] hover:border-stone-900/20 transition-colors duration-150">
      <DateTile seed={z.id} date={j.date} small />
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="font-medium text-stone-900 leading-snug">{z.name}</div>
          <div className="font-display text-[20px] leading-tight text-stone-900 whitespace-nowrap">{eur(b.totalPaid)}</div>
        </div>
        <div className="flex items-center gap-1.5 text-sm text-stone-600 mt-0.5"><SpeciesGlyphs species={j.species} /><span>{j.species.map(speciesLabel).join(', ')} · <span className="font-code text-xs">{j.startTime}</span></span></div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <BookingChip b={b} />
          <span className="font-code text-xs text-stone-500">{b.code}</span>
        </div>
        {b.hunterId !== me.id && <div className="text-xs text-stone-500 mt-1.5">Para {E.userName(s, b.hunterId)}</div>}
        {b.bookedBy && b.hunterId === me.id && <div className="text-xs text-stone-500 mt-1.5">Reservada por {E.userName(s, b.bookedBy)}</div>}
      </div>
    </Link>
  );
}

export function BookingDetail() {
  const { id } = useParams();
  const s = useS();
  const me = useMe()!;
  const act = useAct();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [complaintOpen, setComplaintOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const b = s.bookings.find((x) => x.id === id && (x.hunterId === me.id || x.bookedBy === me.id));
  if (!b) return <PageHead title="Reserva não encontrada" back="/c/reservas" />;
  const j = E.getJornada(s, b.jornadaId);
  const z = E.getZone(s, j.zoneId);
  const pays = s.payments.filter((p) => p.bookingId === b.id);
  const att = s.attendance.find((a) => a.bookingId === b.id && a.status === 'presente');
  const decl = s.declarations.find((d) => d.bookingId === b.id);
  const totals = E.ledgerTotals(E.bookingLedger(s, b.id));
  const confirmedLike = E.CONFIRMED_LIKE.includes(b.status);
  const canCancel = b.status === 'confirmada' && s.now < E.jornadaStart(j);
  const resold = settle(b.basePrice, 'caçador_com_revenda');
  const dState = declarationState(!!att, decl, E.jornadaEnd(j), s.now);
  const canDecl = E.canDeclare(s, b.id).ok;

  const steps: { label: string; at?: number; done: boolean; extra?: string }[] = [
    { label: 'Reserva criada', at: b.createdAt, done: true },
    { label: 'Pagamento confirmado', at: b.confirmedAt, done: !!b.confirmedAt },
    { label: 'Presença registada', at: att?.checkedInAt, done: !!att },
    { label: decl?.zeroHarvest ? 'Declarado: zero abates' : 'Resultado declarado', at: decl?.declaredAt, done: !!decl, extra: decl?.syncStatus === 'local' ? 'guardado no telemóvel' : undefined },
    { label: decl?.validationStatus === 'corrigido' ? 'Corrigido pela entidade' : 'Validado pela entidade', at: decl?.validatedAt, done: !!decl && decl.validationStatus !== 'declarado' },
  ];
  const ended = ['expirada', 'cancelada_pelo_caçador', 'cancelada_pela_entidade', 'ausente'].includes(b.status);
  if (ended) steps.splice(0, steps.length, ...steps.filter((x) => x.done));
  if (b.status === 'ausente') steps.push({ label: 'Ausente (sem registo de presença)', at: E.jornadaEnd(j), done: true });
  if (b.status === 'expirada' && !b.cancelledAt) steps.push({ label: 'Expirada: prazo de pagamento ultrapassado', at: b.holdExpiresAt, done: true });
  if (b.cancelledAt) steps.push({ label: b.status === 'cancelada_pela_entidade' ? 'Cancelada pela entidade' : b.status === 'expirada' ? 'Anulada' : 'Cancelada por si', at: b.cancelledAt, done: true });

  return (
    <div>
      <PageHead title={z.name} back="/c/reservas">
        <div className="text-sm text-stone-500 mt-1">Reserva <span className="font-code">{b.code}</span>{b.hunterId !== me.id ? ` · para ${E.userName(s, b.hunterId)}` : b.bookedBy ? ` · reservada por ${E.userName(s, b.bookedBy)}` : ''}</div>
      </PageHead>
      <div className="px-4 space-y-4 pb-6">
        <BookingChip b={b} />
        <Link to={`/c/jornada/${j.id}`} className="flex gap-4 items-center bg-white rounded-2xl border border-stone-900/[0.08] p-3 pr-4 hover:border-stone-900/20 transition-colors duration-150">
          <DateTile seed={z.id} date={j.date} small />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-medium text-stone-900"><SpeciesGlyphs species={j.species} /><span>{j.species.map(speciesLabel).join(', ')}</span></div>
            <div className="text-sm text-stone-600">{cap(j.modality)} · <span className="font-code text-xs">{j.startTime}–{j.endTime}</span></div>
            <div className="text-xs text-mato-700 mt-1">Ver jornada</div>
          </div>
        </Link>
        {confirmedLike && (
          <div className="flex items-center gap-4 bg-white rounded-2xl border border-stone-900/[0.08] p-4">
            <QRCodeSVG value={b.code} size={96} fgColor="#1f1b16" />
            <div>
              <div className="text-xs text-stone-500">Código da reserva</div>
              <div className="font-code text-xl tracking-[0.06em] text-stone-900">{b.code}</div>
              <div className="text-xs text-stone-500 mt-1">Mostre no ponto de encontro</div>
            </div>
          </div>
        )}
        <Card title="Estado">
          <ol className="relative">
            {steps.map((st, i) => (
              <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
                {i < steps.length - 1 && <span aria-hidden className={cx('absolute left-[5px] top-4 bottom-0 w-px', st.done && steps[i + 1].done ? 'bg-mato-600' : 'bg-stone-900/10')} />}
                <span aria-hidden className={cx('relative mt-1.5 h-[11px] w-[11px] rounded-full flex-none border-2', st.done ? 'bg-mato-700 border-mato-700' : 'bg-white border-stone-300')} />
                <div className="text-sm">
                  <div className={st.done ? 'text-stone-900' : 'text-stone-400'}>{st.label}</div>
                  {(st.at || st.extra) && <div className="text-xs text-stone-500 font-code">{st.at ? fmtDateTime(st.at) : ''}{st.extra ? ` · ${st.extra}` : ''}</div>}
                </div>
              </li>
            ))}
          </ol>
          {(att || decl) && <div className="mt-2 text-sm">Declaração: <DeclChip st={dState} /></div>}
          {decl?.correction && (
            <div className="mt-3 text-xs bg-stone-50 border border-stone-900/[0.08] rounded-lg p-3">
              Declarado: {decl.correction.before.map((e) => `${e.quantity} ${e.species}`).join(', ') || '0'} → validado: {decl.correction.after.map((e) => `${e.quantity} ${e.species}`).join(', ') || '0'}<br />Motivo: {decl.correction.reason}
            </div>
          )}
        </Card>
        <Card title="Pagamento">
          {pays.length === 0 && <p className="text-sm text-stone-500">Ainda sem pagamento.</p>}
          {pays.map((p) => (
            <div key={p.id} className="text-sm flex justify-between gap-2 border-b border-stone-900/[0.05] last:border-0 py-2">
              <span>{p.method === 'mbway' ? 'MB WAY' : 'Transferência'} · <span className="font-code text-xs">{p.reference}</span></span>
              <span>{eur(p.amount)} · {p.status}</span>
            </div>
          ))}
          {b.extras?.length ? <p className="text-xs text-stone-600 mt-2">Inclui jornada ({eur(b.jornadaPrice ?? b.basePrice)}) e {b.extras.map((x) => `${x.label.toLowerCase()} (${eur(x.price)})`).join(', ')}.</p> : null}
          {totals.refunds > 0 && <p className="text-sm mt-2 text-mato-800 font-medium">Reembolso: {eur(totals.refunds)}</p>}
          {b.resaleStatus === 'aguarda_revenda' && <p className="text-xs mt-2 text-amber-800">A sua vaga está em revenda. Se for revendida até ao início da jornada, recebe {eur(resold.hunterRefund)}; caso contrário, não há reembolso.</p>}
          {b.resaleStatus === 'não_revendida' && <p className="text-xs mt-2 text-stone-600">A vaga não foi revendida até ao início da jornada: sem reembolso.</p>}
        </Card>
        <div className="space-y-2">
          {b.status === 'pendente_pagamento' && <Link to={`/c/reserva/${b.id}/pagamento`}><Button className="w-full">Pagar agora</Button></Link>}
          {canDecl && <Link to={`/c/terreno/${b.id}`}><Button className="w-full">Registar resultado</Button></Link>}
          {!s.online && (canCancel || b.status === 'pendente_pagamento') && <OfflineHint what="Cancelar ou pagar" />}
          {canCancel && <Button variant="danger" className="w-full" disabled={!s.online} onClick={() => setCancelOpen(true)}>Cancelar reserva</Button>}
          <Button variant="secondary" className="w-full" disabled={!s.online} onClick={() => setComplaintOpen(true)}>Abrir reclamação</Button>
        </div>
      </div>

      <Modal open={cancelOpen} title="Cancelar reserva?" onClose={() => setCancelOpen(false)} footer={<>
        <Button variant="secondary" onClick={() => setCancelOpen(false)}>Manter reserva</Button>
        <Button variant="danger" onClick={() => { if (act((d) => E.cancelByHunter(d, me.id, b.id), 'Reserva cancelada. A vaga foi colocada em revenda.')) setCancelOpen(false); }}>Confirmar cancelamento</Button>
      </>}>
        <p>Pagou {eur(b.totalPaid)}. A sua vaga passa para revenda.</p>
        <p className="font-medium">Se a vaga for revendida: reembolso de {eur(resold.hunterRefund)}. Se não for revendida: sem reembolso.</p>
        <p className="text-xs text-stone-500">O resultado é decidido quando a vaga for revendida (reembolso imediato) ou no início da jornada ({fmtDateTime(E.jornadaStart(j))}). A plataforma retém {eur(resold.platformKeeps)} em caso de revenda.</p>
      </Modal>

      <Modal open={complaintOpen} title="Abrir reclamação" onClose={() => setComplaintOpen(false)} footer={<>
        <Button variant="secondary" onClick={() => setComplaintOpen(false)}>Cancelar</Button>
        <Button onClick={() => {
          if (act((d) => { E.addComplaint(d, me.id, { kind: 'reclamação', bookingId: b.id, fromUserId: me.id, subject, text }); }, 'Reclamação enviada à administração')) { setComplaintOpen(false); setSubject(''); setText(''); }
        }}>Enviar</Button>
      </>}>
        <Field label="Assunto"><Input value={subject} onChange={(e) => setSubject(e.target.value)} /></Field>
        <Field label="Descrição"><Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} /></Field>
        <p className="text-xs text-stone-500">Associada à reserva {b.code}.</p>
      </Modal>
    </div>
  );
}
