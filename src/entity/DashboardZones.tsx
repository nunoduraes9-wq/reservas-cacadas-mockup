import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAct } from '../store/store';
import * as E from '../domain/engine';
import { eur } from '../domain/money';
import { DAY, fmtDate, fmtDateTime, HOUR, ymd } from '../domain/time';
import { MODALITIES, REGIONS } from '../domain/seed';
import { THIRD_SUNDAY_OF_AUGUST, WEEKDAYS, defaultCalendar, fmtDailyLimit, getSpecies, isValidDayMonth, type SpeciesCalendar } from '../domain/species';
import { SpeciesSearch } from '../ui/SpeciesSearch';
import { SpeciesSeal } from '../ui/SpeciesArt';
import { Button, Card, Chip, Field, Figure, Input, JornadaChip, Select, Stat, Table, Textarea, cap, cx } from '../ui/ui';
import { MapView } from '../ui/MapView';
import { icnfZoneByProcess, processNumber, searchIcnfZones, type IcnfZone } from '../ui/icnf';
import { speciesLabel } from '../ui/helpers';
import { H1, useScope } from './EntityApp';
import type { Zone } from '../domain/types';

export function Dashboard() {
  const { s, jornadas, bookings, allZones } = useScope();
  const today = ymd(s.now);
  const week = ymd(s.now + 7 * DAY);
  const soon = jornadas.filter((j) => j.status !== 'rascunho' && j.date >= today && j.date <= week);
  const pendingPays = s.payments.filter((p) => p.status === 'pendente' && bookings.some((b) => b.id === p.bookingId));
  const toValidate = s.declarations.filter((d) => d.validationStatus === 'declarado' && d.syncStatus === 'sincronizado' && bookings.some((b) => b.id === d.bookingId));
  const expiring = bookings.filter((b) => b.status === 'pendente_pagamento' && b.holdExpiresAt - s.now < 6 * HOUR);
  const unvalidated = allZones.filter((z) => z.validationStatus !== 'validada');
  return (
    <div className="space-y-6">
      <H1>Painel</H1>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Jornadas hoje e próximos 7 dias" value={soon.length} />
        <Stat label="Pagamentos pendentes" value={pendingPays.length} sub={eur(pendingPays.reduce((a, p) => a + p.amount, 0))} />
        <Stat label="Declarações por validar" value={toValidate.length} />
        <Stat label="Alertas" value={expiring.length + unvalidated.length} />
      </div>
      <Occupancy />
      <Card title="Hoje e próximos 7 dias">
        <Table head={['Data', 'Zona', 'Espécies', 'Vagas ocupadas', 'Estado', '']} rows={soon.map((j) => [
          <span key="d" className={j.date === today ? 'font-medium text-stone-900' : ''}>{fmtDate(j.date)}{j.date === today && ' (hoje)'}</span>,
          E.getZone(s, j.zoneId).name,
          j.species.map(speciesLabel).join(', '),
          `${E.occupied(s, j.id)}/${j.slots}`,
          <JornadaChip key="s" st={E.jornadaStatus(s, j)} />,
          <Link key="l" className="text-mato-700 underline text-xs" to={`/e/inscritos?j=${j.id}`}>Inscritos</Link>,
        ])} />
      </Card>
      <div className="grid md:grid-cols-2 gap-4">
        <Card title="Alertas">
          <ul className="text-sm space-y-1">
            {unvalidated.map((z) => <li key={z.id}>Zona <strong>{z.name}</strong> por validar pela administração ({z.validationStatus}).</li>)}
            {expiring.map((b) => <li key={b.id}>Reserva <span className="font-code">{b.code}</span> expira às {fmtDateTime(b.holdExpiresAt)} se não for paga.</li>)}
            {!unvalidated.length && !expiring.length && <li className="text-stone-500">Sem alertas.</li>}
          </ul>
        </Card>
        <Card title="Declarações por validar">
          <ul className="text-sm space-y-1">
            {toValidate.map((d) => {
              const b = E.getBooking(s, d.bookingId);
              return <li key={d.id}>{E.userName(s, b.hunterId)} — {d.zeroHarvest ? 'zero abates' : d.entries.map((e) => `${e.quantity} ${e.species}`).join(', ')} <Link className="text-mato-700 underline text-xs" to={`/e/terreno?j=${b.jornadaId}`}>validar</Link></li>;
            })}
            {!toValidate.length && <li className="text-stone-500">Nada por validar.</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}

/** The dashboard's main moment: how full each upcoming jornada is, today's in loden, the rest quieter. */
function Occupancy() {
  const { s, jornadas } = useScope();
  const today = ymd(s.now);
  const horizon = ymd(s.now + 21 * DAY);
  const rows = jornadas.filter((j) => j.status !== 'rascunho' && j.status !== 'cancelada' && j.date >= today && j.date <= horizon);
  const filled = rows.reduce((a, j) => a + E.occupied(s, j.id), 0);
  const slots = rows.reduce((a, j) => a + j.slots, 0);
  return (
    <section className="bg-white rounded-xl border border-stone-900/[0.08] shadow-[0_1px_2px_rgba(31,27,22,0.04)] p-6">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="font-display text-[22px] text-stone-900">Ocupação das próximas três semanas</h2>
          <p className="text-sm text-stone-500 mt-1">{rows.length} jornadas publicadas · vagas ocupadas sobre o total</p>
        </div>
        <div className="text-right">
          <Figure className="block text-[40px] leading-none text-stone-900">{slots ? Math.round((filled / slots) * 100) : 0}%</Figure>
          <div className="text-xs text-stone-500 mt-1">{filled} de {slots} vagas</div>
        </div>
      </div>
      {rows.length === 0 && <p className="text-sm text-stone-500">Sem jornadas publicadas neste período.</p>}
      <ul className="space-y-3">
        {rows.map((j) => {
          const occ = E.occupied(s, j.id);
          const pct = Math.round((occ / j.slots) * 100);
          const isToday = j.date === today;
          return (
            <li key={j.id} className="grid grid-cols-[88px_1fr_64px] items-center gap-4">
              <div className="text-sm">
                <div className={isToday ? 'text-stone-900 font-medium' : 'text-stone-700'}>{fmtDate(j.date).slice(0, 5)}{isToday && <span className="ml-1.5 text-xs text-latao-600">hoje</span>}</div>
                <div className="text-xs text-stone-500 truncate">{j.species.map(speciesLabel).join(', ')}</div>
              </div>
              <div className="h-6 rounded-md bg-stone-100 overflow-hidden" title={`${E.getZone(s, j.zoneId).name}: ${occ}/${j.slots}`}>
                <div className={isToday ? 'h-full bg-mato-700' : 'h-full bg-mato-300'} style={{ width: `${pct}%` }} />
              </div>
              <div className="text-right font-code text-xs text-stone-600 tabular-nums">{occ}/{j.slots}</div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ZonesPage() {
  const { s, allZones } = useScope();
  return (
    <div>
      <H1 actions={<Link to="/e/zonas/nova"><Button>Nova zona</Button></Link>}>Zonas</H1>
      <Card>
        <Table head={['Zona', 'Código de processo', 'Tipo', 'Região', 'Espécies', 'Validação', '']} rows={allZones.map((z) => [
          z.name, z.processCode, z.type, z.region, z.species.map(speciesLabel).join(', '),
          <Chip key="v" tone={z.validationStatus === 'validada' ? 'green' : z.validationStatus === 'rejeitada' ? 'red' : 'amber'}>{cap(z.validationStatus)}</Chip>,
          <Link key="e" to={`/e/zonas/${z.id}`} className="text-mato-700 underline text-sm">Editar</Link>,
        ])} />
        <p className="text-xs text-stone-500 mt-2">Zonas novas ficam pendentes até serem validadas pela administração.</p>
      </Card>
    </div>
  );
}

export function ZoneEditor() {
  const { id } = useParams();
  const { s, me, entity, allZones } = useScope();
  const act = useAct();
  const nav = useNavigate();
  const existing = allZones.find((z) => z.id === id);
  const blank: Zone = {
    id: 'nova', entityId: entity.id, name: '', processCode: '', type: entity.type, region: 'Alentejo', municipality: '',
    perimeter: [], meetingPoint: { lat: 39.5, lng: -8.0, description: '' },
    species: [], calendar: [], modalities: [], photos: ['Paisagem geral'], rules: '', access: '', includedServices: [], validationStatus: 'pendente',
  };
  const [z, setZ] = useState<Zone>(existing ?? blank);
  const [geo, setGeo] = useState(z.perimeter.length ? JSON.stringify(z.perimeter) : '');
  const [geoErr, setGeoErr] = useState('');
  const [icnfMsg, setIcnfMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [icnfBusy, setIcnfBusy] = useState(false);
  // What a click on the map does: pick the official zone (new zones) or move the meeting point.
  const [mapMode, setMapMode] = useState<'zona' | 'encontro'>(existing ? 'encontro' : 'zona');
  const [lastIcnfName, setLastIcnfName] = useState('');
  if (id !== 'nova' && !existing) return <p>Zona não encontrada.</p>;
  /** Fills name, process code, type and perimeter from an official ICNF zone. */
  const applyIcnf = (found: IcnfZone) => {
    if (!found.ring) { setIcnfMsg({ ok: false, text: `O ICNF não devolveu o perímetro de ${found.name}.` }); return; }
    const ring = found.ring;
    const lat = Math.round((ring.reduce((a, q) => a + q[0], 0) / ring.length) * 1e5) / 1e5;
    const lng = Math.round((ring.reduce((a, q) => a + q[1], 0) / ring.length) * 1e5) / 1e5;
    // The official name replaces an empty name or one that came from an earlier pick on the map.
    setZ((cur) => ({ ...cur, name: !cur.name.trim() || cur.name === lastIcnfName ? found.name : cur.name, processCode: `${found.process}-ICNF`, type: found.type === 'ZCT' ? 'turística' : 'municipal',
      perimeter: ring, meetingPoint: { ...cur.meetingPoint, lat, lng } }));
    setLastIcnfName(found.name);
    setGeo(JSON.stringify(ring));
    setGeoErr('');
    setMapMode('encontro');
    setIcnfMsg({ ok: true, text: `${found.name} (${found.type}, processo ${found.process}): perímetro oficial carregado. Agora clique no mapa para pôr o ponto de encontro no sítio certo.` });
  };
  const loadByProcess = async (n: number | null) => {
    if (!n) { setIcnfMsg({ ok: false, text: 'Escreva primeiro o número de processo (ex.: 2540).' }); return; }
    setIcnfBusy(true);
    setIcnfMsg(null);
    try {
      const found = await icnfZoneByProcess(n);
      if (!found) setIcnfMsg({ ok: false, text: `O ICNF não tem nenhuma zona com o processo ${n}. As zonas de exemplo do mockup são fictícias.` });
      else applyIcnf(found);
    } catch {
      setIcnfMsg({ ok: false, text: 'Não foi possível falar com o ICNF (sem rede?). Pode carregar o perímetro à mão.' });
    } finally {
      setIcnfBusy(false);
    }
  };
  const upd = <K extends keyof Zone>(k: K, v: Zone[K]) => setZ({ ...z, [k]: v });
  const toggle = (k: 'modalities', v: string) => upd(k, z[k].includes(v) ? z[k].filter((x) => x !== v) : [...z[k], v]);
  const applyGeo = (text: string) => {
    setGeo(text);
    try {
      let pts = JSON.parse(text);
      if (pts.type === 'FeatureCollection') pts = pts.features[0].geometry;
      if (pts.type === 'Feature') pts = pts.geometry;
      if (pts.type === 'Polygon') pts = (pts.coordinates[0] as [number, number][]).map(([lng, lat]) => [lat, lng]);
      if (!Array.isArray(pts) || pts.length < 3 || !pts.every((p: unknown) => Array.isArray(p) && p.length === 2)) throw new Error();
      upd('perimeter', pts);
      setGeoErr('');
    } catch {
      setGeoErr('GeoJSON inválido: use um Polygon ou uma lista [[lat, lng], …] com pelo menos 3 pontos.');
    }
  };
  return (
    <div className="space-y-4">
      <H1>{existing ? `Editar ${existing.name}` : 'Nova zona'}</H1>
      {existing && <Chip tone={z.validationStatus === 'validada' ? 'green' : 'amber'}>Validação: {z.validationStatus}{z.rejectionReason ? ` — ${z.rejectionReason}` : ''}</Chip>}
      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Identificação">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nome"><Input value={z.name} onChange={(e) => upd('name', e.target.value)} /></Field>
            <Field label="Código de processo"><Input value={z.processCode} onChange={(e) => upd('processCode', e.target.value)} placeholder="2540-ICNF" /></Field>
            <div className="col-span-2 -mt-1">
              <Button small variant="secondary" disabled={icnfBusy || !s.online} onClick={() => loadByProcess(processNumber(z.processCode))}>{icnfBusy ? 'A consultar o ICNF…' : 'Ir buscar os dados ao ICNF'}</Button>
            </div>
            <Field label="Tipo"><Select value={z.type} onChange={(e) => upd('type', e.target.value as Zone['type'])}><option value="municipal">municipal</option><option value="turística">turística</option></Select></Field>
            <Field label="Região"><Select value={z.region} onChange={(e) => upd('region', e.target.value)}>{REGIONS.map((r) => <option key={r}>{r}</option>)}</Select></Field>
            <Field label="Município"><Input value={z.municipality} onChange={(e) => upd('municipality', e.target.value)} /></Field>
          </div>
          <div className="mt-3">
            <div className="text-sm font-medium mb-1">Modalidades</div>
            <div className="flex flex-wrap gap-2">{MODALITIES.map((m) => <label key={m} className="text-sm flex gap-1"><input type="checkbox" checked={z.modalities.includes(m)} onChange={() => toggle('modalities', m)} />{m}</label>)}</div>
          </div>
          <div className="grid gap-3 mt-3">
            <Field label="Regras"><Textarea rows={2} value={z.rules} onChange={(e) => upd('rules', e.target.value)} /></Field>
            <Field label="Acesso"><Textarea rows={2} value={z.access} onChange={(e) => upd('access', e.target.value)} /></Field>
            <Field label="Serviços incluídos (separados por vírgulas)"><Input value={z.includedServices.join(', ')} onChange={(e) => upd('includedServices', e.target.value.split(',').map((x) => x.trim()).filter(Boolean))} /></Field>
            <Field label="Fotografias (legendas, separadas por vírgulas)" hint="Simulação: as fotografias são marcadores de posição."><Input value={z.photos.join(', ')} onChange={(e) => upd('photos', e.target.value.split(',').map((x) => x.trim()).filter(Boolean))} /></Field>
          </div>
        </Card>
        <Card title="Mapa da zona">
          <IcnfSearch disabled={!s.online} onPick={(zn) => loadByProcess(zn.process)} />
          <div className="inline-flex rounded-lg border border-stone-900/10 bg-white p-0.5 text-sm mt-3 mb-2" role="group" aria-label="O que faz um clique no mapa">
            {([['zona', 'Escolher a zona'], ['encontro', 'Ponto de encontro']] as const).map(([k, label]) => (
              <button key={k} onClick={() => setMapMode(k)} aria-pressed={mapMode === k}
                className={cx('h-8 px-3 rounded-md transition-colors duration-150', mapMode === k ? 'bg-stone-100 text-stone-900 font-medium' : 'text-stone-500 hover:text-stone-900')}>{label}</button>
            ))}
          </div>
          <MapView height={340} icnf="on"
            onIcnfPick={mapMode === 'zona' && s.online ? applyIcnf : undefined}
            onPick={mapMode === 'encontro' ? (lat, lng) => upd('meetingPoint', { ...z.meetingPoint, lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5 }) : undefined}
            fitTo={z.perimeter.length < 3 ? [[36.95, -9.5], [42.15, -6.2]] : undefined}
            shapes={z.perimeter.length < 3 ? {} : { polygons: [{ points: z.perimeter, label: z.name || 'Perímetro' }], markers: [{ at: [z.meetingPoint.lat, z.meetingPoint.lng], label: 'Ponto de encontro' }] }} />
          <p className="text-xs text-stone-500 mt-1.5">
            {mapMode === 'zona'
              ? 'Aproxime o mapa até à sua zona (limites a castanho) e clique dentro dela: o nome, o processo, o tipo e o perímetro ficam preenchidos.'
              : 'Clique no mapa para pôr o ponto de encontro. Os caçadores só o veem depois da reserva confirmada.'}
          </p>
          {icnfMsg && <p className={cx('text-sm mt-2 rounded-lg px-3 py-2', icnfMsg.ok ? 'bg-mato-50 text-mato-900' : 'bg-amber-50 text-amber-900')} role="status">{icnfMsg.text}</p>}
          <div className="grid grid-cols-2 gap-3 mt-3">
            <Field label="Ponto de encontro (descrição)"><Input value={z.meetingPoint.description} onChange={(e) => upd('meetingPoint', { ...z.meetingPoint, description: e.target.value })} /></Field>
            <div className="text-xs text-stone-600 pt-6 font-code">{z.meetingPoint.lat}, {z.meetingPoint.lng}</div>
          </div>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-stone-600 hover:text-stone-900">A zona não está no ICNF? Carregar ou editar o perímetro à mão</summary>
            <div className="mt-2 space-y-2">
              <Field label="Perímetro (GeoJSON Polygon ou [[lat, lng], …])" error={geoErr}>
                <Textarea rows={4} className="font-code text-xs" value={geo} onChange={(e) => applyGeo(e.target.value)} />
              </Field>
              <Field label="Carregar ficheiro GeoJSON">
                <Input type="file" accept=".json,.geojson" onChange={async (e) => { const f = e.target.files?.[0]; if (f) applyGeo(await f.text()); }} />
              </Field>
            </div>
          </details>
        </Card>
      </div>
      <SpeciesCalendarEditor z={z} onChange={(species, calendar) => setZ({ ...z, species, calendar })} />
      <div className="flex gap-2">
        <Button disabled={!!geoErr || !z.name.trim() || !s.online} onClick={() => {
          let nid = '';
          if (act((d) => { nid = E.saveZone(d, me.id, z).id; }, existing ? 'Zona guardada.' : 'Zona criada: aguarda validação da administração.')) nav(`/e/zonas/${nid}`, { replace: true });
        }}>Guardar</Button>
        <Link to="/e/zonas"><Button variant="secondary">Voltar</Button></Link>
      </div>
    </div>
  );
}

/** Species of the zone, each with its period of the year and its hunting days. */
function SpeciesCalendarEditor({ z, onChange }: { z: Zone; onChange: (species: string[], calendar: SpeciesCalendar[]) => void }) {
  const cal = (sp: string) => z.calendar?.find((c) => c.species === sp) ?? defaultCalendar(sp);
  const set = (sp: string, patch: Partial<SpeciesCalendar>) => onChange(z.species, z.species.map((x) => (x === sp ? { ...cal(x), ...patch } : cal(x))));
  const add = (sp: string) => onChange([...z.species, sp], [...z.species.map(cal), defaultCalendar(sp)]);
  const remove = (sp: string) => { const rest = z.species.filter((x) => x !== sp); onChange(rest, rest.map(cal)); };
  const toggleDay = (c: SpeciesCalendar, d: number) => set(c.species, { days: c.days.includes(d) ? c.days.filter((x) => x !== d) : [...c.days, d] });
  const dayBtn = (on: boolean) => cx('h-8 min-w-[2.5rem] px-2 rounded-md text-[13px] border transition-colors duration-150',
    on ? 'bg-mato-700 border-mato-700 text-white' : 'bg-white border-stone-900/15 text-stone-600 hover:border-stone-900/30');
  return (
    <Card title="Espécies e calendário de caça">
      <p className="text-sm text-stone-600 mb-3 max-w-2xl">Para cada espécie, o período do ano e os dias da semana em que se caça nesta zona. Uma jornada só pode ser publicada numa data que cumpra estes valores para todas as suas espécies.</p>
      <SpeciesSearch onPick={add} exclude={z.species} className="max-w-md" label="Acrescentar espécie" placeholder="Acrescentar espécie: perdiz, tordo, javali…" />
      {z.species.length === 0 ? <p className="text-sm text-stone-500 mt-4">Ainda sem espécies. Procure acima e escolha da lista.</p> : (
        <div className="mt-4 border-y border-stone-900/[0.08] divide-y divide-stone-900/[0.06]">
          {z.species.map((sp) => {
            const c = cal(sp);
            const name = getSpecies(sp)?.label ?? sp;
            return (
              <div key={sp} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3">
                <div className="w-60 flex items-center gap-3">
                  <SpeciesSeal species={sp} />
                  <div>
                    <div className="font-medium text-stone-900">{name}</div>
                    <div className="text-xs text-stone-500">{getSpecies(sp)?.group} · {fmtDailyLimit(sp, true)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm text-stone-600">
                  <DayMonthInput label={`Início do período de ${name}`} value={c.from} onChange={(v) => set(sp, { from: v })} />
                  <span>a</span>
                  <DayMonthInput label={`Fim do período de ${name}`} value={c.to} onChange={(v) => set(sp, { to: v })} />
                </div>
                <div className="flex flex-wrap items-center gap-1" role="group" aria-label={`Dias de caça de ${name}`}>
                  {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                    <button key={d} type="button" aria-pressed={c.days.includes(d)} onClick={() => toggleDay(c, d)} className={dayBtn(c.days.includes(d))}>{cap(WEEKDAYS[d])}</button>
                  ))}
                  <button type="button" aria-pressed={c.holidays} onClick={() => set(sp, { holidays: !c.holidays })} className={cx(dayBtn(c.holidays), 'ml-1')}>Feriados</button>
                </div>
                <button type="button" aria-label={`Remover ${name}`} onClick={() => remove(sp)} className="ml-auto h-8 w-8 rounded-md flex items-center justify-center text-stone-400 hover:text-stone-800 hover:bg-stone-100 transition-colors duration-150">
                  <X aria-hidden size={16} strokeWidth={1.5} />
                </button>
              </div>
            );
          })}
        </div>
      )}
      <p className="text-xs text-stone-500 mt-3 max-w-2xl">Ao acrescentar uma espécie, o período e o limite diário vêm do calendário venatório das épocas 2024/2025 a 2026/2027 para terrenos ordenados (FENCAÇA, Portaria n.º 67/2024). 3D é o terceiro domingo de agosto; 29/02 é o último dia de fevereiro em qualquer ano. Os dias da semana propostos são uma sugestão: confirme-os no plano de gestão da zona.</p>
    </Card>
  );
}

/** Day and month typed as dd/mm (or 3D, the third Sunday of August); stored as MM-DD. */
function DayMonthInput({ value, onChange, label }: { value: string; onChange: (md: string) => void; label: string }) {
  const [text, setText] = useState(value === THIRD_SUNDAY_OF_AUGUST ? '3D' : `${value.slice(3)}/${value.slice(0, 2)}`);
  const [bad, setBad] = useState(false);
  const parse = (v: string) => {
    if (/^3\s*d$/i.test(v.trim())) return THIRD_SUNDAY_OF_AUGUST;
    const m = /^(\d{1,2})\/(\d{1,2})$/.exec(v.trim());
    const md = m ? `${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : '';
    return isValidDayMonth(md) ? md : null;
  };
  return (
    <input aria-label={label} aria-invalid={bad} value={text} placeholder="dd/mm"
      onChange={(e) => { setText(e.target.value); const md = parse(e.target.value); if (md) { setBad(false); onChange(md); } }}
      onBlur={() => setBad(!parse(text))}
      className={cx('w-[4.5rem] h-9 rounded-lg border bg-white text-center font-code text-sm tabular-nums text-stone-900 focus:outline-none focus:ring-2 focus:ring-mato-600/40',
        bad ? 'border-red-600' : 'border-stone-900/15 focus:border-mato-600')} />
  );
}

/** Search box over the ICNF register: by name ("Alenquer") or by process number ("2540"). */
function IcnfSearch({ onPick, disabled }: { onPick: (z: IcnfZone) => void; disabled?: boolean }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<IcnfZone[] | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (q.trim().length < 2) { setResults(null); return; }
    let alive = true;
    const t = setTimeout(() => {
      searchIcnfZones(q)
        .then((r) => { if (alive) { setResults(r); setErr(''); } })
        .catch(() => { if (alive) setErr('Não foi possível pesquisar no ICNF.'); });
    }, 300);
    return () => { alive = false; clearTimeout(t); };
  }, [q]);
  return (
    <div className="relative">
      <Field label="Procurar a zona no ICNF" hint="Pelo nome (ex.: Alenquer) ou pelo número de processo (ex.: 2540).">
        <Input type="search" value={q} disabled={disabled} onChange={(e) => setQ(e.target.value)} placeholder="Nome da zona ou n.º de processo" />
      </Field>
      {err && <p className="text-xs text-amber-900 mt-1">{err}</p>}
      {results && (
        <ul className="absolute z-[600] left-0 right-0 mt-1 max-h-64 overflow-auto rounded-xl border border-stone-900/10 bg-white py-1 shadow-[0_8px_24px_rgba(31,27,22,0.12)]" aria-label="Zonas encontradas">
          {results.length === 0 && <li className="px-3 py-2 text-sm text-stone-500">Nenhuma zona do ICNF com "{q.trim()}".</li>}
          {results.map((r) => (
            <li key={r.process}>
              <button type="button" className="w-full text-left px-3 py-2 text-sm hover:bg-mato-50" onClick={() => { onPick(r); setQ(''); setResults(null); }}>
                {r.name}<span className="block text-xs text-stone-500">Processo {r.process} · {r.type}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
