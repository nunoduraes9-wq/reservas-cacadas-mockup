import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { CalendarPlus, Clock, Loader2 } from 'lucide-react';
import { DateTile } from '../ui/Topo';
import { useAct, useMe, useS } from '../store/store';
import * as E from '../domain/engine';
import { priceBreakdown } from '../domain/pricing';
import { eur } from '../domain/money';
import { HOLD_CONFIG } from '../domain/holds';
import { fmtCountdown, fmtDate, fmtDateTime } from '../domain/time';
import { DEMO_IBAN } from '../domain/seed';
import { Button, Card, Field, Input, cx, BookingChip } from '../ui/ui';
import { downloadText, speciesLabel } from '../ui/helpers';
import { ZoneMap } from './Discovery';
import { PageHead } from './HunterApp';
import type { PaymentMethod } from '../domain/types';

function MethodPicker({ value, onChange, transferOk }: { value: PaymentMethod; onChange: (m: PaymentMethod) => void; transferOk: boolean }) {
  const opt = (m: PaymentMethod, title: string, sub: string, disabled = false) => (
    <button type="button" disabled={disabled} onClick={() => onChange(m)} aria-pressed={value === m}
      className={cx('text-left rounded-xl border p-4 w-full bg-white transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-mato-600', value === m ? 'border-mato-700 ring-1 ring-mato-700' : 'border-stone-900/10 hover:border-stone-900/20', disabled && 'opacity-50')}>
      <div className="font-medium text-sm">{title}</div>
      <div className="text-xs text-stone-500">{sub}</div>
    </button>
  );
  return (
    <div className="space-y-2">
      {opt('mbway', 'MB WAY', `Pedido enviado para o seu telemóvel. A vaga fica reservada ${HOLD_CONFIG.mbwayMinutes} min.`)}
      {opt('transferência', 'Transferência bancária', transferOk ? `IBAN + referência única. A vaga fica reservada até ${HOLD_CONFIG.transferHours} h.` : 'Indisponível: faltam menos de 24 h para a jornada.', !transferOk)}
    </div>
  );
}

/** H-05 for a new immediate booking. */
export function NewPaymentPage() {
  const { id } = useParams();
  const s = useS();
  const me = useMe()!;
  const act = useAct();
  const nav = useNavigate();
  const [method, setMethod] = useState<PaymentMethod>('mbway');
  const [phone, setPhone] = useState(me.phone.replace(/\s/g, ''));
  const j = s.jornadas.find((x) => x.id === id);
  if (!j) return <PageHead title="Jornada não encontrada" back="/c/pesquisa" />;
  const existing = E.activeBookingFor(s, me.id, j.id);
  if (existing) return <PageHead title="Já tem uma reserva nesta jornada" back={`/c/reserva/${existing.id}`} />;
  const z = E.getZone(s, j.zoneId);
  const pb = priceBreakdown(j.basePrice);
  const opts = E.paymentOptions(s, j);
  const resale = E.resaleSlots(s, j) > 0;
  return (
    <div>
      <PageHead title="Pagamento" back={`/c/jornada/${j.id}/admissao`} />
      <div className="px-4 space-y-3 pb-6">
        <Card>
          <div className="flex gap-4 items-center">
            <DateTile seed={z.id} date={j.date} small />
            <div className="min-w-0">
              <div className="font-medium text-stone-900">{z.name}</div>
              <div className="text-sm text-stone-600">{j.species.map(speciesLabel).join(', ')} · <span className="font-mono text-xs">{j.startTime}–{j.endTime}</span></div>
              {resale && <div className="text-xs text-amber-800 mt-1">Vaga de revenda</div>}
            </div>
          </div>
          <table className="w-full text-sm mt-4"><tbody>
            <tr><td className="py-0.5 text-stone-600">Preço base</td><td className="text-right">{eur(pb.base)}</td></tr>
            <tr><td className="py-0.5 text-stone-600">Plataforma (5%)</td><td className="text-right">{eur(pb.hunterFee)}</td></tr>
            <tr className="border-t border-stone-900/[0.08]"><td className="pt-3 font-medium">Total</td><td className="text-right pt-3 font-serif text-[24px] tabular-nums">{eur(pb.hunterTotal)}</td></tr>
          </tbody></table>
        </Card>
        <MethodPicker value={method} onChange={setMethod} transferOk={opts.transferência} />
        {method === 'mbway' && (
          <Field label="Número de telemóvel MB WAY" hint="Número fictício — nenhum pedido real é enviado.">
            <Input inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9XXXXXXXX" />
          </Field>
        )}
        <Button className="w-full" onClick={() => {
          let bid = '';
          if (act((d) => { bid = E.createBooking(d, me.id, me.id, j.id, method, phone).id; })) nav(`/c/reserva/${bid}/pagamento`, { replace: true });
        }}>Pagar {eur(pb.hunterTotal)}</Button>
      </div>
    </div>
  );
}

/** H-05 for an existing pending booking (pending payment state, or a lottery offer). */
export function BookingPaymentPage() {
  const { id } = useParams();
  const s = useS();
  const me = useMe()!;
  const act = useAct();
  const nav = useNavigate();
  const b = s.bookings.find((x) => x.id === id && x.hunterId === me.id);
  const [method, setMethod] = useState<PaymentMethod>('mbway');
  const [phone, setPhone] = useState(me.phone.replace(/\s/g, ''));
  useEffect(() => {
    if (b?.status === 'confirmada') nav(`/c/reserva/${b.id}/confirmada`, { replace: true });
  }, [b?.status, b?.id, nav]);
  if (!b) return <PageHead title="Reserva não encontrada" back="/c/reservas" />;
  const j = E.getJornada(s, b.jornadaId);
  const z = E.getZone(s, j.zoneId);
  const pay = s.payments.filter((p) => p.bookingId === b.id).at(-1);
  const left = b.holdExpiresAt - s.now;

  if (b.status !== 'pendente_pagamento') {
    return (
      <div>
        <PageHead title="Pagamento" back={`/c/reserva/${b.id}`} />
        <div className="px-4 space-y-3">
          <BookingChip b={b} />
          {b.status === 'expirada' && <p className="text-sm text-red-800">O prazo de pagamento terminou. A reserva expirou e a vaga foi libertada.</p>}
          <Link to={`/c/jornada/${j.id}`}><Button variant="secondary" className="w-full">Voltar à jornada</Button></Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHead title="Pagamento" back={`/c/reserva/${b.id}`} />
      <div className="px-4 space-y-3 pb-6">
        <Card>
          <div className="flex gap-4 items-center">
            <DateTile seed={z.id} date={j.date} small />
            <div className="flex-1 min-w-0">
              <div className="font-medium text-stone-900">{z.name} · {fmtDate(j.date)}</div>
              <div className="text-sm text-stone-600">Total</div>
            </div>
            <div className="font-serif text-[24px] tabular-nums text-stone-900">{eur(b.totalPaid)}</div>
          </div>
          <div className={cx('mt-4 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm', left < 5 * 60_000 ? 'bg-red-50 text-red-800' : 'bg-latao-100 text-latao-700')}>
            <Clock aria-hidden size={16} strokeWidth={1.5} className="flex-none" />
            <span>Vaga reservada até <strong className="font-medium">{fmtDateTime(b.holdExpiresAt)}</strong> — faltam <strong className="font-mono font-medium">{fmtCountdown(left)}</strong></span>
          </div>
        </Card>
        {pay?.status === 'pendente' && pay.method === 'mbway' && (
          <Card title="Pedido enviado — aprove na app MB WAY">
            <div className="text-sm space-y-2">
              <p>Enviámos um pedido de {eur(pay.amount)} para o número <span className="font-mono">{pay.phone}</span>.</p>
              <div className="flex items-center gap-2 text-stone-600"><Loader2 aria-hidden size={16} strokeWidth={1.5} className="animate-spin" /> A aguardar confirmação do pagamento…</div>
              <p className="text-xs text-stone-500">Simulação: {s.mbwayAutoConfirm ? 'confirma automaticamente após 5 segundos' : 'confirme no menu Demo'}.</p>
            </div>
          </Card>
        )}
        {pay?.status === 'pendente' && pay.method === 'transferência' && (
          <Card title="Dados para transferência">
            <dl className="text-sm space-y-1">
              <dt className="text-stone-500 text-xs">IBAN</dt><dd className="font-mono">{DEMO_IBAN}</dd>
              <dt className="text-stone-500 text-xs">Montante</dt><dd className="font-medium">{eur(pay.amount)}</dd>
              <dt className="text-stone-500 text-xs">Referência (obrigatória no descritivo)</dt><dd className="font-mono text-lg">{pay.reference}</dd>
              <dt className="text-stone-500 text-xs">Prazo</dt><dd>{fmtDateTime(b.holdExpiresAt)} (faltam {fmtCountdown(left)})</dd>
            </dl>
            <p className="text-xs text-stone-500 mt-2">A reserva é confirmada quando a plataforma registar o recebimento.</p>
          </Card>
        )}
        {(!pay || pay.status !== 'pendente') && (
          <>
            {b.applicationId && <p className="text-sm text-stone-700">Foi selecionado no sorteio. Escolha o método de pagamento.</p>}
            <MethodPicker value={method} onChange={setMethod} transferOk={E.paymentOptions(s, j).transferência} />
            {method === 'mbway' && <Field label="Número de telemóvel MB WAY"><Input inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>}
            <Button className="w-full" onClick={() => act((d) => { E.startPayment(d, me.id, b.id, method, phone); })}>Pagar {eur(b.totalPaid)}</Button>
          </>
        )}
        {pay?.status === 'pendente' && (
          <Button variant="ghost" small onClick={() => act((d) => { E.cancelByHunter(d, me.id, b.id); }, 'Reserva anulada; vaga libertada.')}>Desistir e libertar a vaga</Button>
        )}
      </div>
    </div>
  );
}

function icsFor(code: string, title: string, date: string, start: string, end: string, where: string) {
  const dt = (t: string) => `${date.replace(/-/g, '')}T${t.replace(':', '')}00`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Jornada prototipo//PT', 'BEGIN:VEVENT', `UID:${code}@jornada.test`,
    `DTSTART:${dt(start)}`, `DTEND:${dt(end)}`, `SUMMARY:${title}`, `LOCATION:${where}`, `DESCRIPTION:Reserva ${code} (protótipo)`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}

/** H-06 */
export function ConfirmedPage() {
  const { id } = useParams();
  const s = useS();
  const me = useMe()!;
  const b = s.bookings.find((x) => x.id === id && x.hunterId === me.id);
  if (!b) return <PageHead title="Reserva não encontrada" back="/c/reservas" />;
  const j = E.getJornada(s, b.jornadaId);
  const z = E.getZone(s, j.zoneId);
  return (
    <div>
      <PageHead title="Reserva confirmada" back="/c/reservas" />
      <div className="px-4 space-y-3 pb-6">
        <div className="rounded-2xl bg-white border border-stone-900/[0.08] shadow-[0_8px_24px_rgba(0,0,0,0.06)] overflow-hidden">
          <div className="bg-mato-800 text-white px-5 pt-4 pb-5">
            <div className="flex items-center justify-between text-xs text-mato-100">
              <span>Senha de jornada</span>
              <span className="font-mono">{fmtDate(j.date)} · {j.startTime}</span>
            </div>
            <div className="mt-3 text-[15px] font-medium leading-snug">{z.name}</div>
            <div className="text-xs text-mato-100">{j.species.map(speciesLabel).join(', ')} · {j.modality}</div>
          </div>
          <div className="relative border-t border-dashed border-stone-900/15">
            <span aria-hidden className="absolute -left-2 -top-2 h-4 w-4 rounded-full bg-stone-50 border border-stone-900/[0.08]" />
            <span aria-hidden className="absolute -right-2 -top-2 h-4 w-4 rounded-full bg-stone-50 border border-stone-900/[0.08]" />
          </div>
          <div className="px-5 py-5 flex flex-col items-center">
            <QRCodeSVG value={b.code} size={156} fgColor="#1c1917" />
            <div className="mt-4 text-xs text-stone-500">Código da reserva</div>
            <div className="font-mono text-2xl tracking-[0.08em] text-stone-900">{b.code}</div>
            <div className="text-xs text-stone-500 mt-2">Mostre este QR no ponto de encontro</div>
          </div>
        </div>
        <Card title="Jornada">
          <div className="text-sm">{z.name} (processo {z.processCode})</div>
          <div className="text-xs text-stone-500">{fmtDate(j.date)} · {j.startTime}–{j.endTime} · {j.species.map(speciesLabel).join(', ')} · {j.modality}</div>
          <div className="text-sm mt-1">Pago: <strong>{eur(b.totalPaid)}</strong> ({b.paymentMethod === 'mbway' ? 'MB WAY' : 'Transferência'})</div>
        </Card>
        <Card title="Ponto de encontro e perímetro">
          <ZoneMap zone={z} height={200} />
        </Card>
        <Button variant="secondary" className="w-full" onClick={() => downloadText(`jornada-${b.code}.ics`, icsFor(b.code, `Jornada de caça — ${z.name}`, j.date, j.startTime, j.endTime, z.meetingPoint.description), 'text/calendar')}>
          <CalendarPlus aria-hidden size={16} strokeWidth={1.5} />Adicionar ao calendário
        </Button>
        <Link to={`/c/reserva/${b.id}`}><Button variant="ghost" className="w-full">Ver detalhe da reserva</Button></Link>
      </div>
    </div>
  );
}
