import { describe, expect, it } from 'vitest';
import { applyBp, eur, euros } from './money';
import { matchResalesFifo, priceBreakdown, settle } from './pricing';
import { holdDeadline, isHoldExpired, transferAvailable } from './holds';
import { runLottery } from './lottery';
import {
  correctDeclaration, declarationState, limitWarnings, validateDeclaration, validateDeclarationInput, validatedEntries,
} from './harvest';
import * as E from './engine';
import { buildSeed, SEED_NOW } from './seed';
import { at, DAY, HOUR, MIN } from './time';
import type { AppState, HarvestDeclaration } from './types';
import { calendarProblems, defaultCalendar, fmtPeriod, holidayName, resolveDayMonth, searchSpecies } from './species';

const P = euros(100);

describe('§5.1 preço e comissões', () => {
  it('P = 100 €: caçador paga 105,00 €, entidade recebe 95,00 €, plataforma 10,00 €', () => {
    const b = priceBreakdown(P);
    expect(eur(b.hunterTotal)).toBe('105,00 €');
    expect(eur(b.hunterFee)).toBe('5,00 €');
    expect(eur(b.entityNet)).toBe('95,00 €');
    expect(eur(b.entityCommission)).toBe('5,00 €');
    expect(eur(b.platformGross)).toBe('10,00 €');
  });
  it('arredonda ao cêntimo, half-up', () => {
    expect(applyBp(1, 5000)).toBe(1); // 0,5 cent → 1
    expect(applyBp(4999, 500)).toBe(250); // 249,95 → 250
    expect(applyBp(4990, 500)).toBe(250); // 249,5 → 250
    expect(applyBp(4989, 500)).toBe(249); // 249,45 → 249
    expect(eur(priceBreakdown(euros(33.33)).hunterTotal)).toBe('35,00 €'); // 33,33 + 1,67
    expect(eur(applyBp(euros(45), 250))).toBe('1,13 €'); // 1,125 → 1,13
  });
  it('formata em pt-PT', () => {
    expect(eur(0)).toBe('0,00 €');
    expect(eur(472_50)).toBe('472,50 €');
    expect(eur(1_234_56)).toBe('1234,56 €');
    expect(eur(12_345_67)).toBe('12 345,67 €');
  });
});

describe('§5.4 cancelamentos (valores por reserva)', () => {
  it('entidade cancela: 105,00 € / −2,50 € penalização · 0 € / plataforma 2,50 €', () => {
    const r = settle(P, 'entidade_cancela');
    expect([eur(r.hunterRefund), eur(r.entityPenalty), eur(r.entityReceives), eur(r.platformKeeps)]).toEqual(['105,00 €', '2,50 €', '0,00 €', '2,50 €']);
  });
  it('caçador cancela sem revenda: sem reembolso, 95,00 € / 10,00 €', () => {
    const r = settle(P, 'caçador_sem_revenda');
    expect([eur(r.hunterRefund), eur(r.entityReceives), eur(r.platformKeeps)]).toEqual(['0,00 €', '95,00 €', '10,00 €']);
  });
  it('caçador cancela com revenda: 102,50 € / 0 € / 2,50 €', () => {
    const r = settle(P, 'caçador_com_revenda');
    expect([eur(r.hunterRefund), eur(r.entityReceives), eur(r.platformKeeps)]).toEqual(['102,50 €', '0,00 €', '2,50 €']);
  });
  it('FIFO: o primeiro a cancelar é o primeiro a ser reembolsado', () => {
    const { pairs, unmatched } = matchResalesFifo(
      [{ bookingId: 'c3', cancelledAt: 30 }, { bookingId: 'c1', cancelledAt: 10 }, { bookingId: 'c2', cancelledAt: 20 }],
      [{ bookingId: 'r2', confirmedAt: 60 }, { bookingId: 'r1', confirmedAt: 50 }],
    );
    expect(pairs).toEqual([{ cancelledBookingId: 'c1', resaleBookingId: 'r1' }, { cancelledBookingId: 'c2', resaleBookingId: 'r2' }]);
    expect(unmatched).toEqual(['c3']);
  });
});

describe('§5.2 retenção de vaga (holds)', () => {
  const start = at('2026-11-21', '08:00');
  const now = at('2026-11-16', '07:30');
  it('MB WAY 15 min, transferência 48 h', () => {
    expect(holdDeadline('mbway', now, start)).toBe(now + 15 * MIN);
    expect(holdDeadline('transferência', now, start)).toBe(now + 48 * HOUR);
  });
  it('transferência nunca depois de 24 h antes do início; sem tempo, não é oferecida', () => {
    const near = start - 40 * HOUR;
    expect(holdDeadline('transferência', near, start)).toBe(start - 24 * HOUR);
    expect(transferAvailable(start - 23 * HOUR, start)).toBe(false);
    expect(holdDeadline('transferência', start - 23 * HOUR, start)).toBeNull();
  });
  it('expira no prazo', () => {
    expect(isHoldExpired(now + 15 * MIN, now + 14 * MIN)).toBe(false);
    expect(isHoldExpired(now + 15 * MIN, now + 15 * MIN)).toBe(true);
  });
});

describe('§5.3 sorteio', () => {
  const entrants = [
    ...['r1', 'r2', 'r3', 'r4'].map((id) => ({ id, priorityGroup: 'residente' as const })),
    ...['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8'].map((id) => ({ id, priorityGroup: 'geral' as const })),
  ];
  it('AC-E2: 12 candidatos, 8 vagas, 4 residentes → residentes primeiro, 4 suplentes 1–4', () => {
    const r = runLottery(entrants, 8, 20261116);
    expect(r.selected).toHaveLength(8);
    expect(r.selected.slice(0, 4).map((x) => x.id).sort()).toEqual(['r1', 'r2', 'r3', 'r4']);
    expect(r.selected.slice(4).every((x) => x.id.startsWith('g'))).toBe(true);
    expect(r.reserve.map((x) => x.reservePosition)).toEqual([1, 2, 3, 4]);
    expect(r.selected.map((x) => x.drawPosition)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
  it('é reprodutível com a mesma semente e independente da ordem de entrada', () => {
    const a = runLottery(entrants, 8, 42);
    const b = runLottery([...entrants].reverse(), 8, 42);
    expect(b).toEqual(a);
    const c = runLottery(entrants, 8, 43);
    expect(c.selected.map((x) => x.id)).not.toEqual(a.selected.map((x) => x.id));
  });
  it('sócios também são grupo prioritário', () => {
    const r = runLottery([{ id: 'g', priorityGroup: 'geral' }, { id: 's', priorityGroup: 'sócio' }], 1, 1);
    expect(r.selected[0].id).toBe('s');
  });
});

describe('§5.5 declarações de abates', () => {
  const base: HarvestDeclaration = {
    id: 'd', bookingId: 'b', entries: [{ species: 'perdiz-vermelha', quantity: 3 }], zeroHarvest: false,
    location: { lat: 0, lng: 0, source: 'gps' }, declaredAt: 0, syncStatus: 'sincronizado', validationStatus: 'declarado',
  };
  it('zero abates é explícito e distinto de sem resposta', () => {
    expect(validateDeclarationInput([], true, ['perdiz-vermelha'])).toBeNull();
    expect(validateDeclarationInput([], false, ['perdiz-vermelha'])).toMatch(/Zero abates/);
    expect(validateDeclarationInput([{ species: 'perdiz-vermelha', quantity: 1 }], true, ['perdiz-vermelha'])).not.toBeNull();
    expect(validateDeclarationInput([{ species: 'javali', quantity: 1 }], false, ['perdiz-vermelha'])).toMatch(/não é permitida/);
    const end = 1000;
    expect(declarationState(true, { ...base, entries: [], zeroHarvest: true }, end, end + 100 * HOUR)).toBe('zero_abates');
    expect(declarationState(true, undefined, end, end + 49 * HOUR)).toBe('sem_resposta');
    expect(declarationState(true, undefined, end, end + 47 * HOUR)).toBe('sem_declaração');
    expect(declarationState(false, undefined, end, end + 49 * HOUR)).toBe('não_aplicável');
  });
  it('avisa (não bloqueia) acima do limite', () => {
    expect(limitWarnings([{ species: 'perdiz-vermelha', quantity: 5 }], [{ species: 'perdiz-vermelha', max: 4 }])).toHaveLength(1);
    expect(limitWarnings([{ species: 'perdiz-vermelha', quantity: 4 }], [{ species: 'perdiz-vermelha', max: 4 }])).toHaveLength(0);
  });
  it('validar: declarado → validado; não valida o que está só no telemóvel', () => {
    expect(validateDeclaration(base, 'u', 1).validationStatus).toBe('validado');
    expect(() => validateDeclaration({ ...base, syncStatus: 'local' }, 'u', 1)).toThrow();
  });
  it('AC-E4: corrigir 3 → 2 exige motivo e mantém o valor declarado', () => {
    expect(() => correctDeclaration(base, [{ species: 'perdiz-vermelha', quantity: 2 }], '  ', 'u', 1)).toThrow(/motivo/);
    const c = correctDeclaration(base, [{ species: 'perdiz-vermelha', quantity: 2 }], 'Contagem no ponto de encontro', 'u', 1);
    expect(c.validationStatus).toBe('corrigido');
    expect(c.entries).toEqual([{ species: 'perdiz-vermelha', quantity: 3 }]);
    expect(c.correction).toEqual({ before: [{ species: 'perdiz-vermelha', quantity: 3 }], after: [{ species: 'perdiz-vermelha', quantity: 2 }], reason: 'Contagem no ponto de encontro' });
    expect(validatedEntries(c)).toEqual([{ species: 'perdiz-vermelha', quantity: 2 }]);
  });
});

// ── end-to-end rules on the seeded state ──
const fresh = (): AppState => structuredClone(buildSeed());
const totalsFor = (s: AppState, id: string) => E.ledgerTotals(E.bookingLedger(s, id));
const pay = (s: AppState, bookingId: string) => E.confirmPayment(s, 'u-admin', s.payments.find((p) => p.bookingId === bookingId && p.status === 'pendente')!.id);

describe('motor: cenários com dados de demonstração', () => {
  it('a semente é consistente', () => {
    const s = fresh();
    expect(s.now).toBe(SEED_NOW);
    expect(s.jornadas.length).toBeGreaterThanOrEqual(15);
    const statuses = new Set(s.bookings.map((b) => b.status));
    for (const st of ['pendente_pagamento', 'confirmada', 'expirada', 'cancelada_pelo_caçador', 'cancelada_pela_entidade', 'presente', 'declarada', 'validada', 'ausente'])
      expect(statuses, st).toContain(st);
    expect(s.payments.find((p) => p.reference === 'JR-7K3Q9-T')?.status).toBe('pendente');
    expect(E.freeSlots(s, s.jornadas.find((j) => j.id === 'j04')!)).toBe(0);
  });

  it('cenário 1 + AC-H3: MB WAY confirmado em 15 min → Confirmada com código', () => {
    const s = fresh();
    const b = E.createBooking(s, 'u-ana', 'u-ana', 'j02', 'mbway', '912 345 678');
    expect(b.totalPaid).toBe(euros(105));
    expect(E.canSeeExactLocation(s, 'u-ana', 'z-vale')).toBe(false); // pending: still approximate
    E.advanceTo(s, s.now + 5000); // auto-confirm after 5 s
    expect(E.getBooking(s, b.id).status).toBe('confirmada');
    expect(E.canSeeExactLocation(s, 'u-ana', 'z-vale')).toBe(true);
    expect(b.code).toMatch(/^JR-[A-Z0-9]{5}$/);
  });

  it('AC-H7: sem reserva confirmada não vê a localização exata', () => {
    const s = fresh();
    expect(E.canSeeExactLocation(s, 'u-eduardo', 'z-vale')).toBe(false);
    s.mbwayAutoConfirm = false;
    E.createBooking(s, 'u-ana', 'u-ana', 'j12', 'mbway', '912345678');
    expect(E.canSeeExactLocation(s, 'u-ana', 'z-vale')).toBe(false); // pending is not enough
  });

  it('AC-H2: seguro expirado bloqueia a reserva', () => {
    const s = fresh();
    const j = s.jornadas.find((x) => x.id === 'j02')!;
    const adm = E.admissionCheck(s, 'u-eduardo', j);
    expect(adm.ok).toBe(false);
    expect(adm.rows.find((r) => r.criterion === 'seguro_válido')!.detail).toBe('Seguro expirado em 10/11/2026');
    expect(() => E.createBooking(s, 'u-eduardo', 'u-eduardo', 'j02', 'mbway', '912345678')).toThrow();
  });

  it('cenário 2 + AC-H4: transferência sem pagamento expira em 48 h e liberta a vaga', () => {
    const s = fresh();
    const j = s.jornadas.find((x) => x.id === 'j02')!;
    const free0 = E.freeSlots(s, j);
    const b = E.createBooking(s, 'u-bruno', 'u-bruno', 'j02', 'transferência');
    expect(E.freeSlots(s, j)).toBe(free0 - 1);
    E.advanceTo(s, s.now + 48 * HOUR);
    expect(E.getBooking(s, b.id).status).toBe('expirada');
    expect(E.freeSlots(s, j)).toBe(free0);
  });

  it('AC-A2: confirmar a transferência JR-7K3Q9-T antes do prazo → Confirmada', () => {
    const s = fresh();
    E.confirmTransferByReference(s, 'u-admin', 'JR-7K3Q9-T');
    expect(s.bookings.find((b) => b.code === 'JR-7K3Q9')!.status).toBe('confirmada');
  });

  it('cenário 4: cancelamento com revenda — 102,50 € ao caçador, 95,00 € da nova reserva, plataforma 2,50 € + 10,00 €', () => {
    const s = fresh();
    const a = E.createBooking(s, 'u-ana', 'u-ana', 'j02', 'mbway', '912345678');
    pay(s, a.id);
    s.now += HOUR;
    E.cancelByHunter(s, 'u-ana', a.id);
    s.now += HOUR;
    const b = E.createBooking(s, 'u-bruno', 'u-bruno', 'j02', 'mbway', '912345678');
    pay(s, b.id);
    const ta = totalsFor(s, a.id);
    const tb = totalsFor(s, b.id);
    expect(E.getBooking(s, a.id).resaleStatus).toBe('revendida');
    expect(eur(ta.refunds)).toBe('102,50 €');
    expect(eur(ta.entityNet)).toBe('0,00 €');
    expect(eur(ta.platformRevenue)).toBe('2,50 €');
    expect(eur(tb.entityNet)).toBe('95,00 €');
    expect(eur(tb.platformRevenue)).toBe('10,00 €');
  });

  it('cenário 4 (FIFO com vários cancelamentos)', () => {
    const s = fresh();
    const ids = ['u-ana', 'u-bruno', 'u-joao'].map((h) => { const b = E.createBooking(s, h, h, 'j02', 'mbway', '912345678'); pay(s, b.id); return b.id; });
    s.now += HOUR; E.cancelByHunter(s, 'u-bruno', ids[1]);
    s.now += HOUR; E.cancelByHunter(s, 'u-ana', ids[0]);
    s.now += HOUR; E.cancelByHunter(s, 'u-joao', ids[2]);
    s.now += HOUR;
    const n1 = E.createBooking(s, 'u-goncalo', 'u-goncalo', 'j02', 'mbway', '912345678'); pay(s, n1.id);
    const n2 = E.createBooking(s, 'u-ines', 'u-ines', 'j02', 'mbway', '912345678'); pay(s, n2.id);
    expect(E.getBooking(s, ids[1]).resoldToBookingId).toBe(n1.id); // Bruno cancelled first
    expect(E.getBooking(s, ids[0]).resoldToBookingId).toBe(n2.id);
    expect(E.getBooking(s, ids[2]).resaleStatus).toBe('aguarda_revenda');
    E.advanceTo(s, at(s.jornadas.find((x) => x.id === 'j02')!.date, '08:00'));
    expect(E.getBooking(s, ids[2]).resaleStatus).toBe('não_revendida');
    expect(eur(totalsFor(s, ids[2]).refunds)).toBe('0,00 €');
  });

  it('cenário 5: cancelamento sem revenda — no início da jornada: sem reembolso, entidade 95,00 €, plataforma 10,00 €', () => {
    const s = fresh();
    const carla = s.bookings.find((b) => b.jornadaId === 'j03' && b.hunterId === 'u-carla')!;
    E.cancelByHunter(s, 'u-carla', carla.id);
    expect(carla.resaleStatus).toBe('aguarda_revenda');
    E.advanceTo(s, at(s.jornadas.find((x) => x.id === 'j03')!.date, '08:00'));
    const c = E.getBooking(s, carla.id);
    expect(c.resaleStatus).toBe('não_revendida');
    const t = totalsFor(s, c.id);
    expect([eur(t.refunds), eur(t.entityNet), eur(t.platformRevenue)]).toEqual(['0,00 €', '95,00 €', '10,00 €']);
  });

  it('cenário 6 + AC-E5: entidade cancela jornada com 6 reservas a 100 € → 6 × 105,00 € e 15,00 € de penalizações', () => {
    const s = fresh();
    const before = s.ledger.length;
    E.cancelJornada(s, 'u-marta', 'j04');
    const bs = s.bookings.filter((b) => b.jornadaId === 'j04');
    expect(bs).toHaveLength(6);
    expect(bs.every((b) => b.status === 'cancelada_pela_entidade')).toBe(true);
    const newEntries = s.ledger.slice(before);
    expect(newEntries.filter((l) => l.type === 'reembolso').map((l) => eur(l.amount))).toEqual(Array(6).fill('105,00 €'));
    const t = E.ledgerTotals(newEntries);
    expect(eur(t.penalties)).toBe('15,00 €');
    for (const b of bs) expect(eur(totalsFor(s, b.id).platformRevenue)).toBe('2,50 €');
  });

  it('cenário 3: sorteio com residentes primeiro, suplentes e retenção de pagamento', () => {
    const s = fresh();
    E.runDraw(s, 'u-marta', 'j06', 777);
    const apps = s.applications.filter((a) => a.jornadaId === 'j06');
    const sel = apps.filter((a) => a.status === 'selecionada');
    expect(sel).toHaveLength(8);
    for (const a of apps.filter((x) => x.priorityGroup === 'residente')) expect(a.status).toBe('selecionada');
    expect(apps.filter((a) => a.status === 'não selecionada').map((a) => a.reservePosition).sort()).toEqual([1, 2, 3, 4]);
    const offered = s.bookings.filter((b) => b.jornadaId === 'j06');
    expect(offered.every((b) => b.status === 'pendente_pagamento' && b.holdExpiresAt === s.now + 48 * HOUR)).toBe(true);
    expect(s.audit.some((a) => a.action === 'sorteio.realizado' && (a.after as { seed: number }).seed === 777)).toBe(true);
    // A selected hunter does not pay → reserve n.º 1 is offered the slot
    E.advanceTo(s, s.now + 48 * HOUR);
    const r1 = apps.find((a) => a.reservePosition === 1)!;
    expect(r1.offeredBookingId).toBeDefined();
  });

  it('cenário 7 + AC-E3 + AC-H6: presença no dia, declaração offline de zero/2 perdizes e sincronização', () => {
    const s = fresh();
    const ana = s.bookings.find((b) => b.jornadaId === 'j01' && b.hunterId === 'u-ana')!;
    const futura = s.bookings.find((b) => b.jornadaId === 'j02' && b.status === 'confirmada')!;
    expect(() => E.checkIn(s, 'u-marta', 'ent-vale', futura.code, 'código')).toThrow(/dia da jornada/);
    E.checkIn(s, 'u-marta', 'ent-vale', ana.code, 'qr');
    expect(ana.status).toBe('presente');
    E.setOnline(s, false);
    const d = E.declareHarvest(s, 'u-ana', ana.id, [{ species: 'perdiz-vermelha', quantity: 2 }], false, { lat: 38.5, lng: -7.95, source: 'gps' });
    expect(d.syncStatus).toBe('local');
    E.setOnline(s, true);
    expect(s.declarations.find((x) => x.id === d.id)!.syncStatus).toBe('sincronizado');
    E.validateDecl(s, 'u-marta', d.id);
    expect(E.getBooking(s, ana.id).status).toBe('validada');
  });

  it('cenário 8: jornada passada separa zero abates de sem resposta', () => {
    const s = fresh();
    const j = s.jornadas.find((x) => x.id === 'j16')!;
    const states = s.bookings.filter((b) => b.jornadaId === 'j16').map((b) =>
      declarationState(s.attendance.some((a) => a.bookingId === b.id && a.status === 'presente'), s.declarations.find((d) => d.bookingId === b.id), E.jornadaEnd(j), s.now));
    expect(states).toContain('zero_abates');
    expect(states).toContain('sem_resposta');
    expect(states).toContain('corrigido');
    expect(states).toContain('validado');
    expect(states).toContain('declarado');
    expect(states).toContain('não_aplicável');
  });

  it('cenário 9 + AC-E1 + AC-A1: entidade pendente não publica; após aprovação publica e aparece na pesquisa', () => {
    const s = fresh();
    const z = s.zones.find((x) => x.id === 'z-serra')!;
    expect(E.entityCanPublish(s, z).ok).toBe(false);
    expect(() => E.publishJornada(s, 'u-sofia', 'j18')).toThrow(/verificada/);
    E.setEntityVerification(s, 'u-admin', 'ent-serra', 'verificada');
    E.setZoneValidation(s, 'u-admin', 'z-serra', 'validada');
    expect(s.audit.some((a) => a.action === 'entidade.verificada' && a.targetId === 'ent-serra')).toBe(true);
    E.publishJornada(s, 'u-sofia', 'j18');
    expect(E.isListed(s, s.jornadas.find((x) => x.id === 'j18')!)).toBe(true);
  });

  it('AC-E6: CSV com uma linha por reserva', () => {
    const s = fresh();
    const bs = E.entityBookings(s, 'ent-vale');
    const csv = E.bookingCsv(s, bs);
    const lines = csv.trim().split('\r\n');
    expect(lines).toHaveLength(bs.length + 1);
    expect(lines[0]).toContain('codigo;cacador;jornada;preco_base;taxa_cacador;comissao_entidade;liquido_entidade;estado;reembolso');
  });

  it('o relógio processa eventos por ordem cronológica', () => {
    const s = fresh();
    E.advanceTo(s, s.now + 60 * DAY);
    expect(s.bookings.some((b) => b.status === 'pendente_pagamento')).toBe(false);
  });
});

describe('calendário de caça por zona e espécie', () => {
  it('pesquisa sem acentos e por família: "faisao", "tordo", "pato", "caça maior"', () => {
    expect(searchSpecies('faisao').map((x) => x.id)).toEqual(['faisao']);
    expect(searchSpecies('tordo').map((x) => x.id)).toEqual(expect.arrayContaining(['tordo-comum', 'tordo-ruivo', 'tordo-zornal', 'tordeia']));
    expect(searchSpecies('pato').map((x) => x.id)).toContain('pato-real');
    expect(searchSpecies('caça maior').every((x) => x.group === 'caça maior')).toBe(true);
    expect(searchSpecies('xyz')).toEqual([]);
  });

  it('feriados nacionais, incluindo os móveis', () => {
    expect(holidayName('2026-12-01')).toBe('Restauração da Independência');
    expect(holidayName('2027-03-26')).toBe('Sexta-feira Santa');
    expect(holidayName('2027-05-27')).toBe('Corpo de Deus');
    expect(holidayName('2026-11-26')).toBeUndefined();
  });

  const cal = [{ species: 'perdiz-vermelha', from: '10-01', to: '01-31', days: [4, 0], holidays: true }];
  it('período que atravessa o ano, dias da semana e feriados', () => {
    expect(calendarProblems(cal, ['perdiz-vermelha'], '2027-01-10')).toEqual([]); // domingo, dentro do período
    expect(calendarProblems(cal, ['perdiz-vermelha'], '2026-12-08')).toEqual([]); // terça, mas feriado
    expect(calendarProblems(cal, ['perdiz-vermelha'], '2026-11-25')[0]).toMatch(/quarta-feira não é dia de caça/);
    expect(calendarProblems(cal, ['perdiz-vermelha'], '2027-02-07')[0]).toMatch(/fora do período/);
    expect(calendarProblems([{ ...cal[0], holidays: false }], ['perdiz-vermelha'], '2026-12-08')[0]).toMatch(/Imaculada Conceição/);
  });

  it('todas as jornadas dos dados de demonstração cumprem o calendário da sua zona', () => {
    const s = fresh();
    for (const j of s.jornadas) expect([j.id, calendarProblems(E.getZone(s, j.zoneId).calendar, j.species, j.date, j.modality)]).toEqual([j.id, []]);
  });

  it('não se publica numa data fora do calendário; o rascunho pode ser guardado', () => {
    const s = fresh();
    const base = { ...s.jornadas.find((x) => x.id === 'j02')!, id: 'nova', status: 'rascunho' as const, date: '2026-12-02' }; // quarta-feira
    expect(() => E.saveJornada(s, 'u-marta', base, true)).toThrow(/calendário de caça/);
    expect(E.saveJornada(s, 'u-marta', base, false).status).toBe('rascunho');
    expect(E.saveJornada(s, 'u-marta', { ...base, date: '2026-12-03' }, true).status).toBe('publicada'); // quinta-feira
  });

  it('a zona exige período válido e pelo menos um dia de caça', () => {
    const s = fresh();
    const z = s.zones.find((x) => x.id === 'z-vale')!;
    expect(() => E.saveZone(s, 'u-marta', { ...z, calendar: z.calendar.map((c) => ({ ...c, days: [], holidays: false })) })).toThrow(/pelo menos um dia/);
    expect(() => E.saveZone(s, 'u-marta', { ...z, calendar: z.calendar.map((c) => ({ ...c, to: '02-30' })) })).toThrow(/dd\/mm/);
    const saved = E.saveZone(s, 'u-marta', { ...z, species: [...z.species, 'codorniz'] });
    expect(saved.calendar.find((c) => c.species === 'codorniz')).toMatchObject({ from: '09-01', to: '11-30' });
  });

  it('valores automáticos do calendário venatório FENCAÇA (terrenos ordenados)', () => {
    const period = (sp: string) => fmtPeriod(defaultCalendar(sp));
    expect(period('pato-real')).toBe('3.º dom. de ago – 20 jan');
    expect(period('pombo-torcaz')).toBe('3.º dom. de ago – 20 fev');
    expect(period('galinhola')).toBe('1 nov – 10 fev');
    expect(period('tordo-zornal')).toBe('1 nov – 20 fev');
    expect(period('coelho-bravo')).toBe('1 set – 31 dez');
    expect(period('perdiz-vermelha')).toBe('1 out – 31 jan');
    expect(period('raposa')).toBe('1 out – fim de fev');
    expect(period('javali')).toBe('1 jun – 31 mai');
  });

  it('terceiro domingo de agosto e último dia de fevereiro', () => {
    expect(resolveDayMonth('3D', 2026)).toBe('08-16');
    expect(resolveDayMonth('3D', 2027)).toBe('08-15');
    const pato = [{ ...defaultCalendar('pato-real'), days: [0, 1, 2, 3, 4, 5, 6] }];
    expect(calendarProblems(pato, ['pato-real'], '2026-08-15')[0]).toMatch(/fora do período/); // sábado, véspera do 3.º domingo
    expect(calendarProblems(pato, ['pato-real'], '2026-08-16')).toEqual([]);
    const raposa = [{ ...defaultCalendar('raposa'), days: [0, 1, 2, 3, 4, 5, 6] }];
    expect(calendarProblems(raposa, ['raposa'], '2027-02-28')).toEqual([]); // 2027 não é bissexto
    expect(calendarProblems(raposa, ['raposa'], '2028-02-29')).toEqual([]);
    expect(calendarProblems(raposa, ['raposa'], '2027-03-01')[0]).toMatch(/fora do período/);
  });

  it('batidas e montarias só de 1 out ao fim de fevereiro; corrico e cetraria ao coelho e à lebre até ao fim de fevereiro', () => {
    const javali = [defaultCalendar('javali')];
    expect(calendarProblems(javali, ['javali'], '2026-09-20', 'montaria')[0]).toMatch(/montarias só de 1 out/);
    expect(calendarProblems(javali, ['javali'], '2026-09-20', 'espera')).toEqual([]);
    expect(calendarProblems(javali, ['javali'], '2026-10-04', 'montaria')).toEqual([]);
    const lebre = [defaultCalendar('lebre')];
    expect(calendarProblems(lebre, ['lebre'], '2027-02-14', 'caça de salto')[0]).toMatch(/fora do período/);
    expect(calendarProblems(lebre, ['lebre'], '2027-02-14', 'corrico')).toEqual([]);
    expect(calendarProblems(lebre, ['lebre'], '2027-03-07', 'cetraria')[0]).toMatch(/fora do período/);
  });
});

describe('documentos lidos e verificados automaticamente', () => {
  it('lê a validade do próprio documento e atualiza o seguro', () => {
    const s = fresh();
    const d = E.uploadDocument(s, 'u-eduardo', 'u-eduardo', 'seguro', 'apolice_2027.pdf');
    expect(d.status).toBe('verificado');
    expect(d.validUntil).toBe('2027-11-18');
    expect(E.profileOf(s, 'u-eduardo')!.insuranceValidUntil).toBe('2027-11-18');
    const j = s.jornadas.find((x) => x.id === 'j02')!;
    expect(E.admissionCheck(s, 'u-eduardo', j).ok).toBe(true);
  });
  it('rejeita documentos caducados, de outra pessoa, do tipo errado ou ilegíveis', () => {
    const s = fresh();
    expect(E.uploadDocument(s, 'u-eduardo', 'u-eduardo', 'seguro', 'seguro_expirado.pdf').rejectReason).toMatch(/expirou/);
    expect(E.uploadDocument(s, 'u-eduardo', 'u-eduardo', 'seguro', 'seguro_outra_pessoa.jpg').rejectReason).toMatch(/titular/);
    expect(E.uploadDocument(s, 'u-eduardo', 'u-eduardo', 'seguro', 'licenca.pdf').rejectReason).toMatch(/licença de caça, não um seguro/);
    expect(() => E.uploadDocument(s, 'u-eduardo', 'u-eduardo', 'seguro', 'seguro.docx')).toThrow(/PDF/);
    expect(E.profileOf(s, 'u-eduardo')!.insuranceValidUntil).toBe('2026-11-10');
  });
  it('licença e seguro contam sempre, mesmo sem estarem nos critérios da jornada', () => {
    const s = fresh();
    const j = s.jornadas.find((x) => x.id === 'j02')!;
    j.admissionCriteria = [];
    expect(E.admissionCheck(s, 'u-eduardo', j).ok).toBe(false);
    expect(() => E.createBooking(s, 'u-eduardo', 'u-eduardo', 'j02', 'mbway', '912345678')).toThrow(/critérios/);
  });
});

describe('sem rede', () => {
  it('não deixa reservar, cancelar, publicar nem carregar documentos; a declaração fica guardada', () => {
    const s = fresh();
    E.setOnline(s, false);
    expect(() => E.createBooking(s, 'u-ana', 'u-ana', 'j02', 'mbway', '912345678')).toThrow(/Sem rede/);
    const conf = s.bookings.find((b) => b.hunterId === 'u-bruno' && b.status === 'confirmada')!;
    expect(() => E.cancelByHunter(s, 'u-bruno', conf.id)).toThrow(/Sem rede/);
    expect(() => E.uploadDocument(s, 'u-ana', 'u-ana', 'seguro', 'seguro.pdf')).toThrow(/Sem rede/);
    expect(() => E.publishJornada(s, 'u-marta', 'j18')).toThrow(/Sem rede/);
  });
});

describe('preços definidos pela entidade', () => {
  it('residentes pagam o preço próprio; os extras somam ao preço base', () => {
    const s = fresh();
    const j = s.jornadas.find((x) => x.id === 'j12')!;
    expect(E.jornadaPriceFor(s, 'u-carla', j)).toBe(euros(30));
    expect(E.jornadaPriceFor(s, 'u-ana', j)).toBe(euros(50));
    expect(E.lowestPrice(j)).toBe(euros(30));
    const b = E.createBooking(s, 'u-carla', 'u-carla', 'j12', 'mbway', '912345678', { extras: ['x-almoco'] });
    expect(b.jornadaPrice).toBe(euros(30));
    expect(b.basePrice).toBe(euros(42));
    expect(eur(b.totalPaid)).toBe('44,10 €');
  });
  it('não aceita extras sem nome ou preços de grupo inválidos', () => {
    const s = fresh();
    const base = { ...s.jornadas.find((x) => x.id === 'j02')!, id: 'nova', status: 'rascunho' as const };
    expect(() => E.saveJornada(s, 'u-marta', { ...base, extras: [{ id: 'a', label: ' ', price: 100 }] }, false)).toThrow(/nome/);
    expect(() => E.saveJornada(s, 'u-marta', { ...base, groupPrices: { residente: 0 } }, false)).toThrow(/residentes/);
  });
});

describe('amigos e reservas para várias pessoas', () => {
  it('encontra amigos pelos números dos contactos, sem guardar os outros', () => {
    const s = fresh();
    const r = E.syncContacts(s, 'u-bruno', 'u-bruno', [
      { name: 'Ana', tel: '+351 912 000 001' }, { name: 'Eu', tel: '912000002' }, { name: 'Eduardo', tel: '912 000 005' }, { name: 'Tio', tel: '936111222' },
    ]);
    expect(r.added).toEqual(['u-ana', 'u-eduardo']);
    expect(r.notOnApp).toBe(1);
    expect(E.friendsOf(s, 'u-bruno')).toEqual(['u-ana', 'u-eduardo']);
  });
  it('reserva o próprio e um amigo de uma vez, cada um com o seu código e os seus extras', () => {
    const s = fresh();
    E.syncContacts(s, 'u-bruno', 'u-bruno', [{ name: 'Ana', tel: '912000001' }, { name: 'Eduardo', tel: '912000005' }]);
    const bs = E.createGroupBooking(s, 'u-bruno', 'j02', [{ hunterId: 'u-bruno' }, { hunterId: 'u-ana', extras: ['x-almoco'] }], 'mbway', '912000002');
    expect(bs).toHaveLength(2);
    expect(bs[1].bookedBy).toBe('u-bruno');
    expect(bs[0].groupId).toBe(bs[1].groupId);
    expect(eur(bs[1].totalPaid)).toBe('117,60 €');
    expect(E.groupOf(s, bs[0])).toHaveLength(2);
  });
  it('não reserva nada se um dos amigos não tiver os documentos em dia', () => {
    const s = fresh();
    E.syncContacts(s, 'u-bruno', 'u-bruno', [{ name: 'Eduardo', tel: '912000005' }]);
    const before = s.bookings.length;
    expect(() => E.createGroupBooking(s, 'u-bruno', 'j02', [{ hunterId: 'u-bruno' }, { hunterId: 'u-eduardo' }], 'mbway', '912000002')).toThrow(/Eduardo.*seguro expirado/);
    expect(s.bookings.length).toBe(before);
    expect(() => E.createBooking(s, 'u-bruno', 'u-carla', 'j02', 'mbway', '912000002')).toThrow(/amigos/);
  });
});
