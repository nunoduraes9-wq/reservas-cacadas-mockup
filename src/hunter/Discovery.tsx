import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, ChevronLeft, MapPin, Minus, X } from 'lucide-react';
import { useAct, useMe, useS } from '../store/store';
import * as E from '../domain/engine';
import { priceBreakdown } from '../domain/pricing';
import { eur } from '../domain/money';
import { fmtDate, fmtDateTime, weekday } from '../domain/time';
import { Button, Card, Chip, Figure, JornadaChip, Meter, OfflineHint, Tag, cap } from '../ui/ui';
import { Topo } from '../ui/Topo';
import { MapView } from '../ui/MapView';
import { approxArea, speciesLabel } from '../ui/helpers';
import { defaultCalendar, fmtDailyLimit, fmtDays, fmtPeriod, getSpecies } from '../domain/species';
import { SpeciesFrieze, SpeciesGlyphs, SpeciesSeal } from '../ui/SpeciesArt';
import { PageHead } from './HunterApp';
import type { Zone } from '../domain/types';

/** Zone map that enforces the exact-location rule (§3, AC-H7). */
export function ZoneMap({ zone, height = 200, extraMarker }: { zone: Zone; height?: number; extraMarker?: { at: [number, number]; label: string; color?: string } }) {
  const s = useS();
  const me = useMe();
  const exact = !!me && E.canSeeExactLocation(s, me.id, zone.id);
  if (exact) {
    return (
      <div>
        <MapView height={height} icnf shapes={{
          polygons: [{ points: zone.perimeter, label: `Perímetro · processo ${zone.processCode}` }],
          markers: [{ at: [zone.meetingPoint.lat, zone.meetingPoint.lng], label: `Ponto de encontro: ${zone.meetingPoint.description}` }, ...(extraMarker ? [extraMarker] : [])],
        }} />
        <p className="flex items-start gap-1.5 text-xs text-stone-600 mt-2"><MapPin aria-hidden size={14} strokeWidth={1.5} className="mt-0.5 flex-none text-mato-700" /><span>Ponto de encontro: {zone.meetingPoint.description} ({zone.meetingPoint.lat.toFixed(4)}, <span className="font-code">{zone.meetingPoint.lng.toFixed(4)}</span>)</span></p>
      </div>
    );
  }
  const a = approxArea(zone);
  return (
    <div>
      <MapView height={height} icnf shapes={{ circles: [{ center: a.center, radiusM: a.radiusM, label: 'Área aproximada' }] }} />
      <p className="text-xs text-stone-500 mt-1">Área aproximada ({zone.municipality}, {zone.region}). O perímetro exato e o ponto de encontro são mostrados só depois da reserva confirmada.</p>
    </div>
  );
}

export function ZonePage() {
  const { id } = useParams();
  const s = useS();
  const me = useMe()!;
  const z = s.zones.find((x) => x.id === id);
  if (!z) return <PageHead title="Zona não encontrada" back="/c/pesquisa" />;
  const e = E.getEntity(s, z.entityId);
  const upcoming = s.jornadas.filter((j) => j.zoneId === z.id && E.isPubliclyVisible(s, j) && E.jornadaEnd(j) > s.now).sort((a, b) => E.jornadaStart(a) - E.jornadaStart(b));
  return (
    <div>
      <div className="relative h-60 text-stone-50 overflow-hidden">
        <Topo seed={z.id} />
        <div className="absolute inset-0 bg-gradient-to-t from-mato-900/90 via-mato-900/35 to-transparent" />
        <SpeciesFrieze species={z.species} max={3} className="absolute right-4 top-6" />
        <Link to="/c/pesquisa" className="absolute top-3 left-3 inline-flex items-center gap-1 h-8 pl-1.5 pr-3 rounded-full bg-mato-900/50 text-sm text-stone-100 hover:bg-mato-900/70 transition-colors duration-150">
          <ChevronLeft aria-hidden size={18} strokeWidth={1.5} />Voltar
        </Link>
        <div className="absolute inset-x-0 bottom-0 px-4 pb-4">
          <div className="text-xs text-latao-200">Processo <span className="font-code">{z.processCode}</span> · zona {z.type}</div>
          <h1 className="font-display text-[30px] leading-[1.05] mt-1">{z.name}</h1>
          <div className="text-sm text-stone-200 mt-1">{e.name} · {z.municipality}</div>
        </div>
      </div>
      <div className="px-4 space-y-3 pt-4 pb-6">
        <ZoneMap zone={z} />
        <div className="grid grid-cols-3 gap-2">
          {z.photos.map((p) => (
            <div key={p} className="relative aspect-square rounded-lg overflow-hidden border border-stone-900/[0.08]" role="img" aria-label={`Fotografia: ${p}`}>
              <Topo seed={z.id + p} tone="light" />
              <span className="absolute inset-x-0 bottom-0 px-2 py-1.5 text-[11px] leading-tight text-stone-700 bg-white/80">{p}</span>
            </div>
          ))}
        </div>
        <Card title="Espécies e calendário de caça">
          <ul className="divide-y divide-stone-900/[0.06] -my-1">
            {z.species.map((sp) => {
              const c = z.calendar?.find((x) => x.species === sp) ?? defaultCalendar(sp);
              return (
                <li key={sp} className="flex items-center gap-3 py-2.5">
                  <SpeciesSeal species={sp} />
                  <span className="flex-1 min-w-0">
                    <span className="block text-[15px] text-stone-900 leading-tight">{speciesLabel(sp)}</span>
                    <span className="block text-xs text-stone-500 mt-0.5">{getSpecies(sp)?.status === 'migradora' ? 'Migradora' : 'Sedentária'} · {fmtDailyLimit(sp)}</span>
                  </span>
                  <span className="text-right text-xs text-stone-600 leading-snug">{fmtPeriod(c)}<br />{fmtDays(c)}</span>
                </li>
              );
            })}
          </ul>
          <div className="text-xs text-stone-500 mt-3 mb-1">Modalidades</div>
          <div className="flex flex-wrap gap-1">{z.modalities.map((m) => <Tag key={m}>{m}</Tag>)}</div>
        </Card>
        <Card title="Regras"><p className="text-sm">{z.rules}</p></Card>
        <Card title="Acesso"><p className="text-sm">{z.access}</p></Card>
        <Card title="Serviços incluídos"><ul className="text-sm list-disc pl-5">{z.includedServices.map((x) => <li key={x}>{x}</li>)}</ul></Card>
        <Card title="Próximas jornadas">
          {upcoming.length === 0 && <p className="text-sm text-stone-500">Sem jornadas publicadas.</p>}
          <ul className="divide-y divide-stone-100">
            {upcoming.map((j) => (
              <li key={j.id}>
                <Link to={`/c/jornada/${j.id}`} className="flex items-center justify-between gap-3 py-2 text-sm hover:bg-mato-50">
                  <span className="flex items-center gap-2 min-w-0"><SpeciesGlyphs species={j.species} /><span>{fmtDate(j.date)} · {j.species.map(speciesLabel).join(', ')} · {j.modality}</span></span>
                  <span className="font-medium">{eur(priceBreakdown(E.jornadaPriceFor(s, me.id, j)).hunterTotal)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

export function JornadaPage() {
  const { id } = useParams();
  const s = useS();
  const me = useMe()!;
  const j = s.jornadas.find((x) => x.id === id);
  if (!j || !E.isPubliclyVisible(s, j) && !s.bookings.some((b) => b.jornadaId === j.id && b.hunterId === me.id))
    return <PageHead title="Jornada indisponível" back="/c/pesquisa" />;
  const z = E.getZone(s, j.zoneId);
  const e = E.getEntity(s, z.entityId);
  const myPrice = E.jornadaPriceFor(s, me.id, j);
  const pb = priceBreakdown(myPrice);
  const adm = E.admissionCheck(s, me.id, j);
  const groupPrices = [
    ...(j.groupPrices?.residente !== undefined ? [`residentes em ${z.municipality}: ${eur(j.groupPrices.residente)}`] : []),
    ...(j.groupPrices?.sócio !== undefined ? [`sócios: ${eur(j.groupPrices.sócio)}`] : []),
  ];
  const st = E.jornadaStatus(s, j);
  const mine = E.activeBookingFor(s, me.id, j.id);
  const app = s.applications.find((a) => a.jornadaId === j.id && a.hunterId === me.id);
  const free = E.freeSlots(s, j);
  const resale = E.resaleSlots(s, j);
  const canBook = E.isListed(s, j);

  return (
    <div>
      <div className="relative h-60 text-stone-50 overflow-hidden">
        <Topo seed={z.id} />
        <div className="absolute inset-0 bg-gradient-to-t from-mato-900/90 via-mato-900/35 to-transparent" />
        <SpeciesFrieze species={j.species} max={2} className="absolute right-4 top-6" />
        <Link to={`/c/zona/${z.id}`} className="absolute top-3 left-3 inline-flex items-center gap-1 h-8 pl-1.5 pr-3 rounded-full bg-mato-900/50 text-sm text-stone-100 hover:bg-mato-900/70 transition-colors duration-150">
          <ChevronLeft aria-hidden size={18} strokeWidth={1.5} />Voltar
        </Link>
        <div className="absolute inset-x-0 bottom-0 px-4 pb-4">
          <Link to={`/c/zona/${z.id}`} className="text-xs text-latao-200 hover:text-latao-100">{z.name} · {e.name}</Link>
          <h1 className="font-display text-[30px] leading-[1.05] mt-1">{j.species.map(speciesLabel).join(', ')}</h1>
          <div className="text-sm text-stone-200 mt-1">{cap(j.modality)}</div>
        </div>
      </div>
      <div className="px-4 space-y-4 pt-4 pb-6">
        <div className="flex flex-wrap gap-1.5 items-center">
          <JornadaChip st={st} />
          <Chip tone={j.admissionMode === 'sorteio' ? 'purple' : 'blue'}>{j.admissionMode === 'sorteio' ? 'Sorteio' : 'Reserva imediata'}</Chip>
          {resale > 0 && <Chip tone="amber">Vaga de revenda</Chip>}
        </div>
        <div className="grid grid-cols-3 bg-white rounded-xl border border-stone-900/[0.08] divide-x divide-stone-900/[0.08]">
          <div className="p-3">
            <div className="text-xs text-stone-500">Data</div>
            <Figure className="block text-[22px] leading-tight text-stone-900 mt-1">{fmtDate(j.date).slice(0, 5)}</Figure>
            <div className="text-xs text-stone-500">{weekday(j.date)}</div>
          </div>
          <div className="p-3">
            <div className="text-xs text-stone-500">Horário</div>
            <Figure className="block text-[22px] leading-tight text-stone-900 mt-1">{j.startTime}</Figure>
            <div className="text-xs text-stone-500">até {j.endTime}</div>
          </div>
          <div className="p-3">
            <div className="text-xs text-stone-500">Vagas</div>
            <Figure className="block text-[22px] leading-tight text-stone-900 mt-1">{free}<span className="text-stone-400 text-base">/{j.slots}</span></Figure>
            <Meter value={j.slots - free} max={j.slots} className="mt-2" />
          </div>
        </div>
        <Card>
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-stone-500">Época</dt><dd>{j.season}</dd>
            <dt className="text-stone-500">Região</dt><dd>{z.municipality}, {z.region}</dd>
            {j.admissionMode === 'sorteio' && <><dt className="text-stone-500">Candidaturas até</dt><dd>{j.applicationDeadline ? fmtDateTime(j.applicationDeadline) : '—'}</dd>
              <dt className="text-stone-500">Sorteio</dt><dd>{j.lotteryAt ? fmtDateTime(j.lotteryAt) : '—'}</dd></>}
          </dl>
        </Card>
        <Card title="Preço">
          <table className="w-full text-sm">
            <tbody>
              <tr><td>Jornada{myPrice < j.basePrice ? ' (o seu preço)' : ''}</td><td className="text-right">{eur(pb.base)}</td></tr>
              <tr><td>Plataforma (5%)</td><td className="text-right">{eur(pb.hunterFee)}</td></tr>
              <tr className="border-t border-stone-900/[0.08]"><td className="pt-3 font-medium">Total a pagar</td><td className="text-right pt-3"><Figure className="text-[24px] text-stone-900">{eur(pb.hunterTotal)}</Figure></td></tr>
            </tbody>
          </table>
          {groupPrices.length > 0 && <p className="text-xs text-stone-500 mt-2">Preço definido pela entidade: público geral {eur(j.basePrice)}; {groupPrices.join('; ')}.</p>}
          {(j.extras?.length ?? 0) > 0 && (
            <div className="mt-3 pt-3 border-t border-stone-900/[0.06]">
              <div className="text-xs text-stone-500 mb-1">Extras opcionais, escolhidos ao reservar</div>
              <ul className="text-sm space-y-0.5">
                {j.extras!.map((x) => <li key={x.id} className="flex justify-between gap-3"><span>{x.label}</span><span className="tabular-nums text-stone-700">+ {eur(x.price)}</span></li>)}
              </ul>
            </div>
          )}
        </Card>
        <Card title="Critérios de admissão">
          <ul className="space-y-1 text-sm">
            {adm.rows.map((r) => (
              <li key={r.criterion} className="flex gap-2">
                <span aria-hidden className="flex-none">{r.ok ? <Check size={16} strokeWidth={1.5} className="text-mato-700 mt-0.5" /> : r.hard ? <X size={16} strokeWidth={1.5} className="text-red-700 mt-0.5" /> : <Minus size={16} strokeWidth={1.5} className="text-stone-400 mt-0.5" />}</span>
                <span><span className="font-medium">{r.label}</span><br /><span className={r.ok ? 'text-stone-500' : r.hard ? 'text-red-700' : 'text-stone-500'}>{r.detail}</span></span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Condições de cancelamento"><p className="text-sm">{j.cancellationPolicyText}</p></Card>
        <Card title="Limites"><p className="text-sm">{j.limitsText || '—'}</p></Card>
        <ZoneMap zone={z} height={180} />

        <div className="sticky bottom-0 bg-stone-50 py-2">
          {mine ? (
            <Link to={`/c/reserva/${mine.id}`}><Button className="w-full">Ver a minha reserva ({mine.code})</Button></Link>
          ) : app && app.status !== 'expirada' ? (
            <Link to="/c/reservas?tab=candidaturas"><Button variant="secondary" className="w-full">Candidatura {app.status}{app.reservePosition ? ` · suplente n.º ${app.reservePosition}` : ''}</Button></Link>
          ) : canBook && !adm.ok ? (
            <Link to={`/c/perfil?doc=${adm.rows.find((r) => r.hard && !r.ok)?.docType ?? 'seguro'}`}><Button variant="secondary" className="w-full">Atualize a licença ou o seguro para reservar</Button></Link>
          ) : canBook ? (
            <Link to={`/c/jornada/${j.id}/admissao`}><Button className="w-full">{j.admissionMode === 'sorteio' ? 'Candidatar-me ao sorteio' : 'Reservar'}</Button></Link>
          ) : (
            <Button className="w-full" disabled>{st === 'completa' ? 'Sem vagas' : j.admissionMode === 'sorteio' ? 'Candidaturas fechadas' : 'Indisponível'}</Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdmissionPage() {
  const { id } = useParams();
  const s = useS();
  const me = useMe()!;
  const act = useAct();
  const nav = useNavigate();
  const j = s.jornadas.find((x) => x.id === id);
  if (!j) return <PageHead title="Jornada não encontrada" back="/c/pesquisa" />;
  const adm = E.admissionCheck(s, me.id, j);
  const lottery = j.admissionMode === 'sorteio';
  const GROUP = { residente: 'Residente (prioritário)', sócio: 'Sócio da entidade (prioritário)', geral: 'Geral' };
  return (
    <div>
      <PageHead title="Admissão" back={`/c/jornada/${j.id}`}>
        <p className="text-xs text-stone-500">Verificação dos critérios com os seus documentos.</p>
      </PageHead>
      <div className="px-4 space-y-3 pb-6">
        <Card>
          <ul className="space-y-3">
            {adm.rows.map((r) => (
              <li key={r.criterion} className={`rounded-lg p-3 border bg-white ${r.ok || !r.hard ? 'border-stone-900/[0.08]' : 'border-red-700/25'}`}>
                <div className="flex gap-2 text-sm">
                  <span aria-hidden className="flex-none">{r.ok ? <Check size={16} strokeWidth={1.5} className="text-mato-700 mt-0.5" /> : r.hard ? <X size={16} strokeWidth={1.5} className="text-red-700 mt-0.5" /> : <Minus size={16} strokeWidth={1.5} className="text-stone-400 mt-0.5" />}</span>
                  <div className="flex-1">
                    <div className="font-medium">{r.label}</div>
                    <div className={r.ok || !r.hard ? 'text-stone-600' : 'text-red-700'}>{r.detail}</div>
                    {!r.ok && r.hard && r.docType && (
                      <Link to={`/c/perfil?doc=${r.docType}`} className="text-mato-700 underline text-xs">Carregar novo documento</Link>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
        {lottery && (
          <Card title="Sorteio">
            <dl className="grid grid-cols-2 gap-y-1 text-sm">
              <dt className="text-stone-500">Grupo de prioridade</dt><dd className="font-medium">{GROUP[adm.group]}</dd>
              <dt className="text-stone-500">Candidaturas até</dt><dd>{j.applicationDeadline ? fmtDateTime(j.applicationDeadline) : '—'}</dd>
              <dt className="text-stone-500">Data do sorteio</dt><dd>{j.lotteryAt ? fmtDateTime(j.lotteryAt) : '—'}</dd>
            </dl>
            <p className="text-xs text-stone-500 mt-2">Residentes e sócios são sorteados primeiro. Se for selecionado, terá 48 h para pagar.</p>
          </Card>
        )}
        {!adm.ok && <p className="text-sm text-red-800 font-medium" role="alert">Reserva bloqueada: atualize os documentos em falta ou expirados.</p>}
        {!s.online && <OfflineHint what={lottery ? 'A candidatura' : 'A reserva'} />}
        {lottery ? (
          <Button className="w-full" disabled={!adm.ok || !s.online} onClick={() => {
            if (act((d) => { E.applyToLottery(d, me.id, me.id, j.id); }, 'Candidatura submetida.')) nav('/c/reservas?tab=candidaturas');
          }}>Submeter candidatura</Button>
        ) : (
          <Button className="w-full" disabled={!adm.ok || !s.online} onClick={() => nav(`/c/jornada/${j.id}/pagamento`)}>Continuar</Button>
        )}
        <p className="text-xs text-stone-500">{cap(j.cancellationPolicyText)}</p>
      </div>
    </div>
  );
}
