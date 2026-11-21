// State transitions for the whole mockup. Every function here MUTATES the state it receives
// (the store passes in a fresh clone) and throws an Error with a pt-PT message when a rule is broken.
import { HOLD_CONFIG, holdDeadline, lotteryHoldDeadline, transferAvailable } from './holds';
import { applyBp } from './money';
import { PENALTY_BP, priceBreakdown } from './pricing';
import { rng, runLottery } from './lottery';
import { correctDeclaration, validateDeclaration, validateDeclarationInput, cleanEntries, DECLARATION_DEADLINE_HOURS } from './harvest';
import { addDays, at, fmtDate, HOUR, ymd } from './time';
import { calendarProblems, defaultCalendar, isValidDayMonth, speciesLabel } from './species';
import type {
  AppState, Application, AuditEntry, Booking, Criterion, Doc, Extra, HarvestEntry, Jornada, LatLng, LedgerEntry,
  LedgerType, PaymentMethod, PriorityGroup, Zone, Complaint, ManagingEntity,
} from './types';

export const SYSTEM = 'sistema';

// ───────────────────────── helpers ─────────────────────────

export function nextId(s: AppState, prefix: string): string {
  s.seq += 1;
  return `${prefix}${s.seq}`;
}

const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export function newBookingCode(s: AppState): string {
  const r = rng(s.seq * 7919 + 17);
  for (;;) {
    let c = 'JR-';
    for (let i = 0; i < 5; i++) c += CODE_ALPHABET[Math.floor(r() * CODE_ALPHABET.length)];
    if (!s.bookings.some((b) => b.code === c)) return c;
  }
}

export function audit(s: AppState, actor: string, action: string, targetType: string, targetId: string, before?: unknown, after?: unknown, note?: string) {
  const e: AuditEntry = { id: nextId(s, 'au'), at: s.now, actorUserId: actor, action, targetType, targetId };
  if (before !== undefined) e.before = before;
  if (after !== undefined) e.after = after;
  if (note) e.note = note;
  s.audit.push(e);
}

function ledger(s: AppState, bookingId: string, type: LedgerType, amount: number, party: LedgerEntry['party'], note?: string) {
  s.ledger.push({ id: nextId(s, 'lg'), bookingId, type, amount, party, at: s.now, ...(note ? { note } : {}) });
}

function fail(msg: string): never {
  throw new Error(msg);
}

/** Ações que falam com o servidor. Sem rede só a declaração de abates fica guardada para enviar depois. */
function requireOnline(s: AppState) {
  if (!s.online) fail('Sem rede. Esta ação precisa de internet: tente outra vez quando tiver rede.');
}

// ───────────────────────── selectors ─────────────────────────

export const jornadaStart = (j: Jornada) => at(j.date, j.startTime);
export const jornadaEnd = (j: Jornada) => at(j.date, j.endTime);
export const getJornada = (s: AppState, id: string) => s.jornadas.find((j) => j.id === id) ?? fail('Jornada não encontrada.');
export const getZone = (s: AppState, id: string) => s.zones.find((z) => z.id === id) ?? fail('Zona não encontrada.');
export const getEntity = (s: AppState, id: string) => s.entities.find((e) => e.id === id) ?? fail('Entidade não encontrada.');
export const getBooking = (s: AppState, id: string) => s.bookings.find((b) => b.id === id) ?? fail('Reserva não encontrada.');
export const getUser = (s: AppState, id: string) => s.users.find((u) => u.id === id);
export const userName = (s: AppState, id: string) => (id === SYSTEM ? 'Sistema' : getUser(s, id)?.name ?? id);
export const profileOf = (s: AppState, userId: string) => s.hunterProfiles.find((p) => p.userId === userId);
export const zoneOfJornada = (s: AppState, j: Jornada) => getZone(s, j.zoneId);
export const entityOfJornada = (s: AppState, j: Jornada) => getEntity(s, zoneOfJornada(s, j).entityId);

export const OCCUPYING: Booking['status'][] = ['pendente_pagamento', 'confirmada', 'presente', 'declarada', 'validada', 'ausente'];
export const CONFIRMED_LIKE: Booking['status'][] = ['confirmada', 'presente', 'declarada', 'validada', 'ausente'];

export function occupied(s: AppState, jornadaId: string): number {
  return s.bookings.filter((b) => b.jornadaId === jornadaId && OCCUPYING.includes(b.status)).length;
}
export function freeSlots(s: AppState, j: Jornada): number {
  return Math.max(0, j.slots - occupied(s, j.id));
}
export function pendingResales(s: AppState, jornadaId: string): Booking[] {
  return s.bookings
    .filter((b) => b.jornadaId === jornadaId && b.status === 'cancelada_pelo_caçador' && b.resaleStatus === 'aguarda_revenda')
    .sort((a, b) => a.cancelledAt! - b.cancelledAt!);
}
export function resaleSlots(s: AppState, j: Jornada): number {
  return Math.min(freeSlots(s, j), pendingResales(s, j.id).length);
}

export type JornadaDisplayStatus =
  | 'rascunho' | 'publicada' | 'inscrições fechadas' | 'sorteio realizado' | 'completa' | 'em curso' | 'concluída' | 'cancelada';

export function jornadaStatus(s: AppState, j: Jornada): JornadaDisplayStatus {
  if (j.status === 'cancelada') return 'cancelada';
  if (j.status === 'rascunho') return 'rascunho';
  if (s.now >= jornadaEnd(j)) return 'concluída';
  if (s.now >= jornadaStart(j)) return 'em curso';
  if (freeSlots(s, j) === 0) return 'completa';
  if (j.admissionMode === 'sorteio') {
    if (j.lotteryDrawnAt) return 'sorteio realizado';
    if (j.applicationDeadline && s.now >= j.applicationDeadline) return 'inscrições fechadas';
  }
  return 'publicada';
}

export function entityCanPublish(s: AppState, zone: Zone): { ok: boolean; reason?: string } {
  const e = getEntity(s, zone.entityId);
  if (e.suspended) return { ok: false, reason: 'A entidade está suspensa pela administração.' };
  if (e.verificationStatus !== 'verificada') return { ok: false, reason: 'A entidade ainda não foi verificada pela administração da plataforma.' };
  if (zone.validationStatus !== 'validada') return { ok: false, reason: `A zona ${zone.name} ainda não foi validada pela administração.` };
  return { ok: true };
}

/** Visible to hunters at all (published, from a verified, non-suspended entity and validated zone). */
export function isPubliclyVisible(s: AppState, j: Jornada): boolean {
  if (j.status !== 'publicada') return false;
  const z = zoneOfJornada(s, j);
  return entityCanPublish(s, z).ok;
}

/** Listed in hunter search: visible, not started, and free slots (immediate) or open applications (lottery). */
export function isListed(s: AppState, j: Jornada): boolean {
  if (!isPubliclyVisible(s, j)) return false;
  if (s.now >= jornadaStart(j)) return false;
  if (j.admissionMode === 'sorteio') return !j.lotteryDrawnAt && !!j.applicationDeadline && s.now < j.applicationDeadline;
  return freeSlots(s, j) > 0;
}

export function priorityGroupFor(s: AppState, hunterId: string, j: Jornada): PriorityGroup {
  const p = profileOf(s, hunterId);
  const z = zoneOfJornada(s, j);
  if (!p) return 'geral';
  const res = j.admissionCriteria.find((c) => c.type === 'residente_município');
  if (res && p.municipalityOfResidence === (res.municipality ?? z.municipality)) return 'residente';
  if (j.admissionCriteria.some((c) => c.type === 'sócio_entidade') && p.associationMemberOf.includes(z.entityId)) return 'sócio';
  return 'geral';
}

export interface AdmissionRow {
  criterion: Criterion['type'];
  label: string;
  ok: boolean;
  hard: boolean;
  detail: string;
  docType?: Doc['type'];
}

/** Licença e seguro são sempre obrigatórios, mesmo que a jornada não os peça nos critérios. */
const ALWAYS: Criterion[] = [{ type: 'licença_válida' }, { type: 'seguro_válido' }];

export function admissionCheck(s: AppState, hunterId: string, j: Jornada): { rows: AdmissionRow[]; ok: boolean; group: PriorityGroup } {
  const p = profileOf(s, hunterId);
  const z = zoneOfJornada(s, j);
  const criteria = [...ALWAYS, ...j.admissionCriteria.filter((c) => !ALWAYS.some((a) => a.type === c.type))];
  const rows: AdmissionRow[] = criteria.map((c) => {
    switch (c.type) {
      case 'licença_válida': {
        const ok = !!p && p.licenceValidUntil >= j.date;
        return { criterion: c.type, label: 'Licença de caça válida na data da jornada', ok, hard: true, docType: 'licença',
          detail: !p ? 'Sem licença registada' : ok ? `Válida até ${fmtDate(p.licenceValidUntil)}` : `Licença expirada em ${fmtDate(p.licenceValidUntil)}` };
      }
      case 'seguro_válido': {
        const ok = !!p && p.insuranceValidUntil >= j.date;
        return { criterion: c.type, label: 'Seguro de responsabilidade civil válido', ok, hard: true, docType: 'seguro',
          detail: !p ? 'Sem seguro registado' : ok ? `Válido até ${fmtDate(p.insuranceValidUntil)}` : `Seguro expirado em ${fmtDate(p.insuranceValidUntil)}` };
      }
      case 'residente_município': {
        const m = c.municipality ?? z.municipality;
        const ok = !!p && p.municipalityOfResidence === m;
        return { criterion: c.type, label: `Residente no município de ${m} (grupo prioritário)`, ok, hard: false,
          detail: ok ? 'Pertence ao grupo prioritário' : 'Não reside no município — grupo geral' };
      }
      case 'sócio_entidade': {
        const ok = !!p && p.associationMemberOf.includes(z.entityId);
        return { criterion: c.type, label: 'Sócio da entidade gestora (grupo prioritário)', ok, hard: false,
          detail: ok ? 'Pertence ao grupo prioritário' : 'Não é sócio — grupo geral' };
      }
    }
  });
  return { rows, ok: rows.every((r) => !r.hard || r.ok), group: priorityGroupFor(s, hunterId, j) };
}

// ───────────────────────── prices ─────────────────────────

/** Preço da jornada para este caçador: o mais baixo a que tem direito (residente, sócio ou geral). */
export function jornadaPriceFor(s: AppState, hunterId: string, j: Jornada): number {
  const p = profileOf(s, hunterId);
  const z = zoneOfJornada(s, j);
  const prices = [j.basePrice];
  if (p && j.groupPrices?.residente !== undefined && p.municipalityOfResidence === z.municipality) prices.push(j.groupPrices.residente);
  if (p && j.groupPrices?.sócio !== undefined && p.associationMemberOf.includes(z.entityId)) prices.push(j.groupPrices.sócio);
  return Math.min(...prices);
}

export function lowestPrice(j: Jornada): number {
  return Math.min(j.basePrice, ...Object.values(j.groupPrices ?? {}).filter((v): v is number => v !== undefined));
}

function pickExtras(j: Jornada, ids: string[] = []): Extra[] {
  return ids.map((id) => j.extras?.find((x) => x.id === id) ?? fail('Esse extra já não está disponível nesta jornada.'));
}

// ───────────────────────── friends ─────────────────────────

export const normPhone = (tel: string) => tel.replace(/\D/g, '').replace(/^(00)?351(?=9\d{8}$)/, '');
export const friendsOf = (s: AppState, userId: string) => (profileOf(s, userId)?.friends ?? []).filter((id) => getUser(s, id));

/**
 * Compara os números dos contactos do telemóvel com os dos caçadores registados e junta os que
 * encontrar aos amigos. Os contactos que não usam a app não são guardados.
 */
export function syncContacts(s: AppState, actor: string, userId: string, contacts: { name: string; tel: string }[]) {
  requireOnline(s);
  const p = profileOf(s, userId) ?? fail('Perfil não encontrado.');
  const friends = new Set(p.friends ?? []);
  const added: string[] = [];
  const already: string[] = [];
  let notOnApp = 0;
  const own = normPhone(getUser(s, userId)?.phone ?? '');
  for (const c of contacts) {
    const tel = normPhone(c.tel);
    if (tel === own) continue; // o próprio número
    const u = s.users.find((x) => x.role === 'hunter' && x.id !== userId && normPhone(x.phone) === tel);
    if (!u) notOnApp += 1;
    else if (friends.has(u.id)) already.push(u.id);
    else { friends.add(u.id); added.push(u.id); }
  }
  p.friends = [...friends];
  audit(s, actor, 'amigos.sincronizados', 'perfil', userId, undefined, { added: added.length, contacts: contacts.length });
  return { added, already, notOnApp };
}

export function removeFriend(s: AppState, actor: string, userId: string, friendId: string) {
  const p = profileOf(s, userId) ?? fail('Perfil não encontrado.');
  p.friends = (p.friends ?? []).filter((x) => x !== friendId);
  audit(s, actor, 'amigos.removido', 'perfil', userId, undefined, { friendId });
}

export function activeBookingFor(s: AppState, hunterId: string, jornadaId: string): Booking | undefined {
  return s.bookings.find((b) => b.hunterId === hunterId && b.jornadaId === jornadaId && OCCUPYING.includes(b.status));
}

/** A hunter sees the exact location of a zone only with a confirmed booking there (§3). */
export function canSeeExactLocation(s: AppState, userId: string, zoneId: string): boolean {
  const u = getUser(s, userId);
  if (!u) return false;
  if (u.role === 'admin') return true;
  if (u.role === 'entity') return getZone(s, zoneId).entityId === u.entityId;
  return s.bookings.some((b) => b.hunterId === userId && CONFIRMED_LIKE.includes(b.status) && getJornada(s, b.jornadaId).zoneId === zoneId);
}

// ───────────────────────── bookings and payments ─────────────────────────

function newPayment(s: AppState, b: Booking, method: PaymentMethod, phone?: string) {
  const p = {
    id: nextId(s, 'pg'),
    bookingId: b.id,
    method,
    amount: b.totalPaid,
    reference: method === 'transferência' ? `${b.code}-T` : `${b.code}-M`,
    status: 'pendente' as const,
    createdAt: s.now,
    ...(method === 'mbway' ? { phone, autoConfirmAt: s.now + HOLD_CONFIG.mbwayAutoConfirmSeconds * 1000 } : {}),
  };
  s.payments.push(p);
  return p;
}

export function paymentOptions(s: AppState, j: Jornada) {
  return { mbway: s.now < jornadaStart(j), transferência: transferAvailable(s.now, jornadaStart(j)) };
}

/** Immediate booking: creates a booking in pendente_pagamento with a payment request and a slot hold. */
export function createBooking(s: AppState, actor: string, hunterId: string, jornadaId: string, method: PaymentMethod, phone?: string,
  opts: { extras?: string[]; groupId?: string } = {}): Booking {
  requireOnline(s);
  const j = getJornada(s, jornadaId);
  const forFriend = actor !== hunterId && getUser(s, actor)?.role === 'hunter';
  if (forFriend && !friendsOf(s, actor).includes(hunterId)) fail('Só pode reservar para caçadores que estão nos seus amigos.');
  if (!isPubliclyVisible(s, j)) fail('Esta jornada não está disponível para reserva.');
  if (j.admissionMode !== 'imediata') fail('Esta jornada funciona por sorteio: candidate-se.');
  if (activeBookingFor(s, hunterId, jornadaId)) fail('Já tem uma reserva ativa nesta jornada.');
  if (freeSlots(s, j) <= 0) fail('Não há vagas disponíveis.');
  const adm = admissionCheck(s, hunterId, j);
  if (!adm.ok) fail('Não cumpre os critérios de admissão obrigatórios.');
  if (method === 'mbway' && !/^9\d{8}$/.test((phone ?? '').replace(/\s/g, ''))) fail('Indique um número de telemóvel válido (9 dígitos, começa por 9).');
  const hold = holdDeadline(method, s.now, jornadaStart(j));
  if (hold === null) fail(method === 'transferência' ? 'A transferência bancária já não está disponível para esta jornada (menos de 24 h para o início).' : 'A jornada já começou.');
  const jornadaPrice = jornadaPriceFor(s, hunterId, j);
  const extras = pickExtras(j, opts.extras);
  const base = jornadaPrice + extras.reduce((n, x) => n + x.price, 0);
  const pb = priceBreakdown(base);
  const b: Booking = {
    id: nextId(s, 'bk'), code: newBookingCode(s), jornadaId, hunterId,
    basePrice: base, hunterFee: pb.hunterFee, totalPaid: pb.hunterTotal,
    status: 'pendente_pagamento', paymentMethod: method, holdExpiresAt: hold, createdAt: s.now, jornadaPrice,
    ...(extras.length ? { extras } : {}), ...(forFriend ? { bookedBy: actor } : {}), ...(opts.groupId ? { groupId: opts.groupId } : {}),
  };
  s.bookings.push(b);
  const p = newPayment(s, b, method, phone);
  audit(s, actor, 'reserva.criada', 'reserva', b.id, undefined, { status: b.status, code: b.code, holdExpiresAt: hold });
  audit(s, actor, 'pagamento.pedido', 'pagamento', p.id, undefined, { method, amount: p.amount, reference: p.reference });
  return b;
}

/**
 * Reserva para várias pessoas de uma vez (o próprio e amigos). Verifica tudo antes de criar a
 * primeira reserva, para não ficar meio grupo reservado.
 */
export function createGroupBooking(s: AppState, actor: string, jornadaId: string, people: { hunterId: string; extras?: string[] }[], method: PaymentMethod, phone?: string): Booking[] {
  requireOnline(s);
  const j = getJornada(s, jornadaId);
  if (!people.length) fail('Escolha pelo menos um caçador.');
  if (new Set(people.map((x) => x.hunterId)).size !== people.length) fail('O mesmo caçador está repetido.');
  const free = freeSlots(s, j);
  if (people.length > free) fail(`Só há ${free} ${free === 1 ? 'vaga livre' : 'vagas livres'} para ${people.length} caçadores.`);
  for (const x of people) {
    const name = userName(s, x.hunterId);
    if (x.hunterId !== actor && !friendsOf(s, actor).includes(x.hunterId)) fail(`${name} não está nos seus amigos.`);
    if (activeBookingFor(s, x.hunterId, j.id)) fail(`${name} já tem reserva nesta jornada.`);
    const adm = admissionCheck(s, x.hunterId, j);
    if (!adm.ok) fail(`${name} não pode ser inscrito: ${adm.rows.filter((r) => r.hard && !r.ok).map((r) => r.detail.toLowerCase()).join('; ')}.`);
  }
  const groupId = people.length > 1 ? nextId(s, 'gr') : undefined;
  return people.map((x) => createBooking(s, actor, x.hunterId, j.id, method, phone, { extras: x.extras, groupId }));
}

/** Reservas pagas em conjunto com esta (ela própria incluída). */
export const groupOf = (s: AppState, b: Booking) => (b.groupId ? s.bookings.filter((x) => x.groupId === b.groupId) : [b]);

/** Start (or restart) payment for an existing pending booking, e.g. one offered by a lottery. */
export function startPayment(s: AppState, actor: string, bookingId: string, method: PaymentMethod, phone?: string) {
  requireOnline(s);
  const b = getBooking(s, bookingId);
  const adm = admissionCheck(s, b.hunterId, getJornada(s, b.jornadaId));
  if (!adm.ok) fail('Antes de pagar, atualize a licença ou o seguro: um deles não é válido na data da jornada.');
  if (b.status !== 'pendente_pagamento') fail('Esta reserva não está a aguardar pagamento.');
  const j = getJornada(s, b.jornadaId);
  if (method === 'mbway' && !/^9\d{8}$/.test((phone ?? '').replace(/\s/g, ''))) fail('Indique um número de telemóvel válido (9 dígitos, começa por 9).');
  if (method === 'transferência' && !transferAvailable(s.now, jornadaStart(j))) fail('A transferência bancária já não está disponível para esta jornada.');
  for (const p of s.payments) if (p.bookingId === b.id && p.status === 'pendente') p.status = 'expirado';
  b.paymentMethod = method;
  const p = newPayment(s, b, method, phone);
  audit(s, actor, 'pagamento.pedido', 'pagamento', p.id, undefined, { method, amount: p.amount, reference: p.reference });
  return p;
}

export function confirmPayment(s: AppState, actor: string, paymentId: string) {
  const p = s.payments.find((x) => x.id === paymentId) ?? fail('Pagamento não encontrado.');
  if (p.status !== 'pendente') fail('Este pagamento já não está pendente.');
  const b = getBooking(s, p.bookingId);
  if (b.status !== 'pendente_pagamento') fail('A reserva já não aguarda pagamento.');
  if (s.now >= b.holdExpiresAt) fail('O prazo de pagamento já expirou.');
  p.status = 'confirmado';
  p.confirmedAt = s.now;
  b.status = 'confirmada';
  b.confirmedAt = s.now;
  b.paymentMethod = p.method;
  const pb = priceBreakdown(b.basePrice);
  ledger(s, b.id, 'pagamento', b.totalPaid, 'caçador');
  ledger(s, b.id, 'comissão_caçador', pb.hunterFee, 'plataforma');
  ledger(s, b.id, 'comissão_entidade', pb.entityCommission, 'plataforma');
  ledger(s, b.id, 'valor_entidade', pb.entityNet, 'entidade');
  audit(s, actor, 'pagamento.confirmado', 'pagamento', p.id, { status: 'pendente' }, { status: 'confirmado' });
  audit(s, actor, 'reserva.confirmada', 'reserva', b.id, { status: 'pendente_pagamento' }, { status: 'confirmada' });
  matchResale(s, b);
}

export function confirmTransferByReference(s: AppState, actor: string, reference: string) {
  const p = s.payments.find((x) => x.reference.toUpperCase() === reference.trim().toUpperCase() && x.status === 'pendente');
  if (!p) fail(`Não existe transferência pendente com a referência ${reference}.`);
  confirmPayment(s, actor, p.id);
}

/** FIFO resale (§5.4): a booking confirmed after a hunter cancellation fills the oldest pending resale slot. */
function matchResale(s: AppState, nb: Booking) {
  const original = pendingResales(s, nb.jornadaId).find((c) => c.cancelledAt! <= nb.createdAt);
  if (!original) return;
  original.resaleStatus = 'revendida';
  original.resoldToBookingId = nb.id;
  nb.resaleOfBookingId = original.id;
  const pb = priceBreakdown(original.basePrice);
  const retention = applyBp(original.basePrice, PENALTY_BP);
  const refund = original.totalPaid - retention;
  ledger(s, original.id, 'valor_entidade', -pb.entityNet, 'entidade', 'Comissão/valor da entidade anulado: vaga revendida');
  ledger(s, original.id, 'comissão_entidade', -pb.entityCommission, 'plataforma', 'Comissão da entidade anulada (revenda)');
  ledger(s, original.id, 'comissão_caçador', -pb.hunterFee, 'plataforma', 'Taxa do caçador convertida em retenção');
  ledger(s, original.id, 'retenção_plataforma', retention, 'plataforma', 'Retenção de 2,5 % na revenda');
  ledger(s, original.id, 'reembolso', refund, 'caçador', `Reembolso por revenda a ${nb.code}`);
  audit(s, SYSTEM, 'reserva.revendida', 'reserva', original.id, { resaleStatus: 'aguarda_revenda' }, { resaleStatus: 'revendida', resoldTo: nb.code, refund });
}

export function cancelByHunter(s: AppState, actor: string, bookingId: string) {
  requireOnline(s);
  const b = getBooking(s, bookingId);
  const j = getJornada(s, b.jornadaId);
  if (b.status === 'pendente_pagamento') {
    // Not paid yet: just release the slot.
    b.status = 'expirada';
    b.cancelledAt = s.now;
    b.cancelledBy = actor;
    for (const p of s.payments) if (p.bookingId === b.id && p.status === 'pendente') p.status = 'expirado';
    audit(s, actor, 'reserva.desistência_antes_pagamento', 'reserva', b.id, { status: 'pendente_pagamento' }, { status: 'expirada' });
    offerToReserve(s, j);
    return;
  }
  if (b.status !== 'confirmada') fail('Só é possível cancelar reservas confirmadas.');
  if (s.now >= jornadaStart(j)) fail('A jornada já começou: já não é possível cancelar.');
  b.status = 'cancelada_pelo_caçador';
  b.cancelledAt = s.now;
  b.cancelledBy = actor;
  b.resaleStatus = 'aguarda_revenda';
  audit(s, actor, 'reserva.cancelada_pelo_caçador', 'reserva', b.id, { status: 'confirmada' }, { status: 'cancelada_pelo_caçador', resaleStatus: 'aguarda_revenda' });
  offerToReserve(s, j);
}

export function cancelJornada(s: AppState, actor: string, jornadaId: string, reason = '') {
  requireOnline(s);
  const j = getJornada(s, jornadaId);
  if (j.status === 'cancelada') fail('A jornada já está cancelada.');
  if (s.now >= jornadaEnd(j)) fail('Não é possível cancelar uma jornada concluída.');
  const before = j.status;
  j.status = 'cancelada';
  j.cancelledAt = s.now;
  for (const b of s.bookings.filter((x) => x.jornadaId === j.id)) {
    if (b.status === 'pendente_pagamento') {
      b.status = 'cancelada_pela_entidade';
      b.cancelledAt = s.now;
      b.cancelledBy = actor;
      for (const p of s.payments) if (p.bookingId === b.id && p.status === 'pendente') p.status = 'expirado';
      audit(s, actor, 'reserva.cancelada_pela_entidade', 'reserva', b.id, { status: 'pendente_pagamento' }, { status: b.status });
    } else if (CONFIRMED_LIKE.includes(b.status)) {
      const prev = b.status;
      b.status = 'cancelada_pela_entidade';
      b.cancelledAt = s.now;
      b.cancelledBy = actor;
      const pb = priceBreakdown(b.basePrice);
      const penalty = applyBp(b.basePrice, PENALTY_BP);
      ledger(s, b.id, 'reembolso', b.totalPaid, 'caçador', 'Reembolso integral: jornada cancelada pela entidade');
      ledger(s, b.id, 'valor_entidade', -pb.entityNet, 'entidade', 'Valor anulado: jornada cancelada');
      ledger(s, b.id, 'comissão_entidade', -pb.entityCommission, 'plataforma', 'Comissão anulada: jornada cancelada');
      ledger(s, b.id, 'comissão_caçador', -pb.hunterFee, 'plataforma', 'Taxa devolvida ao caçador');
      ledger(s, b.id, 'penalização_entidade', penalty, 'entidade', 'Penalização de 2,5 % por cancelamento da entidade');
      audit(s, actor, 'reserva.cancelada_pela_entidade', 'reserva', b.id, { status: prev }, { status: b.status, refund: b.totalPaid, penalty });
    } else if (b.status === 'cancelada_pelo_caçador' && b.resaleStatus === 'aguarda_revenda') {
      b.resaleStatus = 'não_revendida';
      audit(s, SYSTEM, 'reserva.liquidada_sem_revenda', 'reserva', b.id, { resaleStatus: 'aguarda_revenda' }, { resaleStatus: 'não_revendida' }, 'Jornada cancelada pela entidade');
    }
  }
  for (const a of s.applications.filter((x) => x.jornadaId === j.id && x.status === 'submetida')) a.status = 'expirada';
  audit(s, actor, 'jornada.cancelada', 'jornada', j.id, { status: before }, { status: 'cancelada' }, reason || undefined);
}

// ───────────────────────── lottery ─────────────────────────

export function applyToLottery(s: AppState, actor: string, hunterId: string, jornadaId: string): Application {
  requireOnline(s);
  const j = getJornada(s, jornadaId);
  if (j.admissionMode !== 'sorteio') fail('Esta jornada não tem sorteio.');
  if (!isPubliclyVisible(s, j)) fail('Jornada indisponível.');
  if (!j.applicationDeadline || s.now >= j.applicationDeadline) fail('O prazo de candidatura já terminou.');
  if (s.applications.some((a) => a.jornadaId === jornadaId && a.hunterId === hunterId && a.status !== 'expirada')) fail('Já se candidatou a esta jornada.');
  const adm = admissionCheck(s, hunterId, j);
  if (!adm.ok) fail('Não cumpre os critérios de admissão obrigatórios.');
  const a: Application = { id: nextId(s, 'ap'), jornadaId, hunterId, priorityGroup: adm.group, status: 'submetida', createdAt: s.now };
  s.applications.push(a);
  audit(s, actor, 'candidatura.submetida', 'candidatura', a.id, undefined, { jornadaId, priorityGroup: a.priorityGroup });
  return a;
}

function offerBooking(s: AppState, j: Jornada, a: Application): Booking {
  const price = jornadaPriceFor(s, a.hunterId, j);
  const pb = priceBreakdown(price);
  const b: Booking = {
    id: nextId(s, 'bk'), code: newBookingCode(s), jornadaId: j.id, hunterId: a.hunterId, jornadaPrice: price,
    basePrice: price, hunterFee: pb.hunterFee, totalPaid: pb.hunterTotal, status: 'pendente_pagamento',
    holdExpiresAt: lotteryHoldDeadline(s.now, jornadaStart(j)), createdAt: s.now, applicationId: a.id,
  };
  s.bookings.push(b);
  a.offeredBookingId = b.id;
  audit(s, SYSTEM, 'reserva.criada', 'reserva', b.id, undefined, { status: b.status, code: b.code, fromApplication: a.id, holdExpiresAt: b.holdExpiresAt });
  return b;
}

export function runDraw(s: AppState, actor: string, jornadaId: string, seed: number) {
  requireOnline(s);
  const j = getJornada(s, jornadaId);
  if (j.admissionMode !== 'sorteio') fail('Esta jornada não tem sorteio.');
  if (j.lotteryDrawnAt) fail('O sorteio já foi realizado.');
  if (j.applicationDeadline && s.now < j.applicationDeadline) fail(`O prazo de candidaturas só termina a ${fmtDate(j.applicationDeadline)}.`);
  const apps = s.applications.filter((a) => a.jornadaId === j.id && a.status === 'submetida');
  const result = runLottery(apps.map((a) => ({ id: a.id, priorityGroup: a.priorityGroup })), freeSlots(s, j), seed);
  j.lotteryDrawnAt = s.now;
  j.lotterySeed = seed;
  for (const sel of result.selected) {
    const a = apps.find((x) => x.id === sel.id)!;
    a.status = 'selecionada';
    a.drawPosition = sel.drawPosition;
    offerBooking(s, j, a);
  }
  for (const r of result.reserve) {
    const a = apps.find((x) => x.id === r.id)!;
    a.status = 'não selecionada';
    a.reservePosition = r.reservePosition;
  }
  audit(s, actor, 'sorteio.realizado', 'jornada', j.id, undefined, {
    seed, selected: result.selected.length, reserve: result.reserve.length,
    order: [...result.selected.map((x) => x.id), ...result.reserve.map((x) => x.id)],
  });
}

/** Offer a freed slot of a drawn lottery jornada to the next applicant on the reserve list. */
function offerToReserve(s: AppState, j: Jornada) {
  if (j.admissionMode !== 'sorteio' || !j.lotteryDrawnAt || j.status !== 'publicada') return;
  if (s.now >= jornadaStart(j) || freeSlots(s, j) <= 0) return;
  const next = s.applications
    .filter((a) => a.jornadaId === j.id && a.status === 'não selecionada' && !a.offeredBookingId)
    .sort((a, b) => (a.reservePosition ?? 0) - (b.reservePosition ?? 0))[0];
  if (!next) return;
  next.status = 'selecionada';
  offerBooking(s, j, next);
}

// ───────────────────────── time ─────────────────────────

type DueEvent = { at: number; run: () => void };

function nextDueEvent(s: AppState, until: number): DueEvent | null {
  const events: DueEvent[] = [];
  for (const p of s.payments) {
    if (p.status !== 'pendente' || p.method !== 'mbway' || !s.mbwayAutoConfirm || p.autoConfirmAt === undefined) continue;
    const b = s.bookings.find((x) => x.id === p.bookingId)!;
    if (b.status === 'pendente_pagamento' && p.autoConfirmAt <= until && p.autoConfirmAt < b.holdExpiresAt)
      events.push({ at: p.autoConfirmAt, run: () => confirmPayment(s, SYSTEM, p.id) });
  }
  for (const b of s.bookings) {
    if (b.status === 'pendente_pagamento' && b.holdExpiresAt <= until) events.push({ at: b.holdExpiresAt, run: () => expireHold(s, b.id) });
  }
  for (const j of s.jornadas) {
    if (j.status !== 'publicada') continue;
    const st = jornadaStart(j);
    const en = jornadaEnd(j);
    if (st <= until && pendingResales(s, j.id).length > 0) events.push({ at: st, run: () => settleAtStart(s, j.id) });
    if (en <= until && s.bookings.some((b) => b.jornadaId === j.id && b.status === 'confirmada'))
      events.push({ at: en, run: () => markAbsent(s, j.id) });
  }
  if (!events.length) return null;
  events.sort((a, b) => a.at - b.at);
  return events[0];
}

function expireHold(s: AppState, bookingId: string) {
  const b = getBooking(s, bookingId);
  b.status = 'expirada';
  for (const p of s.payments) if (p.bookingId === b.id && p.status === 'pendente') {
    p.status = 'expirado';
    audit(s, SYSTEM, 'pagamento.expirado', 'pagamento', p.id, { status: 'pendente' }, { status: 'expirado' });
  }
  const a = s.applications.find((x) => x.offeredBookingId === b.id);
  if (a) a.status = 'expirada';
  audit(s, SYSTEM, 'reserva.expirada', 'reserva', b.id, { status: 'pendente_pagamento' }, { status: 'expirada' }, 'Prazo de pagamento ultrapassado: vaga libertada');
  offerToReserve(s, getJornada(s, b.jornadaId));
}

function settleAtStart(s: AppState, jornadaId: string) {
  for (const b of pendingResales(s, jornadaId)) {
    b.resaleStatus = 'não_revendida';
    audit(s, SYSTEM, 'reserva.liquidada_sem_revenda', 'reserva', b.id, { resaleStatus: 'aguarda_revenda' }, { resaleStatus: 'não_revendida', refund: 0 },
      'Início da jornada sem revenda: sem reembolso; a entidade recebe 95 % e a plataforma 10 %');
  }
}

function markAbsent(s: AppState, jornadaId: string) {
  for (const b of s.bookings.filter((x) => x.jornadaId === jornadaId && x.status === 'confirmada')) {
    b.status = 'ausente';
    s.attendance.push({ bookingId: b.id, status: 'ausente', checkedInAt: s.now, method: 'código' });
    audit(s, SYSTEM, 'presença.ausente', 'reserva', b.id, { status: 'confirmada' }, { status: 'ausente' });
  }
}

export function hasDueEvents(s: AppState, until: number): boolean {
  return nextDueEvent(s, until) !== null;
}

/** Move the simulated clock forward, processing every due transition in chronological order. */
export function advanceTo(s: AppState, target: number) {
  if (target < s.now) {
    s.now = target; // going back is allowed for the demo but does not undo anything
    return;
  }
  for (let guard = 0; guard < 5000; guard++) {
    const e = nextDueEvent(s, target);
    if (!e) break;
    s.now = Math.max(s.now, e.at);
    e.run();
  }
  s.now = target;
}

// ───────────────────────── field day ─────────────────────────

export function checkIn(s: AppState, actor: string, entityId: string | undefined, code: string, method: 'código' | 'qr') {
  const b = s.bookings.find((x) => x.code.toUpperCase() === code.trim().toUpperCase()) ?? fail(`Código ${code} não encontrado.`);
  const j = getJornada(s, b.jornadaId);
  if (entityId && zoneOfJornada(s, j).entityId !== entityId) fail('Esta reserva não pertence às suas zonas.');
  if (ymd(s.now) !== j.date) fail(`A presença só pode ser registada no dia da jornada (${fmtDate(j.date)}). Hoje é ${fmtDate(s.now)}.`);
  if (b.status === 'presente' || b.status === 'declarada' || b.status === 'validada') fail('Presença já registada.');
  if (b.status !== 'confirmada') fail(`Reserva não confirmada (estado: ${b.status.replace(/_/g, ' ')}).`);
  b.status = 'presente';
  s.attendance.push({ bookingId: b.id, status: 'presente', checkedInAt: s.now, method });
  audit(s, actor, 'presença.registada', 'reserva', b.id, { status: 'confirmada' }, { status: 'presente', method });
  return b;
}

export function canDeclare(s: AppState, bookingId: string): { ok: boolean; reason?: string } {
  const b = getBooking(s, bookingId);
  const j = getJornada(s, b.jornadaId);
  if (s.declarations.some((d) => d.bookingId === b.id)) return { ok: false, reason: 'Resultado já declarado.' };
  if (b.status === 'confirmada') return { ok: false, reason: 'A entidade ainda não registou a sua presença (mostre o QR no ponto de encontro).' };
  if (b.status !== 'presente') return { ok: false, reason: 'Só é possível declarar após o registo de presença.' };
  if (s.now > jornadaEnd(j) + DECLARATION_DEADLINE_HOURS * HOUR) return { ok: false, reason: 'O prazo de declaração (48 h após a jornada) terminou.' };
  return { ok: true };
}

export function declareHarvest(s: AppState, actor: string, bookingId: string, entries: HarvestEntry[], zeroHarvest: boolean, location: LatLng & { source: 'gps' | 'mapa' }) {
  const b = getBooking(s, bookingId);
  const j = getJornada(s, b.jornadaId);
  const c = canDeclare(s, bookingId);
  if (!c.ok) fail(c.reason!);
  const err = validateDeclarationInput(entries, zeroHarvest, j.species);
  if (err) fail(err);
  const d = {
    id: nextId(s, 'dc'), bookingId, entries: cleanEntries(entries), zeroHarvest, location, declaredAt: s.now,
    syncStatus: s.online ? ('sincronizado' as const) : ('local' as const), validationStatus: 'declarado' as const,
    ...(s.online ? { syncedAt: s.now } : {}),
  };
  s.declarations.push(d);
  if (s.online) {
    b.status = 'declarada';
    audit(s, actor, 'declaração.submetida', 'declaração', d.id, undefined, { entries: d.entries, zeroHarvest, location });
  }
  return d;
}

export function syncPending(s: AppState) {
  for (const d of s.declarations.filter((x) => x.syncStatus === 'local')) {
    d.syncStatus = 'sincronizado';
    d.syncedAt = s.now;
    const b = getBooking(s, d.bookingId);
    if (b.status === 'presente') b.status = 'declarada';
    audit(s, b.hunterId, 'declaração.submetida', 'declaração', d.id, undefined, { entries: d.entries, zeroHarvest: d.zeroHarvest, location: d.location, declaredOfflineAt: d.declaredAt });
  }
}

export function setOnline(s: AppState, online: boolean) {
  s.online = online;
  if (online) syncPending(s);
}

export function validateDecl(s: AppState, actor: string, declId: string) {
  const i = s.declarations.findIndex((d) => d.id === declId);
  if (i < 0) fail('Declaração não encontrada.');
  const before = s.declarations[i];
  s.declarations[i] = validateDeclaration(before, actor, s.now);
  getBooking(s, before.bookingId).status = 'validada';
  audit(s, actor, 'declaração.validada', 'declaração', declId, { validationStatus: before.validationStatus }, { validationStatus: 'validado' });
}

export function correctDecl(s: AppState, actor: string, declId: string, after: HarvestEntry[], reason: string) {
  const i = s.declarations.findIndex((d) => d.id === declId);
  if (i < 0) fail('Declaração não encontrada.');
  const before = s.declarations[i];
  const d = correctDeclaration(before, after, reason, actor, s.now);
  s.declarations[i] = d;
  getBooking(s, before.bookingId).status = 'validada';
  audit(s, actor, 'declaração.corrigida', 'declaração', declId, { entries: before.entries }, { entries: d.correction!.after }, reason.trim());
}

// ───────────────────────── entity: zones and jornadas ─────────────────────────

export function saveZone(s: AppState, actor: string, input: Zone) {
  requireOnline(s);
  // One calendar entry per species of the zone, no orphans.
  const z: Zone = { ...input, calendar: input.species.map((sp) => input.calendar?.find((c) => c.species === sp) ?? defaultCalendar(sp)) };
  if (!z.perimeter || z.perimeter.length < 3) fail('Falta o perímetro: escolha a zona no mapa do ICNF ou carregue o GeoJSON.');
  for (const c of z.calendar) {
    const name = speciesLabel(c.species);
    if (!isValidDayMonth(c.from) || !isValidDayMonth(c.to)) fail(`${name}: indique o início e o fim do período no formato dd/mm.`);
    if (c.days.length === 0 && !c.holidays) fail(`${name}: escolha pelo menos um dia de caça.`);
  }
  const i = s.zones.findIndex((x) => x.id === z.id);
  if (i < 0) {
    const nz = { ...z, id: nextId(s, 'zn'), validationStatus: 'pendente' as const };
    s.zones.push(nz);
    audit(s, actor, 'zona.criada', 'zona', nz.id, undefined, { name: nz.name });
    return nz;
  }
  const before = s.zones[i];
  s.zones[i] = { ...z, validationStatus: before.validationStatus };
  audit(s, actor, 'zona.editada', 'zona', z.id, { name: before.name }, { name: z.name });
  return s.zones[i];
}

export function saveJornada(s: AppState, actor: string, j: Jornada, publish: boolean): Jornada {
  requireOnline(s);
  const z = getZone(s, j.zoneId);
  if (j.slots < 1) fail('Indique pelo menos 1 vaga.');
  if (!(j.basePrice > 0)) fail('Indique um preço base válido.');
  for (const [g, v] of Object.entries(j.groupPrices ?? {})) if (v !== undefined && !(v > 0)) fail(`Indique um preço válido para ${g === 'residente' ? 'residentes' : 'sócios'}.`);
  for (const x of j.extras ?? []) {
    if (!x.label.trim()) fail('Dê um nome a cada extra.');
    if (!(x.price >= 0)) fail(`Indique o preço de "${x.label}".`);
  }
  if (new Set((j.extras ?? []).map((x) => x.label.trim().toLowerCase())).size !== (j.extras ?? []).length) fail('Há dois extras com o mesmo nome.');
  if (!j.species.length) fail('Escolha pelo menos uma espécie.');
  if (j.startTime >= j.endTime) fail('A hora de fim tem de ser posterior à hora de início.');
  if (at(j.date, j.startTime) <= s.now) fail('A data/hora de início tem de ser futura.');
  if (j.admissionMode === 'sorteio') {
    if (!j.applicationDeadline || !j.lotteryAt) fail('Indique o prazo de candidaturas e a data do sorteio.');
    if (j.lotteryAt < j.applicationDeadline) fail('O sorteio tem de ser depois do fim das candidaturas.');
    if (j.lotteryAt >= at(j.date, j.startTime) - 24 * HOUR) fail('O sorteio tem de ocorrer pelo menos 24 h antes da jornada.');
  }
  if (publish) {
    const c = entityCanPublish(s, z);
    if (!c.ok) fail(c.reason!);
  }
  const willBePublished = publish || s.jornadas.find((x) => x.id === j.id)?.status === 'publicada';
  if (willBePublished) {
    const problems = calendarProblems(z.calendar, j.species, j.date, j.modality);
    if (problems.length) fail(`Esta data não cumpre o calendário de caça da zona. ${problems.join(' ')}`);
  }
  const i = s.jornadas.findIndex((x) => x.id === j.id);
  if (i < 0) {
    const nj: Jornada = { ...j, id: nextId(s, 'jn'), status: publish ? 'publicada' : 'rascunho' };
    s.jornadas.push(nj);
    audit(s, actor, publish ? 'jornada.publicada' : 'jornada.criada', 'jornada', nj.id, undefined, { status: nj.status, date: nj.date, basePrice: nj.basePrice });
    return nj;
  }
  const before = s.jornadas[i];
  if (before.status === 'cancelada') fail('Jornada cancelada não pode ser editada.');
  const hasBookings = s.bookings.some((b) => b.jornadaId === j.id && OCCUPYING.includes(b.status));
  if (hasBookings && j.basePrice !== before.basePrice) fail('Não é possível alterar o preço de uma jornada com reservas.');
  if (j.slots < occupied(s, j.id)) fail('O número de vagas não pode ser inferior às reservas existentes.');
  const status = publish ? 'publicada' : before.status;
  s.jornadas[i] = { ...j, status };
  audit(s, actor, before.status !== status ? 'jornada.publicada' : 'jornada.editada', 'jornada', j.id, { status: before.status, basePrice: before.basePrice, slots: before.slots }, { status, basePrice: j.basePrice, slots: j.slots });
  return s.jornadas[i];
}

export function publishJornada(s: AppState, actor: string, jornadaId: string) {
  const j = getJornada(s, jornadaId);
  if (j.status !== 'rascunho') fail('Só rascunhos podem ser publicados.');
  saveJornada(s, actor, { ...j }, true);
}

// ───────────────────────── admin ─────────────────────────

export function setEntityVerification(s: AppState, actor: string, entityId: string, status: 'verificada' | 'rejeitada', reason?: string) {
  const e = getEntity(s, entityId);
  if (status === 'rejeitada' && !reason?.trim()) fail('Indique o motivo da rejeição.');
  const before = e.verificationStatus;
  e.verificationStatus = status;
  e.rejectionReason = status === 'rejeitada' ? reason : undefined;
  audit(s, actor, status === 'verificada' ? 'entidade.verificada' : 'entidade.rejeitada', 'entidade', e.id, { verificationStatus: before }, { verificationStatus: status }, reason);
}

export function setEntitySuspended(s: AppState, actor: string, entityId: string, suspended: boolean, reason?: string) {
  const e: ManagingEntity = getEntity(s, entityId);
  e.suspended = suspended;
  audit(s, actor, suspended ? 'entidade.suspensa' : 'entidade.reativada', 'entidade', e.id, { suspended: !suspended }, { suspended }, reason);
}

export function setZoneValidation(s: AppState, actor: string, zoneId: string, status: 'validada' | 'rejeitada', reason?: string) {
  const z = getZone(s, zoneId);
  if (status === 'rejeitada' && !reason?.trim()) fail('Indique o motivo da rejeição.');
  const before = z.validationStatus;
  z.validationStatus = status;
  z.rejectionReason = status === 'rejeitada' ? reason : undefined;
  audit(s, actor, status === 'validada' ? 'zona.validada' : 'zona.rejeitada', 'zona', z.id, { validationStatus: before }, { validationStatus: status }, reason);
}

export function markRefundProcessed(s: AppState, actor: string, ledgerId: string) {
  const l = s.ledger.find((x) => x.id === ledgerId) ?? fail('Movimento não encontrado.');
  if (l.type !== 'reembolso') fail('Só reembolsos podem ser processados.');
  if (l.processedAt) fail('Reembolso já processado.');
  l.processedAt = s.now;
  audit(s, actor, 'reembolso.processado', 'reserva', l.bookingId, { processed: false }, { processed: true, amount: l.amount });
}

export function addComplaint(s: AppState, actor: string, c: Omit<Complaint, 'id' | 'status' | 'createdAt'>) {
  requireOnline(s);
  if (!c.subject.trim() || !c.text.trim()) fail('Indique o assunto e a descrição.');
  const n: Complaint = { ...c, id: nextId(s, 'rc'), status: 'aberta', createdAt: s.now };
  s.complaints.push(n);
  audit(s, actor, n.kind === 'sugestão' ? 'sugestão.enviada' : 'reclamação.aberta', 'reclamação', n.id, undefined, { subject: n.subject, bookingId: n.bookingId });
  return n;
}

export function updateComplaint(s: AppState, actor: string, id: string, status: Complaint['status'], note?: string) {
  const c = s.complaints.find((x) => x.id === id) ?? fail('Reclamação não encontrada.');
  if (status === 'resolvida' && !note?.trim()) fail('Indique a nota de resolução.');
  const before = c.status;
  c.status = status;
  if (note !== undefined) c.resolutionNote = note;
  audit(s, actor, 'reclamação.estado', 'reclamação', id, { status: before }, { status }, note);
}

const DOC_NAME: Record<Doc['type'], string> = { carta_caçador: 'uma carta de caçador', licença: 'uma licença de caça', seguro: 'um seguro', outro: 'outro documento' };
const FILE_OK = /\.(pdf|jpe?g|png|heic)$/i;

/** O que a leitura automática tira do documento. */
export interface DocReading {
  type: Doc['type'];
  number: string;
  holderName: string;
  validUntil: string;
}

/**
 * Leitura automática do documento (no produto real: OCR do PDF ou da fotografia). No mockup os
 * valores saem do nome do ficheiro, para se poder testar cada caso:
 * "expirado" no nome dá um documento caducado, "outra_pessoa" dá outro titular, e "seguro",
 * "apolice", "licenca" ou "carta" no nome definem o tipo de documento.
 */
export function readDocument(s: AppState, ownerUserId: string, chosenType: Doc['type'], fileName: string): DocReading {
  if (!FILE_OK.test(fileName.trim())) fail('Não foi possível ler este ficheiro. Use um PDF ou uma fotografia (JPG ou PNG).');
  const f = fileName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const type: Doc['type'] = /seguro|apolice/.test(f) ? 'seguro' : /licen/.test(f) ? 'licença' : /carta/.test(f) ? 'carta_caçador' : chosenType;
  const today = ymd(s.now);
  const validUntil = /expirad|caducad|antig/.test(f) ? addDays(today, -3)
    : type === 'carta_caçador' ? `${Number(today.slice(0, 4)) + 10}-12-31`
    : addDays(`${Number(today.slice(0, 4)) + 1}${today.slice(4)}`, -1);
  let h = 0;
  for (const ch of ownerUserId + type) h = (h * 31 + ch.charCodeAt(0)) % 900000;
  const prefix = { carta_caçador: 'CC', licença: 'LC', seguro: 'AP', outro: 'DOC' }[type];
  return {
    type, validUntil, number: `${prefix}-${100000 + h}`,
    holderName: /outra|outro_nome|alheio/.test(f) ? 'Titular Diferente Exemplo' : userName(s, ownerUserId),
  };
}

/** Verificação automática: o documento tem de ser do tipo pedido, do titular da conta e estar válido hoje. */
export function verifyReading(s: AppState, ownerUserId: string, chosenType: Doc['type'], r: DocReading): string | undefined {
  if (r.type !== chosenType) return `O ficheiro parece ser ${DOC_NAME[r.type]}, não ${DOC_NAME[chosenType]}.`;
  if (r.holderName !== userName(s, ownerUserId)) return 'O nome no documento não é o do titular desta conta.';
  if (r.validUntil < ymd(s.now)) return `O documento já expirou em ${fmtDate(r.validUntil)}.`;
  return undefined;
}

/** Carrega um documento: lê-o, verifica-o e, se estiver bom, atualiza a validade da licença ou do seguro. */
export function uploadDocument(s: AppState, actor: string, ownerUserId: string, type: Doc['type'], fileName: string) {
  requireOnline(s);
  if (!fileName.trim()) fail('Escolha um ficheiro.');
  const r = readDocument(s, ownerUserId, type, fileName);
  const problem = verifyReading(s, ownerUserId, type, r);
  const d: Doc = {
    id: nextId(s, 'dcm'), ownerUserId, type, fileName: fileName.trim(), validUntil: r.validUntil, uploadedAt: s.now,
    number: r.number, holderName: r.holderName, status: problem ? 'rejeitado' : 'verificado', ...(problem ? { rejectReason: problem } : {}),
  };
  s.documents.push(d);
  const p = profileOf(s, ownerUserId);
  if (p && !problem && type === 'seguro') p.insuranceValidUntil = r.validUntil;
  if (p && !problem && type === 'licença') { p.licenceValidUntil = r.validUntil; p.licenceNumber = r.number; }
  audit(s, actor, problem ? 'documento.rejeitado' : 'documento.verificado', 'documento', d.id, undefined, { type, fileName: d.fileName, validUntil: r.validUntil }, problem);
  return d;
}

// ───────────────────────── finance ─────────────────────────

export interface LedgerTotals {
  hunterPaid: number;
  refunds: number;
  refundsPending: number;
  hunterFees: number;
  entityCommissions: number;
  entityNet: number; // valor_entidade − penalties
  entityGross: number; // valor_entidade
  penalties: number;
  retentions: number;
  platformRevenue: number;
}

export function ledgerTotals(entries: LedgerEntry[]): LedgerTotals {
  const sum = (t: LedgerType) => entries.filter((e) => e.type === t).reduce((a, e) => a + e.amount, 0);
  const penalties = sum('penalização_entidade');
  const hunterFees = sum('comissão_caçador');
  const entityCommissions = sum('comissão_entidade');
  const retentions = sum('retenção_plataforma');
  return {
    hunterPaid: sum('pagamento'),
    refunds: sum('reembolso'),
    refundsPending: entries.filter((e) => e.type === 'reembolso' && !e.processedAt).reduce((a, e) => a + e.amount, 0),
    hunterFees,
    entityCommissions,
    entityGross: sum('valor_entidade'),
    entityNet: sum('valor_entidade') - penalties,
    penalties,
    retentions,
    platformRevenue: hunterFees + entityCommissions + penalties + retentions,
  };
}

export function bookingLedger(s: AppState, bookingId: string) {
  return s.ledger.filter((l) => l.bookingId === bookingId);
}

export function entityBookings(s: AppState, entityId: string) {
  const zoneIds = new Set(s.zones.filter((z) => z.entityId === entityId).map((z) => z.id));
  const jIds = new Set(s.jornadas.filter((j) => zoneIds.has(j.zoneId)).map((j) => j.id));
  return s.bookings.filter((b) => jIds.has(b.jornadaId));
}

export const BOOKING_STATUS_LABEL: Record<Booking['status'], string> = {
  pendente_pagamento: 'Pendente de pagamento',
  confirmada: 'Confirmada',
  expirada: 'Expirada',
  cancelada_pelo_caçador: 'Cancelada pelo caçador',
  cancelada_pela_entidade: 'Cancelada pela entidade',
  presente: 'Presente',
  declarada: 'Declarada',
  validada: 'Validada',
  ausente: 'Ausente',
};

export const RESALE_LABEL: Record<NonNullable<Booking['resaleStatus']>, string> = {
  aguarda_revenda: 'A aguardar revenda',
  revendida: 'Revendida',
  não_revendida: 'Não revendida',
};

export function bookingCsv(s: AppState, bookings: Booking[]): string {
  const head = ['codigo', 'cacador', 'jornada', 'preco_base', 'taxa_cacador', 'comissao_entidade', 'liquido_entidade', 'estado', 'reembolso'];
  const fmt = (c: number) => (c / 100).toFixed(2).replace('.', ',');
  const q = (v: string) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const rows = bookings.map((b) => {
    const t = ledgerTotals(bookingLedger(s, b.id));
    const j = getJornada(s, b.jornadaId);
    const z = zoneOfJornada(s, j);
    return [
      b.code, userName(s, b.hunterId), `${z.name} ${fmtDate(j.date)}`, fmt(b.basePrice), fmt(t.hunterFees), fmt(t.entityCommissions),
      fmt(t.entityNet), BOOKING_STATUS_LABEL[b.status] + (b.resaleStatus ? ` (${RESALE_LABEL[b.resaleStatus]})` : ''), fmt(t.refunds),
    ].map(q).join(';');
  });
  return '﻿' + [head.join(';'), ...rows].join('\r\n');
}
