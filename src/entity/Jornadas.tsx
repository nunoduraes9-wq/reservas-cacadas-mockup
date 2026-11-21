import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAct } from '../store/store';
import * as E from '../domain/engine';
import { applyBp, eur, parseEur } from '../domain/money';
import { PENALTY_BP, priceBreakdown } from '../domain/pricing';
import { addDays, at, fmtDate, fmtDateTime, ymd } from '../domain/time';
import { DEFAULT_LIMITS, MODALITIES, SEASON } from '../domain/seed';
import { Button, Card, Chip, Field, Input, JornadaChip, Modal, OfflineHint, Select, Table, Tabs, Textarea, cx } from '../ui/ui';
import { speciesLabel } from '../ui/helpers';
import { calendarProblems, defaultCalendar, fmtDays, fmtPeriod } from '../domain/species';
import { H1, useScope } from './EntityApp';
import type { Criterion, Jornada } from '../domain/types';

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export function JornadasPage() {
  const { s, me, jornadas, zones } = useScope();
  const act = useAct();
  const [view, setView] = useState<'calendario' | 'lista'>('calendario');
  const [month, setMonth] = useState(() => ymd(s.now).slice(0, 7));
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const publishBlock = zones.map((z) => E.entityCanPublish(s, z)).find((c) => !c.ok);

  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const offset = (first.getDay() + 6) % 7; // Monday first
  const days = new Date(y, m, 0).getDate();
  const cells = Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, i) => {
    const d = i - offset + 1;
    return d >= 1 && d <= days ? `${month}-${String(d).padStart(2, '0')}` : null;
  });
  const shift = (n: number) => { const d = new Date(y, m - 1 + n, 1); setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`); };
  const cj = cancelId ? jornadas.find((j) => j.id === cancelId) : undefined;
  const cBookings = cj ? s.bookings.filter((b) => b.jornadaId === cj.id && E.CONFIRMED_LIKE.includes(b.status)) : [];
  const penalty = cj ? applyBp(cj.basePrice, PENALTY_BP) : 0;

  const actions = (j: Jornada) => {
    const st = E.jornadaStatus(s, j);
    const can = E.entityCanPublish(s, E.getZone(s, j.zoneId));
    return (
      <div className="flex flex-wrap gap-1">
        {j.status === 'rascunho' && <Button small disabled={!can.ok} title={can.reason} onClick={() => act((d) => E.publishJornada(d, me.id, j.id), 'Jornada publicada.')}>Publicar</Button>}
        {!['cancelada', 'concluída', 'em curso'].includes(st) && <Link to={`/e/jornadas/${j.id}/editar`}><Button small variant="secondary">Editar</Button></Link>}
        {!['cancelada', 'concluída'].includes(st) && j.status !== 'rascunho' && <Button small variant="danger" onClick={() => { setCancelId(j.id); setReason(''); }}>Cancelar</Button>}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <H1 actions={<Link to="/e/jornadas/nova"><Button>Nova jornada</Button></Link>}>Jornadas</H1>
      {publishBlock && (
        <div role="alert" className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900">
          <strong>Publicar está desativado.</strong> {publishBlock.reason} Pode preparar rascunhos entretanto.
        </div>
      )}
      <Tabs value={view} onChange={setView} tabs={[{ id: 'calendario', label: 'Calendário' }, { id: 'lista', label: 'Lista' }]} />
      {view === 'calendario' ? (
        <Card title={<span className="capitalize">{MONTHS[m - 1]} {y}</span>} actions={<div className="flex gap-1"><Button small variant="secondary" onClick={() => shift(-1)}>‹</Button><Button small variant="secondary" onClick={() => shift(1)}>›</Button></div>}>
          <div className="grid grid-cols-7 text-xs text-stone-500 mb-1">{['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((d) => <div key={d} className="px-1">{d}</div>)}</div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((d, i) => (
              <div key={i} className={cx('min-h-[96px] rounded-lg border p-1.5 text-xs', !d ? 'bg-transparent border-transparent' : d === ymd(s.now) ? 'border-mato-700 ring-1 ring-mato-700 bg-white' : 'border-stone-900/[0.08] bg-white')}>
                {d && <div className={cx('font-display text-[15px] leading-none mb-1', d === ymd(s.now) ? 'text-mato-800' : 'text-stone-500')}>{Number(d.slice(8))}</div>}
                {d && jornadas.filter((j) => j.date === d).map((j) => (
                  <Link key={j.id} to={`/e/inscritos?j=${j.id}`} className={cx('block truncate rounded-md pl-1.5 pr-1 py-0.5 mt-1 border-l-2 transition-colors duration-150', j.status === 'cancelada' ? 'border-red-600 bg-stone-50 text-stone-400 line-through' : j.status === 'rascunho' ? 'border-stone-300 bg-stone-50 text-stone-500' : 'border-mato-700 bg-mato-50 text-stone-800 hover:bg-mato-100')}
                    title={`${E.getZone(s, j.zoneId).name} — ${j.species.join(', ')}`}>
                    {j.startTime} {speciesLabel(j.species[0])} {E.occupied(s, j.id)}/{j.slots}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <Card>
          <Table head={['Data', 'Zona', 'Espécies / modalidade', 'Admissão', 'Preço base', 'Vagas', 'Estado', 'Ações']} rows={jornadas.map((j) => [
            `${fmtDate(j.date)} ${j.startTime}`, E.getZone(s, j.zoneId).name, `${j.species.map(speciesLabel).join(', ')} · ${j.modality}`,
            j.admissionMode === 'sorteio' ? <Chip key="a" tone="purple">Sorteio</Chip> : <Chip key="a" tone="blue">Imediata</Chip>,
            eur(j.basePrice), `${E.occupied(s, j.id)}/${j.slots}`, <JornadaChip key="s" st={E.jornadaStatus(s, j)} />, actions(j),
          ])} />
        </Card>
      )}
      {view === 'calendario' && (
        <Card title="Rascunhos e próximas">
          <Table head={['Data', 'Zona', 'Estado', 'Ações']} rows={jornadas.filter((j) => E.jornadaEnd(j) > s.now).map((j) => [
            `${fmtDate(j.date)} ${j.startTime}`, E.getZone(s, j.zoneId).name, <JornadaChip key="s" st={E.jornadaStatus(s, j)} />, actions(j),
          ])} />
        </Card>
      )}

      <Modal open={!!cj} title="Cancelar jornada?" onClose={() => setCancelId(null)} footer={<>
        <Button variant="secondary" onClick={() => setCancelId(null)}>Voltar</Button>
        <Button variant="danger" onClick={() => { if (act((d) => E.cancelJornada(d, me.id, cj!.id, reason), 'Jornada cancelada. Os caçadores serão reembolsados.')) setCancelId(null); }}>Cancelar jornada</Button>
      </>}>
        {cj && <>
          <p>{E.getZone(s, cj.zoneId).name} · {fmtDate(cj.date)} · {cBookings.length} reserva(s) confirmada(s).</p>
          <p className="font-medium">Será cobrada uma penalização de {eur(penalty)} por reserva (total {eur(penalty * cBookings.length)}).</p>
          <p>Cada caçador recebe o reembolso integral de {eur(priceBreakdown(cj.basePrice).hunterTotal)}.</p>
          <Field label="Motivo (opcional)"><Input value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        </>}
      </Modal>
    </div>
  );
}

const toLocalInput = (ms?: number) => (ms ? `${ymd(ms)}T${new Date(ms).toTimeString().slice(0, 5)}` : '');
const fromLocalInput = (v: string) => (v ? new Date(v).getTime() : undefined);

export function JornadaForm() {
  const { id } = useParams();
  const { s, me, allZones, zoneId } = useScope();
  const act = useAct();
  const nav = useNavigate();
  const existing = id ? s.jornadas.find((j) => j.id === id && allZones.some((z) => z.id === j.zoneId)) : undefined;
  const firstZone = allZones.find((z) => z.id === zoneId) ?? allZones[0];
  const [j, setJ] = useState<Jornada>(existing ?? {
    id: 'nova', zoneId: firstZone?.id ?? '', season: SEASON, species: [], modality: firstZone?.modalities[0] ?? 'caça de salto',
    date: addDays(ymd(s.now), 14), startTime: '08:00', endTime: '16:00', slots: 8, admissionCriteria: [{ type: 'licença_válida' }, { type: 'seguro_válido' }],
    admissionMode: 'imediata', basePrice: 10000, cancellationPolicyText: 'Cancelamento pelo caçador até ao início da jornada: reembolso de 102,5 % do preço base se a vaga for revendida; sem reembolso se não for revendida. Cancelamento pela entidade: reembolso integral.',
    limitsText: '', limits: [], status: 'rascunho',
  });
  const [priceText, setPriceText] = useState(((existing?.basePrice ?? 10000) / 100).toFixed(2).replace('.', ','));
  const centsText = (v?: number) => (v === undefined ? '' : (v / 100).toFixed(2).replace('.', ','));
  const [resText, setResText] = useState(centsText(existing?.groupPrices?.residente));
  const [socText, setSocText] = useState(centsText(existing?.groupPrices?.sócio));
  const [extras, setExtras] = useState<{ id: string; label: string; priceText: string }[]>(
    (existing?.extras ?? []).map((x) => ({ id: x.id, label: x.label, priceText: centsText(x.price) })));
  if (!firstZone) return <p>Crie primeiro uma zona.</p>;
  const zone = allZones.find((z) => z.id === j.zoneId) ?? firstZone;
  const price = parseEur(priceText);
  const pb = isNaN(price) ? null : priceBreakdown(price);
  const optPrice = (txt: string) => (txt.trim() ? parseEur(txt) : undefined);
  const resPrice = optPrice(resText);
  const socPrice = optPrice(socText);
  const extrasParsed = extras.map((x) => ({ id: x.id, label: x.label, price: parseEur(x.priceText) }));
  const pricesInvalid = isNaN(price) || Number.isNaN(resPrice) || Number.isNaN(socPrice) || extrasParsed.some((x) => isNaN(x.price));
  const addExtra = (label = '') => setExtras([...extras, { id: `x-${Date.now().toString(36)}-${extras.length}`, label, priceText: '' }]);
  const SUGGESTED_EXTRAS = ['Almoço no local', 'Cão de caça (aluguer)', 'Guia só para o caçador', 'Cartuchos', 'Transporte no terreno'];
  const can = E.entityCanPublish(s, zone);
  const calProblems = calendarProblems(zone.calendar, j.species, j.date, j.modality);
  const upd = <K extends keyof Jornada>(k: K, v: Jornada[K]) => setJ({ ...j, [k]: v });
  const hasCrit = (t: Criterion['type']) => j.admissionCriteria.some((c) => c.type === t);
  const toggleCrit = (t: Criterion['type']) => upd('admissionCriteria', hasCrit(t) ? j.admissionCriteria.filter((c) => c.type !== t) : [...j.admissionCriteria, t === 'residente_município' ? { type: t, municipality: zone.municipality } : { type: t }]);
  const toggleSpecies = (sp: string) => {
    const species = j.species.includes(sp) ? j.species.filter((x) => x !== sp) : [...j.species, sp];
    const limits = DEFAULT_LIMITS.filter((l) => species.includes(l.species));
    setJ({ ...j, species, limits, limitsText: limits.map((l) => `máx. ${l.max} ${l.species} por caçador`).join('; ') });
  };
  const save = (publish: boolean) => {
    let nid = '';
    const groupPrices = { ...(resPrice !== undefined ? { residente: resPrice } : {}), ...(socPrice !== undefined ? { sócio: socPrice } : {}) };
    const data: Jornada = { ...j, basePrice: price, groupPrices: Object.keys(groupPrices).length ? groupPrices : undefined, extras: extrasParsed.length ? extrasParsed : undefined };
    if (act((d) => { nid = E.saveJornada(d, me.id, data, publish).id; }, publish ? 'Jornada publicada.' : 'Jornada guardada.')) nav('/e/jornadas');
    void nid;
  };

  return (
    <div className="space-y-4">
      <H1>{existing ? 'Editar jornada' : 'Nova jornada'}</H1>
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <div className="grid md:grid-cols-2 gap-3">
            <Field label="Zona"><Select value={j.zoneId} onChange={(e) => upd('zoneId', e.target.value)} disabled={!!existing}>{allZones.map((z) => <option key={z.id} value={z.id}>{z.name} ({z.validationStatus})</option>)}</Select></Field>
            <Field label="Época"><Input value={j.season} onChange={(e) => upd('season', e.target.value)} /></Field>
            <div className="md:col-span-2">
              <div className="text-sm font-medium mb-1">Espécies</div>
              <div className="flex flex-wrap gap-3">{zone.species.map((sp) => <label key={sp} className="text-sm flex gap-1"><input type="checkbox" checked={j.species.includes(sp)} onChange={() => toggleSpecies(sp)} />{speciesLabel(sp)}</label>)}</div>
              {j.species.length > 0 && (
                <ul className="mt-2 text-xs text-stone-600 space-y-0.5" aria-label="Calendário de caça das espécies escolhidas">
                  {j.species.map((sp) => { const c = zone.calendar?.find((x) => x.species === sp) ?? defaultCalendar(sp); return <li key={sp}>{speciesLabel(sp)}: {fmtPeriod(c)} · {fmtDays(c)}</li>; })}
                </ul>
              )}
            </div>
            <Field label="Modalidade"><Select value={j.modality} onChange={(e) => upd('modality', e.target.value)}>{MODALITIES.map((m) => <option key={m}>{m}</option>)}</Select></Field>
            <Field label="Data" error={calProblems.length ? calProblems.join(' ') : undefined}><Input type="date" value={j.date} onChange={(e) => upd('date', e.target.value)} /></Field>
            <Field label="Início"><Input type="time" value={j.startTime} onChange={(e) => upd('startTime', e.target.value)} /></Field>
            <Field label="Fim"><Input type="time" value={j.endTime} onChange={(e) => upd('endTime', e.target.value)} /></Field>
            <Field label="Vagas"><Input type="number" min={1} value={j.slots} onChange={(e) => upd('slots', Number(e.target.value))} /></Field>
            <Field label="Preço por caçador (€)" hint="Público geral. Preços para residentes e sócios e extras mais abaixo." error={isNaN(price) ? 'Valor inválido' : undefined}><Input inputMode="decimal" value={priceText} onChange={(e) => setPriceText(e.target.value)} /></Field>
            <Field label="Modo de admissão"><Select value={j.admissionMode} onChange={(e) => upd('admissionMode', e.target.value as Jornada['admissionMode'])}><option value="imediata">Reserva imediata</option><option value="sorteio">Sorteio</option></Select></Field>
            <div>
              <div className="text-sm font-medium mb-1">Critérios de admissão</div>
              <label className="text-sm flex gap-1 text-stone-500"><input type="checkbox" checked disabled />Licença e seguro válidos (sempre obrigatórios)</label>
              {([['residente_município', `Residentes em ${zone.municipality} (prioritário)`], ['sócio_entidade', 'Sócios da entidade (prioritário)']] as const).map(([t, l]) => (
                <label key={t} className="text-sm flex gap-1"><input type="checkbox" checked={hasCrit(t)} onChange={() => toggleCrit(t)} />{l}</label>
              ))}
            </div>
            {j.admissionMode === 'sorteio' && <>
              <Field label="Candidaturas até"><Input type="datetime-local" value={toLocalInput(j.applicationDeadline)} onChange={(e) => upd('applicationDeadline', fromLocalInput(e.target.value))} /></Field>
              <Field label="Data do sorteio"><Input type="datetime-local" value={toLocalInput(j.lotteryAt)} onChange={(e) => upd('lotteryAt', fromLocalInput(e.target.value))} /></Field>
            </>}
            <Field label="Condições de cancelamento"><Textarea rows={3} value={j.cancellationPolicyText} onChange={(e) => upd('cancellationPolicyText', e.target.value)} /></Field>
            <Field label="Limites"><Textarea rows={3} value={j.limitsText} onChange={(e) => upd('limitsText', e.target.value)} /></Field>
          </div>
          <div className="mt-6 pt-5 border-t border-stone-900/[0.08]">
            <h2 className="text-[15px] font-medium text-stone-900">Preços próprios e extras</h2>
            <p className="text-xs text-stone-500 mt-0.5 mb-3">Deixe em branco para cobrar o mesmo a todos. Quem tem direito a mais de um preço paga o mais baixo.</p>
            <div className="grid md:grid-cols-2 gap-3">
              <Field label={`Residentes em ${zone.municipality} (€)`} error={Number.isNaN(resPrice) ? 'Valor inválido' : undefined}><Input inputMode="decimal" value={resText} onChange={(e) => setResText(e.target.value)} placeholder="Igual ao geral" /></Field>
              <Field label="Sócios da entidade (€)" error={Number.isNaN(socPrice) ? 'Valor inválido' : undefined}><Input inputMode="decimal" value={socText} onChange={(e) => setSocText(e.target.value)} placeholder="Igual ao geral" /></Field>
            </div>
            <div className="text-sm font-medium mt-4 mb-1">Extras opcionais (por pessoa)</div>
            <p className="text-xs text-stone-500 mb-2">O caçador escolhe-os ao reservar e paga-os com a jornada. Não há alojamento.</p>
            <ul className="space-y-2">
              {extras.map((x, i) => (
                <li key={x.id} className="flex gap-2 items-start">
                  <Input aria-label="Nome do extra" value={x.label} onChange={(e) => setExtras(extras.map((y, k) => (k === i ? { ...y, label: e.target.value } : y)))} placeholder="Ex.: almoço no local" />
                  <Input aria-label="Preço do extra em euros" inputMode="decimal" className="!w-28" value={x.priceText} onChange={(e) => setExtras(extras.map((y, k) => (k === i ? { ...y, priceText: e.target.value } : y)))} placeholder="€" />
                  <Button small variant="ghost" onClick={() => setExtras(extras.filter((_, k) => k !== i))} aria-label={`Remover ${x.label || 'extra'}`}>Remover</Button>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {SUGGESTED_EXTRAS.filter((l) => !extras.some((x) => x.label === l)).map((l) => (
                <button key={l} type="button" onClick={() => addExtra(l)} className="h-8 px-3 rounded-full border border-stone-900/10 bg-white text-sm text-stone-700 hover:border-stone-900/25">+ {l}</button>
              ))}
              <button type="button" onClick={() => addExtra()} className="h-8 px-3 rounded-full border border-dashed border-stone-900/20 text-sm text-stone-600 hover:border-stone-900/40">+ Outro</button>
            </div>
          </div>
        </Card>
        <div className="space-y-4">
          <Card title="Cálculo">
            {pb ? (
              <table className="w-full text-sm"><tbody>
                <tr><td>Preço base</td><td className="text-right">{eur(pb.base)}</td></tr>
                <tr><td>O caçador paga</td><td className="text-right font-medium">{eur(pb.hunterTotal)}</td></tr>
                <tr><td>A entidade recebe</td><td className="text-right font-medium">{eur(pb.entityNet)}</td></tr>
                <tr className="text-stone-500"><td>Plataforma (5% + 5%)</td><td className="text-right">{eur(pb.platformGross)}</td></tr>
                <tr className="text-stone-500"><td>Por {j.slots} vagas, a entidade recebe</td><td className="text-right">{eur(pb.entityNet * (j.slots || 0))}</td></tr>
                {resPrice !== undefined && !Number.isNaN(resPrice) && <tr className="text-stone-500"><td>Residente paga</td><td className="text-right">{eur(priceBreakdown(resPrice).hunterTotal)}</td></tr>}
                {socPrice !== undefined && !Number.isNaN(socPrice) && <tr className="text-stone-500"><td>Sócio paga</td><td className="text-right">{eur(priceBreakdown(socPrice).hunterTotal)}</td></tr>}
              </tbody></table>
            ) : <p className="text-sm text-stone-500">Indique o preço base.</p>}
          </Card>
          <Card>
            {!can.ok && <p className="text-sm text-amber-900 bg-amber-50 rounded p-2 mb-2" role="alert">Pendente de validação: {can.reason}</p>}
            <div className="flex flex-col gap-2">
              {calProblems.length > 0 && <p className="text-sm text-amber-900 bg-amber-50 rounded p-2" role="alert">A data escolhida não cumpre o calendário de caça da zona. {existing?.status === 'publicada' ? 'Escolha outra data para guardar.' : 'Pode guardar como rascunho, mas não publicar.'}</p>}
              {!s.online && <OfflineHint what="Guardar e publicar" />}
              <Button disabled={!can.ok || pricesInvalid || calProblems.length > 0 || !s.online} onClick={() => save(true)}>Publicar</Button>
              {(!existing || existing.status === 'rascunho') && <Button variant="secondary" disabled={pricesInvalid || !s.online} onClick={() => save(false)}>Guardar rascunho</Button>}
              {existing && existing.status === 'publicada' && <Button variant="secondary" disabled={calProblems.length > 0 || pricesInvalid || !s.online} onClick={() => save(false)}>Guardar alterações</Button>}
              <Link to="/e/jornadas"><Button variant="ghost" className="w-full">Voltar</Button></Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
