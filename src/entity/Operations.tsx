import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ScanLine } from 'lucide-react';
import { useAct } from '../store/store';
import * as E from '../domain/engine';
import { declarationState } from '../domain/harvest';
import { fmtDate, fmtDateTime, ymd } from '../domain/time';
import { BookingChip, Button, Card, Chip, DeclChip, Field, Input, JornadaChip, Modal, Select, Table, Textarea } from '../ui/ui';
import { speciesLabel } from '../ui/helpers';
import { H1, useScope } from './EntityApp';
import type { HarvestDeclaration, Jornada } from '../domain/types';

function JornadaPicker({ jornadas, value, onChange }: { jornadas: Jornada[]; value: string; onChange: (id: string) => void }) {
  const { s } = useScope();
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)} className="!w-auto min-w-[360px]" aria-label="Jornada">
      {jornadas.map((j) => <option key={j.id} value={j.id}>{fmtDate(j.date)} · {E.getZone(s, j.zoneId).name} · {j.species.map(speciesLabel).join(', ')}{j.admissionMode === 'sorteio' ? ' · sorteio' : ''}{j.status === 'cancelada' ? ' · cancelada' : ''}</option>)}
    </Select>
  );
}

function useJornadaParam(list: Jornada[], fallback?: Jornada) {
  const [params, setParams] = useSearchParams();
  const id = params.get('j');
  const j = list.find((x) => x.id === id) ?? fallback ?? list[0];
  return [j, (nid: string) => setParams({ j: nid })] as const;
}

const PRIORITY = { residente: 'Residente', sócio: 'Sócio', geral: 'Geral' };

export function Registrants() {
  const { s, me, jornadas } = useScope();
  const act = useAct();
  const list = jornadas.filter((j) => j.status !== 'rascunho');
  const firstUpcoming = list.find((j) => E.jornadaEnd(j) > s.now);
  const [j, setJ] = useJornadaParam(list, firstUpcoming);
  const [docsFor, setDocsFor] = useState<string | null>(null);
  const [seed, setSeed] = useState(() => String(Math.floor(s.now / 1000) % 1_000_000));
  if (!j) return <div><H1>Inscritos</H1><p>Sem jornadas.</p></div>;
  const bookings = s.bookings.filter((b) => b.jornadaId === j.id);
  const apps = s.applications.filter((a) => a.jornadaId === j.id);
  const today = ymd(s.now);
  const drawAudit = s.audit.find((a) => a.action === 'sorteio.realizado' && a.targetId === j.id);
  const canDraw = j.admissionMode === 'sorteio' && !j.lotteryDrawnAt && (!j.applicationDeadline || s.now >= j.applicationDeadline) && j.status === 'publicada';
  const docs = docsFor ? s.documents.filter((d) => d.ownerUserId === docsFor) : [];

  return (
    <div className="space-y-4">
      <H1>Inscritos</H1>
      <div className="flex flex-wrap gap-3 items-center">
        <JornadaPicker jornadas={list} value={j.id} onChange={setJ} />
        <JornadaChip st={E.jornadaStatus(s, j)} />
        <span className="text-sm text-stone-600">{E.occupied(s, j.id)}/{j.slots} vagas ocupadas</span>
      </div>

      {j.admissionMode === 'sorteio' && (
        <Card title="Sorteio" actions={
          <div className="flex items-center gap-2">
            {!j.lotteryDrawnAt && <Field label=""><Input aria-label="Semente" value={seed} onChange={(e) => setSeed(e.target.value.replace(/\D/g, ''))} className="!w-28 !py-1" /></Field>}
            <Button disabled={!canDraw || !seed} title={!canDraw ? 'Disponível depois do fim das candidaturas' : ''}
              onClick={() => act((d) => E.runDraw(d, me.id, j.id, Number(seed)), 'Sorteio realizado. Os selecionados têm 48 h para pagar.')}>Realizar sorteio</Button>
          </div>
        }>
          <p className="text-sm text-stone-600 mb-2">
            Candidaturas até {j.applicationDeadline ? fmtDateTime(j.applicationDeadline) : '—'} · sorteio previsto {j.lotteryAt ? fmtDateTime(j.lotteryAt) : '—'} · {apps.length} candidatos para {j.slots} vagas.
            {j.lotteryDrawnAt && <> Realizado em {fmtDateTime(j.lotteryDrawnAt)} com a semente <strong className="font-code">{j.lotterySeed}</strong> (registada no histórico{drawAudit ? `, ${drawAudit.id}` : ''}).</>}
          </p>
          <p className="text-xs text-stone-500 mb-2">Ordem: residentes e sócios primeiro (aleatório entre si), depois os restantes. Os não selecionados ficam numa lista de suplentes numerada.</p>
          <Table head={['Posição', 'Caçador', 'Grupo', 'Estado', 'Reserva']} rows={[...apps].sort((a, b) =>
            (a.drawPosition ?? 100 + (a.reservePosition ?? 100)) - (b.drawPosition ?? 100 + (b.reservePosition ?? 100))).map((a) => {
            const ob = a.offeredBookingId ? E.getBooking(s, a.offeredBookingId) : undefined;
            return [
              a.drawPosition ? `${a.drawPosition}.º` : a.reservePosition ? `Suplente ${a.reservePosition}` : '—',
              E.userName(s, a.hunterId),
              <Chip key="g" tone={a.priorityGroup === 'geral' ? 'gray' : 'green'}>{PRIORITY[a.priorityGroup]}</Chip>,
              a.status,
              ob ? <span key="b"><span className="font-code text-xs">{ob.code}</span> <BookingChip b={ob} />{ob.status === 'pendente_pagamento' && <span className="text-xs text-stone-500"> até {fmtDateTime(ob.holdExpiresAt)}</span>}</span> : '—',
            ];
          })} />
        </Card>
      )}

      <Card title="Reservas">
        <Table head={['Código', 'Caçador', 'Grupo', 'Reserva', 'Pagamento', 'Documentos']} rows={bookings.map((b) => {
          const p = s.payments.filter((x) => x.bookingId === b.id).at(-1);
          const prof = E.profileOf(s, b.hunterId);
          const docsOk = !!prof && prof.licenceValidUntil >= j.date && prof.insuranceValidUntil >= j.date;
          return [
            <span key="c" className="font-code text-xs">{b.code}</span>,
            E.userName(s, b.hunterId),
            PRIORITY[E.priorityGroupFor(s, b.hunterId, j)],
            <BookingChip key="s" b={b} />,
            p ? `${p.method === 'mbway' ? 'MB WAY' : 'Transferência'} · ${p.status}` : 'sem pagamento',
            <Button key="d" small variant="secondary" onClick={() => setDocsFor(b.hunterId)}>{docsOk ? 'Ver' : 'Ver · em falta'}</Button>,
          ];
        })} empty="Sem reservas para esta jornada." />
      </Card>

      <Modal open={!!docsFor} title={`Documentos — ${docsFor ? E.userName(s, docsFor) : ''}`} onClose={() => setDocsFor(null)} footer={<Button onClick={() => setDocsFor(null)}>Fechar</Button>}>
        <p className="text-xs text-stone-500">Acesso restrito: visível porque o caçador tem uma reserva nesta jornada.</p>
        <ul className="divide-y divide-stone-100">
          {docs.map((d) => (
            <li key={d.id} className="py-1 flex justify-between text-sm">
              <span>{d.type.replace('_', ' ')} · {d.fileName}</span>
              <Chip tone={d.validUntil < j.date ? 'red' : 'green'}>{d.validUntil < today ? 'expirado' : 'válido até'} {fmtDate(d.validUntil)}</Chip>
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  );
}

export function FieldOps() {
  const { s, me, entity, jornadas } = useScope();
  const act = useAct();
  const list = jornadas.filter((j) => j.status === 'publicada' && E.jornadaStart(j) - 7 * 86400_000 < s.now);
  const today = ymd(s.now);
  const [j, setJ] = useJornadaParam(list, list.find((x) => x.date === today) ?? [...list].reverse().find((x) => E.jornadaEnd(x) < s.now));
  const [code, setCode] = useState('');
  const [qrOpen, setQrOpen] = useState(false);
  const [corr, setCorr] = useState<HarvestDeclaration | null>(null);
  const [corrQty, setCorrQty] = useState<Record<string, number>>({});
  const [corrReason, setCorrReason] = useState('');
  if (!j) return <div><H1>Terreno</H1><p>Sem jornadas.</p></div>;
  const bookings = s.bookings.filter((b) => b.jornadaId === j.id && E.CONFIRMED_LIKE.includes(b.status));
  const isToday = j.date === today;
  const counts = { presente: 0, ausente: 0, porRegistar: 0 };
  for (const b of bookings) {
    if (b.status === 'ausente') counts.ausente++;
    else if (b.status === 'confirmada') counts.porRegistar++;
    else counts.presente++;
  }

  const doCheckIn = (c: string, method: 'código' | 'qr') => {
    if (act((d) => { E.checkIn(d, me.id, entity.id, c, method); }, `Presença registada: ${c.toUpperCase()}`)) setCode('');
  };

  return (
    <div className="space-y-4">
      <H1>Terreno — presenças e abates</H1>
      <div className="flex flex-wrap gap-3 items-center">
        <JornadaPicker jornadas={list} value={j.id} onChange={setJ} />
        <JornadaChip st={E.jornadaStatus(s, j)} />
        {isToday ? <Chip tone="green">Hoje</Chip> : <Chip tone="gray">Não é hoje ({fmtDate(today)})</Chip>}
        {!s.online && <Chip tone="red">Sem rede</Chip>}
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card title="Registar presença">
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); doCheckIn(code, 'código'); }}>
            <Input placeholder="Código, ex.: JR-7K3Q9" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Código da reserva" />
            <Button type="submit" disabled={!code.trim()}>Registar</Button>
          </form>
          <Button variant="secondary" className="w-full mt-2" onClick={() => setQrOpen(true)}><ScanLine aria-hidden size={16} strokeWidth={1.5} />Ler QR</Button>
          {!isToday && <p className="text-xs text-amber-800 mt-2">Só é possível registar presenças no dia da jornada ({fmtDate(j.date)}).</p>}
          <div className="grid grid-cols-3 gap-2 mt-3 text-center text-xs">
            <div className="bg-stone-50 border border-stone-900/[0.06] rounded-lg p-3"><div className="font-display text-[28px] leading-none tabular-nums mb-1">{counts.presente}</div>presentes</div>
            <div className="bg-stone-50 border border-stone-900/[0.06] rounded-lg p-3"><div className="font-display text-[28px] leading-none tabular-nums mb-1">{counts.porRegistar}</div>por registar</div>
            <div className="bg-stone-50 border border-stone-900/[0.06] rounded-lg p-3"><div className="font-display text-[28px] leading-none tabular-nums mb-1">{counts.ausente}</div>ausentes</div>
          </div>
        </Card>
        <Card title="Presenças" className="lg:col-span-2">
          <Table head={['Caçador', 'Código', 'Presença', 'Hora']} rows={bookings.map((b) => {
            const a = s.attendance.find((x) => x.bookingId === b.id);
            return [E.userName(s, b.hunterId), <span key="c" className="font-code text-xs">{b.code}</span>,
              b.status === 'ausente' ? <Chip key="p" tone="red">Ausente</Chip> : a?.status === 'presente' ? <Chip key="p" tone="green">Presente ({a.method})</Chip> : <Chip key="p" tone="gray">Ainda não</Chip>,
              a?.status === 'presente' ? fmtDateTime(a.checkedInAt) : '—'];
          })} />
        </Card>
      </div>

      <Card title="Declarações de abates">
        <Table head={['Caçador', 'Espécies e quantidades', 'Estado', 'Localização', 'Sincronização', 'Ações']} rows={bookings.filter((b) => b.status !== 'ausente').map((b) => {
          const d = s.declarations.find((x) => x.bookingId === b.id);
          const attended = s.attendance.some((a) => a.bookingId === b.id && a.status === 'presente');
          const st = declarationState(attended, d, E.jornadaEnd(j), s.now);
          return [
            E.userName(s, b.hunterId),
            !d ? (st === 'sem_resposta' ? <strong key="q" className="text-red-700">Sem resposta</strong> : '—') : d.zeroHarvest ? <strong key="q" className="text-sky-800">Zero abates</strong> : (
              <span key="q">{d.entries.map((e) => `${e.quantity} × ${speciesLabel(e.species)}`).join(', ')}
                {d.correction && <span className="block text-xs text-terra-700">Validado: {d.correction.after.map((e) => `${e.quantity} × ${speciesLabel(e.species)}`).join(', ') || '0'} — “{d.correction.reason}”</span>}</span>),
            <DeclChip key="s" st={st} />,
            d ? `${d.location.lat.toFixed(4)}, ${d.location.lng.toFixed(4)} (${d.location.source === 'gps' ? 'GPS' : 'mapa'})` : '—',
            d ? (d.syncStatus === 'local' ? 'No telemóvel (por enviar)' : fmtDateTime(d.syncedAt ?? d.declaredAt)) : '—',
            d && d.syncStatus === 'sincronizado' && d.validationStatus === 'declarado' ? (
              <div key="a" className="flex gap-1">
                <Button small onClick={() => act((x) => E.validateDecl(x, me.id, d.id), 'Declaração validada.')}>Validar</Button>
                <Button small variant="secondary" onClick={() => { setCorr(d); setCorrReason(''); setCorrQty(Object.fromEntries(j.species.map((sp) => [sp, d.entries.find((e) => e.species === sp)?.quantity ?? 0]))); }}>Corrigir</Button>
              </div>
            ) : '—',
          ];
        })} empty="Sem caçadores presentes." />
        <p className="text-xs text-stone-500 mt-2">“Zero abates” é uma declaração explícita do caçador. “Sem resposta” significa que o caçador esteve presente e não declarou nada nas 48 h seguintes.</p>
      </Card>

      <Modal open={qrOpen} title="Ler QR (simulação)" onClose={() => setQrOpen(false)} footer={<Button variant="secondary" onClick={() => setQrOpen(false)}>Fechar</Button>}>
        <p className="text-xs text-stone-500">Simulação da câmara: escolha o QR apresentado pelo caçador.</p>
        <ul className="space-y-1">
          {bookings.filter((b) => b.status === 'confirmada').map((b) => (
            <li key={b.id}><Button variant="secondary" className="w-full !justify-between flex" onClick={() => { doCheckIn(b.code, 'qr'); setQrOpen(false); }}>
              <span className="font-code">{b.code}</span> <span>{E.userName(s, b.hunterId)}</span></Button></li>
          ))}
          {!bookings.some((b) => b.status === 'confirmada') && <li className="text-sm text-stone-500">Nenhum QR por ler.</li>}
        </ul>
      </Modal>

      <Modal open={!!corr} title="Corrigir declaração" onClose={() => setCorr(null)} footer={<>
        <Button variant="secondary" onClick={() => setCorr(null)}>Cancelar</Button>
        <Button disabled={!corrReason.trim()} onClick={() => {
          if (act((x) => E.correctDecl(x, me.id, corr!.id, Object.entries(corrQty).map(([species, quantity]) => ({ species, quantity })), corrReason), 'Declaração corrigida.')) setCorr(null);
        }}>Guardar correção</Button>
      </>}>
        {corr && <>
          <p>Declarado pelo caçador: {corr.zeroHarvest ? 'zero abates' : corr.entries.map((e) => `${e.quantity} × ${e.species}`).join(', ')}</p>
          {j.species.map((sp) => (
            <Field key={sp} label={speciesLabel(sp)}><Input type="number" min={0} value={corrQty[sp] ?? 0} onChange={(e) => setCorrQty({ ...corrQty, [sp]: Math.max(0, Number(e.target.value)) })} /></Field>
          ))}
          <Field label="Motivo (obrigatório)"><Textarea rows={2} value={corrReason} onChange={(e) => setCorrReason(e.target.value)} placeholder="Ex.: Contagem no ponto de encontro" /></Field>
          <p className="text-xs text-stone-500">O valor declarado e o valor validado ficam ambos guardados no histórico.</p>
        </>}
      </Modal>
    </div>
  );
}
