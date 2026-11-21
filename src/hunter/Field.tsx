import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { CloudOff, CloudUpload, LocateFixed, Minus, Plus, Wifi, WifiOff } from 'lucide-react';
import { DateTile } from '../ui/Topo';
import { useAct, useMe, useS } from '../store/store';
import * as E from '../domain/engine';
import { limitWarnings } from '../domain/harvest';
import { fmtDate, fmtDateTime, ymd } from '../domain/time';
import { BookingChip, Button, Card, Chip, Empty, cx } from '../ui/ui';
import { MapView } from '../ui/MapView';
import { gpsInside, pointInPolygon, speciesLabel } from '../ui/helpers';
import { SpeciesSeal } from '../ui/SpeciesArt';
import { PageHead } from './HunterApp';
import type { Booking, HarvestDeclaration } from '../domain/types';

function declStatusText(d: HarvestDeclaration) {
  if (d.syncStatus === 'local') return d.zeroHarvest ? 'Zero abates — guardado no telemóvel' : 'Guardado no telemóvel — será enviado quando houver rede';
  return `${d.zeroHarvest ? 'Zero abates' : d.entries.map((e) => `${e.quantity} × ${speciesLabel(e.species)}`).join(', ')} — Sincronizado`;
}

export function FieldDay() {
  const { id } = useParams();
  const s = useS();
  const me = useMe()!;
  const today = ymd(s.now);
  const candidates = s.bookings.filter((b) => b.hunterId === me.id && (
    (E.getJornada(s, b.jornadaId).date === today && E.CONFIRMED_LIKE.includes(b.status)) || E.canDeclare(s, b.id).ok ||
    s.declarations.some((d) => d.bookingId === b.id && d.syncStatus === 'local')));
  const queue = s.declarations.filter((d) => d.syncStatus === 'local' && E.getBooking(s, d.bookingId).hunterId === me.id);
  const selected = id ? s.bookings.find((b) => b.id === id && b.hunterId === me.id) : candidates.length === 1 ? candidates[0] : undefined;

  return (
    <div>
      <PageHead title="Jornada no terreno">
        <div className={cx('mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-sm', s.online ? 'bg-white border border-stone-900/[0.08] text-stone-700' : 'bg-red-700 text-white')}>
          {s.online ? <Wifi aria-hidden size={16} strokeWidth={1.5} className="text-mato-700" /> : <WifiOff aria-hidden size={16} strokeWidth={1.5} />}
          <span>{s.online ? 'Online' : 'Sem rede — modo offline'}</span>
          {queue.length > 0 && <span className={cx('ml-auto text-xs', s.online ? 'text-amber-700' : 'text-red-100')}>{queue.length} por enviar</span>}
        </div>
      </PageHead>
      <div className="px-4 space-y-3 pb-6">
        {selected ? <FieldBooking b={selected} /> : candidates.length > 1 ? (
          <Card title="Escolha a jornada">
            <ul className="space-y-1">
              {candidates.map((b) => {
                const j = E.getJornada(s, b.jornadaId);
                return <li key={b.id}><Link className="flex items-center gap-3 rounded-lg p-1 hover:bg-stone-50" to={`/c/terreno/${b.id}`}><DateTile seed={j.zoneId} date={j.date} small /><span className="text-sm"><span className="block font-medium text-stone-900">{E.getZone(s, j.zoneId).name}</span><span className="font-code text-xs text-stone-500">{b.code}</span></span></Link></li>;
              })}
            </ul>
          </Card>
        ) : (
          <Empty>
            Não tem nenhuma jornada hoje ({fmtDate(today)}).<br />
            <span className="text-xs">Este ecrã fica disponível no dia da jornada para reservas confirmadas.</span>
          </Empty>
        )}
        <Card title="Fila de sincronização">
          {queue.length === 0 ? <p className="text-sm text-stone-500">Nada por enviar.</p> : (
            <ul className="text-sm space-y-1">
              {queue.map((d) => <li key={d.id} className="flex items-start gap-2"><CloudOff aria-hidden size={16} strokeWidth={1.5} className="mt-0.5 text-amber-700 flex-none" /><span><span className="font-code text-xs">{E.getBooking(s, d.bookingId).code}</span> · {declStatusText(d)} <span className="text-xs text-stone-500">({fmtDateTime(d.declaredAt)})</span></span></li>)}
            </ul>
          )}
          <p className="text-xs text-stone-500 mt-2">As declarações guardadas sem rede são enviadas automaticamente quando a ligação voltar.</p>
        </Card>
      </div>
    </div>
  );
}

function FieldBooking({ b }: { b: Booking }) {
  const s = useS();
  const me = useMe()!;
  const act = useAct();
  const j = E.getJornada(s, b.jornadaId);
  const z = E.getZone(s, j.zoneId);
  const decl = s.declarations.find((d) => d.bookingId === b.id);
  const can = E.canDeclare(s, b.id);
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [zero, setZero] = useState(false);
  const [loc, setLoc] = useState<{ lat: number; lng: number; source: 'gps' | 'mapa' } | null>(null);
  const me0 = gpsInside(z, b.code.charCodeAt(4));
  const entries = j.species.map((sp) => ({ species: sp, quantity: qty[sp] ?? 0 }));
  const warnings = limitWarnings(entries, j.limits);
  const total = entries.reduce((a, e) => a + e.quantity, 0);

  return (
    <>
      <Card>
        <div className="flex gap-4 items-center">
          <DateTile seed={z.id} date={j.date} small />
          <div className="flex-1 min-w-0">
            <div className="font-medium text-stone-900">{z.name}</div>
            <div className="text-sm text-stone-600"><span className="font-code text-xs">{j.startTime}–{j.endTime}</span> · {fmtDate(j.date)}</div>
            <div className="mt-1.5"><BookingChip b={b} /></div>
          </div>
        </div>
        {b.status === 'confirmada' && (
          <div className="text-center mt-4 pt-4 border-t border-dashed border-stone-900/15">
            <QRCodeSVG value={b.code} size={148} fgColor="#1f1b16" className="inline-block" />
            <div className="font-code text-lg tracking-wide text-stone-900">{b.code}</div>
            <div className="text-xs text-stone-500">Mostre o QR à entidade para registar a presença.</div>
          </div>
        )}
      </Card>
      <div className="rounded-xl overflow-hidden border border-stone-900/[0.08]"><MapView height={200} onPick={open ? (lat, lng) => setLoc({ lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5, source: 'mapa' }) : undefined}
        shapes={{
          polygons: [{ points: z.perimeter, label: `Processo ${z.processCode}` }],
          markers: [
            { at: [z.meetingPoint.lat, z.meetingPoint.lng], label: 'Ponto de encontro' },
            { at: [me0.lat, me0.lng], label: 'A sua posição (simulada)', color: '#2563eb' },
            ...(loc ? [{ at: [loc.lat, loc.lng] as [number, number], label: 'Local do abate', color: '#7f5a33' }] : []),
          ],
        }} /></div>

      {decl ? (
        <Card title="Resultado declarado">
          <p className={cx('flex items-center gap-2 text-sm font-medium', decl.syncStatus === 'local' ? 'text-amber-800' : 'text-mato-800')}>{decl.syncStatus === 'local' ? <CloudOff aria-hidden size={16} strokeWidth={1.5} /> : <CloudUpload aria-hidden size={16} strokeWidth={1.5} />}{declStatusText(decl)}</p>
          <p className="text-xs text-stone-500 mt-1">Local: {decl.location.lat.toFixed(4)}, {decl.location.lng.toFixed(4)} ({decl.location.source === 'gps' ? 'GPS' : 'mapa'}) · {fmtDateTime(decl.declaredAt)}</p>
          <p className="text-xs text-stone-500">Estado: {decl.validationStatus}</p>
        </Card>
      ) : !can.ok ? (
        <p className="text-sm text-stone-600 bg-white border border-stone-900/[0.08] rounded-lg p-3">{can.reason}</p>
      ) : !open ? (
        <Button className="w-full" onClick={() => setOpen(true)}>Registar resultado</Button>
      ) : (
        <Card title="Registar resultado">
          <div className="space-y-3">
            <label className="flex items-center gap-3 text-sm rounded-lg border border-stone-900/10 p-3 cursor-pointer has-[:checked]:border-mato-700 has-[:checked]:ring-1 has-[:checked]:ring-mato-700">
              <input type="checkbox" className="h-5 w-5 accent-mato-700" checked={zero} onChange={(e) => { setZero(e.target.checked); if (e.target.checked) setQty({}); }} />
              Zero abates (declaro que não abati nenhum exemplar)
            </label>
            {!zero && j.species.map((sp) => (
              <div key={sp} className="flex items-center justify-between py-1">
                <span className="flex items-center gap-3 text-[15px] text-stone-900"><SpeciesSeal species={sp} />{speciesLabel(sp)}</span>
                <div className="flex items-center gap-3">
                  <button type="button" aria-label={`Menos ${speciesLabel(sp)}`} onClick={() => setQty({ ...qty, [sp]: Math.max(0, (qty[sp] ?? 0) - 1) })} className="h-11 w-11 rounded-full border border-stone-900/15 bg-white flex items-center justify-center text-stone-700 hover:bg-stone-100 active:scale-[0.97] transition-[background-color,transform] duration-150"><Minus aria-hidden size={18} strokeWidth={1.5} /></button>
                  <span className="w-8 text-center font-display text-[26px] tabular-nums text-stone-900" aria-live="polite">{qty[sp] ?? 0}</span>
                  <button type="button" aria-label={`Mais ${speciesLabel(sp)}`} onClick={() => setQty({ ...qty, [sp]: (qty[sp] ?? 0) + 1 })} className="h-11 w-11 rounded-full bg-mato-700 flex items-center justify-center text-white hover:bg-mato-800 active:scale-[0.97] transition-[background-color,transform] duration-150"><Plus aria-hidden size={18} strokeWidth={1.5} /></button>
                </div>
              </div>
            ))}
            {warnings.map((w) => <p key={w} className="text-xs text-amber-800 bg-amber-50 rounded-md px-2 py-1">{w}</p>)}
            <div>
              <div className="text-sm font-medium mb-1">Localização</div>
              <div className="flex gap-2 items-center">
                <Button small variant="secondary" onClick={() => setLoc({ ...me0, source: 'gps' })}><LocateFixed aria-hidden size={16} strokeWidth={1.5} />Usar localização atual</Button>
                <span className="text-xs text-stone-500">ou toque no mapa</span>
              </div>
              {loc && <p className="text-xs mt-1">{loc.lat.toFixed(4)}, {loc.lng.toFixed(4)} ({loc.source === 'gps' ? 'GPS' : 'mapa'}){!pointInPolygon(loc.lat, loc.lng, z.perimeter) && <span className="text-amber-800"> — fora do perímetro da zona</span>}</p>}
            </div>
            {!s.online && <p className="text-xs text-amber-800">Sem rede: a declaração fica guardada no telemóvel e será enviada quando houver rede.</p>}
            <Button className="w-full" disabled={!loc || (!zero && total === 0)} onClick={() => {
              act((d) => { E.declareHarvest(d, me.id, b.id, zero ? [] : entries, zero, loc!); },
                s.online ? 'Declaração enviada.' : zero ? 'Zero abates — guardado no telemóvel' : 'Guardado no telemóvel — será enviado quando houver rede');
            }}>{zero ? 'Declarar zero abates' : 'Guardar declaração'}</Button>
          </div>
        </Card>
      )}
    </>
  );
}
