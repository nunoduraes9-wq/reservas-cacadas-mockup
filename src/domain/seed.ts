// §11.1 Synthetic seed. Built by replaying real engine actions on a simulated timeline, so every
// booking, payment, ledger entry and audit record is consistent with the rules.
// Everything here is fictitious: names, NIFs, IBANs, phones and e-mails.
import * as E from './engine';
import { euros } from './money';
import { addDays, at } from './time';
import { defaultCalendar } from './species';
import type { AppState, Criterion, Jornada, SpeciesLimit, User, Zone, HunterProfile, ManagingEntity } from './types';

export const SEED_TODAY = '2026-11-19'; // a Thursday: a hunting day in the municipal zones
export const SEED_NOW = at(SEED_TODAY, '07:30');
export const SEASON = '2026/2027';

export const MODALITIES = ['caça de salto', 'batida', 'montaria', 'espera', 'aproximação', 'corrico', 'cetraria'];
export const REGIONS = ['Alentejo', 'Beira Interior', 'Trás-os-Montes', 'Ribatejo'];

export const DEFAULT_LIMITS: SpeciesLimit[] = [
  { species: 'perdiz-vermelha', max: 4 }, { species: 'coelho-bravo', max: 3 }, { species: 'lebre', max: 1 },
  { species: 'javali', max: 2 }, { species: 'veado', max: 1 }, { species: 'tordo-comum', max: 20 }, { species: 'tordo-zornal', max: 20 },
  { species: 'pombo-torcaz', max: 15 }, { species: 'galinhola', max: 2 },
];

export const DEMO_IBAN = 'PT50 0000 0000 0000 0000 0000 0 (fictício)';

/** Contactos de um telemóvel de exemplo, usados quando o browser não deixa ler a agenda (no PC, por exemplo). */
export const DEMO_CONTACTS = [
  { name: 'Ana Lopes', tel: '912 000 001' },
  { name: 'Bruno (caça)', tel: '+351 912 000 002' },
  { name: 'Carla do Vale', tel: '912000003' },
  { name: 'Diogo Costa', tel: '912 000 004' },
  { name: 'Eduardo Rocha', tel: '912 000 005' },
  { name: 'Tio Zé', tel: '936 111 222' },
  { name: 'Talho da Vila', tel: '961 000 000' },
];

const ALMOCO = (id: string, price: number, label = 'Almoço no local') => ({ id, label, price: euros(price) });

const hunters: [string, string, string, string, string[], string?][] = [
  // id, name, municipality, insuranceValidUntil, memberOf, licenceValidUntil
  ['u-ana', 'Ana Lopes Exemplo', 'Lisboa Fictícia', '2027-06-30', []],
  ['u-bruno', 'Bruno Teste Silva', 'Porto Inventado', '2027-03-31', []],
  ['u-carla', 'Carla Modelo Santos', 'Vale Fictício', '2027-05-31', []],
  ['u-diogo', 'Diogo Amostra Costa', 'Vale Fictício', '2027-08-31', []],
  ['u-eduardo', 'Eduardo Fictício Rocha', 'Coimbra Exemplo', '2026-11-10', []],
  ['u-filipa', 'Filipa Demo Marques', 'Beja Inventada', '2027-04-30', ['ent-herdade']],
  ['u-goncalo', 'Gonçalo Exemplo Pires', 'Vale Fictício', '2027-02-28', []],
  ['u-helena', 'Helena Ficção Nunes', 'Vale Fictício', '2027-02-28', []],
  ['u-ines', 'Inês Protótipo Alves', 'Setúbal Exemplo', '2027-02-28', []],
  ['u-joao', 'João Simulado Ramos', 'Leiria Fictícia', '2027-02-28', []],
  ['u-luis', 'Luís Inventado Sousa', 'Faro Exemplo', '2027-02-28', []],
  ['u-mariana', 'Mariana Teste Lima', 'Viseu Fictício', '2027-02-28', []],
  ['u-nuno', 'Nuno Amostra Ferreira', 'Braga Exemplo', '2027-02-28', []],
  ['u-olga', 'Olga Demonstração Reis', 'Guarda Fictícia', '2027-02-28', []],
];

function ring(lat: number, lng: number, dLat: number, dLng: number): [number, number][] {
  return [
    [lat + dLat, lng - dLng * 0.8], [lat + dLat * 1.1, lng + dLng * 0.6], [lat + dLat * 0.1, lng + dLng],
    [lat - dLat, lng + dLng * 0.4], [lat - dLat * 0.8, lng - dLng], [lat + dLat * 0.2, lng - dLng * 1.1],
  ];
}

const zone = (z: Omit<Zone, 'photos' | 'perimeter' | 'meetingPoint' | 'calendar'> & { c: [number, number]; mp: string }): Zone => {
  const { c, mp, ...rest } = z;
  return {
    ...rest,
    // Municipal zones keep the indicative days (quintas, domingos e feriados); tourist zones hunt every day.
    calendar: z.species.map((sp) => {
      const cal = defaultCalendar(sp);
      return z.type === 'turística' ? { ...cal, days: [0, 1, 2, 3, 4, 5, 6], holidays: false } : cal;
    }),
    perimeter: ring(c[0], c[1], 0.035, 0.05),
    meetingPoint: { lat: c[0] + 0.004, lng: c[1] - 0.006, description: mp },
    photos: ['Paisagem geral', 'Ponto de encontro', 'Montado'],
  };
};

const STD_CRITERIA: Criterion[] = [{ type: 'licença_válida' }, { type: 'seguro_válido' }];
const POLICY = 'Cancelamento pelo caçador até ao início da jornada: reembolso de 102,5 % do preço base se a vaga for revendida; sem reembolso se não for revendida. Cancelamento pela entidade: reembolso integral.';

export function buildSeed(): AppState {
  const s: AppState = {
    version: 1, now: at(addDays(SEED_TODAY, -40), '09:00'), online: true, mbwayAutoConfirm: true, currentUserId: null, seq: 100,
    users: [], hunterProfiles: [], documents: [], entities: [], zones: [], jornadas: [], applications: [], bookings: [],
    payments: [], attendance: [], declarations: [], ledger: [], complaints: [], audit: [],
  };

  // ── users and profiles
  const users: User[] = [
    { id: 'u-admin', role: 'admin', name: 'Administração Jornada', email: 'admin@jornada.test', phone: '910 000 000' },
    { id: 'u-marta', role: 'entity', name: 'Marta Gestora (Vale Fictício)', email: 'caca@valeficticio.test', phone: '910 000 101', entityId: 'ent-vale' },
    { id: 'u-rui', role: 'entity', name: 'Rui Gestor (Monte Inventado)', email: 'reservas@monteinventado.test', phone: '910 000 102', entityId: 'ent-herdade' },
    { id: 'u-sofia', role: 'entity', name: 'Sofia Gestora (Serra Exemplo)', email: 'direcao@serraexemplo.test', phone: '910 000 103', entityId: 'ent-serra' },
  ];
  hunters.forEach(([id, name, mun, ins, member], i) => {
    users.push({ id, role: 'hunter', name, email: `${id.slice(2)}@exemplo.test`, phone: `91${String(2000001 + i).padStart(7, '0')}` });
    const p: HunterProfile = {
      userId: id, nif: `9990000${String(10 + i)}`, licenceNumber: `LC-FIC-${String(4000 + i)}`,
      licenceValidUntil: '2027-09-30', insuranceValidUntil: ins, municipalityOfResidence: mun, associationMemberOf: member,
    };
    s.hunterProfiles.push(p);
    s.documents.push(
      { id: `doc-${id}-c`, ownerUserId: id, type: 'carta_caçador', fileName: 'carta_cacador.pdf', validUntil: '2031-12-31', uploadedAt: s.now },
      { id: `doc-${id}-l`, ownerUserId: id, type: 'licença', fileName: 'licenca_2026.pdf', validUntil: p.licenceValidUntil, uploadedAt: s.now },
      { id: `doc-${id}-s`, ownerUserId: id, type: 'seguro', fileName: 'apolice_seguro.pdf', validUntil: ins, uploadedAt: s.now },
    );
  });
  s.users = users;

  const entities: ManagingEntity[] = [
    { id: 'ent-vale', name: 'Câmara Municipal de Vale Fictício', type: 'municipal', nif: '999000901 (fictício)', contact: 'caca@valeficticio.test · 910 000 101', verificationStatus: 'verificada', iban: DEMO_IBAN, documents: ['certidao_permanente.pdf', 'portaria_zcm.pdf'] },
    { id: 'ent-herdade', name: 'Herdade do Monte Inventado, Lda.', type: 'turística', nif: '999000902 (fictício)', contact: 'reservas@monteinventado.test · 910 000 102', verificationStatus: 'verificada', iban: DEMO_IBAN, documents: ['certidao_permanente.pdf', 'alvara_zct.pdf'] },
    { id: 'ent-serra', name: 'Associação Caça Serra Exemplo', type: 'municipal', nif: '999000903 (fictício)', contact: 'direcao@serraexemplo.test · 910 000 103', verificationStatus: 'pendente', iban: DEMO_IBAN, documents: ['estatutos.pdf', 'ata_direcao.pdf', 'portaria_zcm.pdf'] },
  ];
  s.entities = entities;

  s.zones = [
    zone({ id: 'z-vale', entityId: 'ent-vale', name: 'ZCM de Vale Fictício', processCode: '9101-ICNF', type: 'municipal', region: 'Alentejo', municipality: 'Vale Fictício',
      c: [38.5, -7.95], mp: 'Largo do cruzeiro, junto ao depósito da água', species: ['perdiz-vermelha', 'coelho-bravo', 'lebre', 'tordo-comum', 'tordo-zornal', 'pombo-torcaz'],
      modalities: ['caça de salto', 'espera'], rules: 'Cães obrigatoriamente identificados. Proibido caçar a menos de 250 m das habitações.', access: 'Estrada municipal a partir da aldeia; último troço em terra batida.',
      includedServices: ['Guia da zona', 'Seguro de grupo da jornada'], validationStatus: 'validada' }),
    zone({ id: 'z-ribeira', entityId: 'ent-vale', name: 'ZCM da Ribeira Fictícia', processCode: '9102-ICNF', type: 'municipal', region: 'Ribatejo', municipality: 'Vale Fictício',
      c: [39.18, -8.55], mp: 'Parque de merendas da ribeira', species: ['coelho-bravo', 'perdiz-vermelha', 'pombo-torcaz', 'tordo-comum', 'tordo-zornal'],
      modalities: ['caça de salto', 'espera'], rules: 'Respeitar as culturas agrícolas assinaladas.', access: 'Acesso pela estrada nacional, seguir placas "ZCM".',
      includedServices: ['Guia da zona'], validationStatus: 'validada' }),
    zone({ id: 'z-monte', entityId: 'ent-herdade', name: 'ZCT Herdade do Monte Inventado', processCode: '9201-ICNF', type: 'turística', region: 'Alentejo', municipality: 'Monte Inventado',
      c: [37.85, -7.75], mp: 'Monte principal da herdade (casa de apoio)', species: ['perdiz-vermelha', 'lebre', 'javali', 'veado'],
      modalities: ['caça de salto', 'batida', 'espera', 'aproximação'], rules: 'Colete refletor obrigatório em batidas. Instruções do guia são vinculativas.', access: 'Portão principal com código entregue após confirmação.',
      includedServices: ['Guia', 'Almoço no campo', 'Transporte dentro da herdade', 'Preparação de troféus'], validationStatus: 'validada' }),
    zone({ id: 'z-serrainv', entityId: 'ent-herdade', name: 'ZCT Serra Inventada', processCode: '9202-ICNF', type: 'turística', region: 'Beira Interior', municipality: 'Serra Inventada',
      c: [39.95, -7.35], mp: 'Casa florestal da serra', species: ['javali', 'veado', 'galinhola'],
      modalities: ['montaria', 'espera', 'aproximação', 'caça de salto'], rules: 'Armas apenas carregadas nas portas. Comunicação por rádio fornecido.', access: 'Caminho florestal; recomenda-se viatura 4x4.',
      includedServices: ['Guia', 'Matilha', 'Almoço de montaria', 'Rádio'], validationStatus: 'validada' }),
    zone({ id: 'z-serra', entityId: 'ent-serra', name: 'ZCM da Serra Exemplo', processCode: '9301-ICNF', type: 'municipal', region: 'Trás-os-Montes', municipality: 'Serra Exemplo',
      c: [41.75, -6.8], mp: 'Sede da associação, na praça', species: ['javali', 'galinhola', 'perdiz-vermelha', 'coelho-bravo'],
      modalities: ['montaria', 'caça de salto'], rules: 'Regulamento interno da associação.', access: 'Pela estrada regional, seguir até à aldeia.',
      includedServices: ['Guia da zona'], validationStatus: 'pendente' }),
  ];

  // ── jornadas
  const d = (n: number) => addDays(SEED_TODAY, n);
  const J = (id: string, zoneId: string, n: number, species: string[], modality: string, slots: number, price: number, extra: Partial<Jornada> = {}): Jornada => ({
    id, zoneId, season: SEASON, species, modality, date: d(n), startTime: '08:00', endTime: '16:00', slots,
    admissionCriteria: STD_CRITERIA, admissionMode: 'imediata', basePrice: euros(price), cancellationPolicyText: POLICY,
    limits: DEFAULT_LIMITS.filter((l) => species.includes(l.species)),
    limitsText: DEFAULT_LIMITS.filter((l) => species.includes(l.species)).map((l) => `máx. ${l.max} ${l.species} por caçador`).join('; '),
    status: 'publicada', ...extra,
  });
  s.jornadas = [
    J('j01', 'z-ribeira', 0, ['perdiz-vermelha', 'coelho-bravo'], 'caça de salto', 8, 60, { startTime: '08:00', endTime: '14:00' }),
    J('j02', 'z-vale', 7, ['perdiz-vermelha'], 'caça de salto', 10, 100, { extras: [ALMOCO('x-almoco', 12), { id: 'x-cao', label: 'Cão de parar (aluguer)', price: euros(25) }] }),
    J('j03', 'z-ribeira', 10, ['coelho-bravo'], 'caça de salto', 6, 100),
    J('j04', 'z-vale', 12, ['lebre'], 'caça de salto', 6, 100),
    J('j05', 'z-monte', 3, ['perdiz-vermelha', 'lebre'], 'caça de salto', 8, 120, { extras: [ALMOCO('x-almoco', 20, 'Almoço no campo'), { id: 'x-guia', label: 'Guia só para si', price: euros(35) }] }),
    J('j06', 'z-vale', 3, ['perdiz-vermelha'], 'caça de salto', 8, 80, {
      admissionMode: 'sorteio', admissionCriteria: [...STD_CRITERIA, { type: 'residente_município', municipality: 'Vale Fictício' }],
      applicationDeadline: at(d(-1), '23:59'), lotteryAt: at(d(0), '07:00') }),
    J('j07', 'z-monte', 20, ['veado'], 'aproximação', 4, 450, {
      admissionMode: 'sorteio', admissionCriteria: [...STD_CRITERIA, { type: 'sócio_entidade' }],
      applicationDeadline: at(d(10), '23:59'), lotteryAt: at(d(11), '10:00'), startTime: '06:30', endTime: '12:00' }),
    J('j08', 'z-serrainv', 9, ['javali', 'veado'], 'montaria', 20, 250, { extras: [ALMOCO('x-almoco', 25, 'Almoço de montaria')] }),
    J('j09', 'z-serrainv', 15, ['galinhola'], 'caça de salto', 4, 90),
    J('j10', 'z-monte', 18, ['perdiz-vermelha'], 'batida', 12, 300, { groupPrices: { sócio: euros(250) }, extras: [ALMOCO('x-almoco', 20, 'Almoço no campo')] }),
    J('j11', 'z-ribeira', 24, ['pombo-torcaz'], 'espera', 10, 40, { startTime: '15:00', endTime: '19:00' }),
    J('j12', 'z-vale', 28, ['coelho-bravo'], 'caça de salto', 8, 50, { groupPrices: { residente: euros(30) }, extras: [ALMOCO('x-almoco', 12)] }),
    J('j13', 'z-serrainv', 35, ['veado'], 'aproximação', 2, 400, { startTime: '06:30', endTime: '11:00' }),
    J('j14', 'z-ribeira', 42, ['tordo-comum', 'tordo-zornal'], 'espera', 10, 45, { startTime: '14:00', endTime: '18:00' }),
    J('j15', 'z-monte', 50, ['javali'], 'espera', 6, 150, { startTime: '18:00', endTime: '23:00' }),
    J('j16', 'z-vale', -14, ['perdiz-vermelha', 'coelho-bravo'], 'caça de salto', 6, 100),
    J('j17', 'z-monte', -7, ['perdiz-vermelha', 'lebre'], 'caça de salto', 5, 120),
    J('j18', 'z-serra', 21, ['javali'], 'montaria', 15, 200, { status: 'rascunho' }),
    J('j19', 'z-ribeira', 3, ['coelho-bravo'], 'caça de salto', 6, 80),
  ];

  // ── timeline helpers
  const go = (n: number, time: string) => E.advanceTo(s, at(d(n), time));
  const book = (hunterId: string, jornadaId: string) => {
    const b = E.createBooking(s, hunterId, hunterId, jornadaId, 'mbway', '912345678');
    E.confirmPayment(s, E.SYSTEM, s.payments.find((p) => p.bookingId === b.id)!.id);
    return b;
  };
  const decl = (bookingCode: string, entries: [string, number][], zone: Zone) => {
    const bk = s.bookings.find((b) => b.code === bookingCode)!;
    return E.declareHarvest(s, bk.hunterId, bk.id, entries.map(([species, quantity]) => ({ species, quantity })), entries.length === 0,
      { lat: zone.meetingPoint.lat - 0.01, lng: zone.meetingPoint.lng + 0.012, source: 'gps' });
  };

  s.mbwayAutoConfirm = false;

  // Past jornada j16 (Vale Fictício, −14 days)
  go(-30, '10:00');
  const b16 = ['u-olga', 'u-bruno', 'u-carla', 'u-diogo', 'u-filipa', 'u-goncalo'].map((h) => book(h, 'j16'));
  // Past jornada j17 (Monte Inventado, −7 days)
  const b17 = ['u-helena', 'u-ines', 'u-joao', 'u-luis', 'u-mariana'].map((h) => book(h, 'j17'));

  const zVale = s.zones[0];
  const zMonte = s.zones[2];
  go(-14, '07:45');
  for (const b of b16.slice(0, 5)) E.checkIn(s, 'u-marta', 'ent-vale', b.code, 'qr');
  go(-14, '15:00');
  const dOlga = decl(b16[0].code, [['perdiz-vermelha', 3]], zVale);
  const dBruno = decl(b16[1].code, [['perdiz-vermelha', 3]], zVale);
  const dCarla = decl(b16[2].code, [], zVale);
  go(-14, '17:30');
  decl(b16[4].code, [['perdiz-vermelha', 3]], zVale); // Filipa: left "declarado" for AC-E4
  go(-13, '10:00');
  E.validateDecl(s, 'u-marta', dOlga.id);
  E.correctDecl(s, 'u-marta', dBruno.id, [{ species: 'perdiz-vermelha', quantity: 2 }], 'Contagem no ponto de encontro');
  E.validateDecl(s, 'u-marta', dCarla.id);

  go(-7, '07:50');
  for (const b of b17.slice(0, 4)) E.checkIn(s, 'u-rui', 'ent-herdade', b.code, 'código');
  go(-7, '16:30');
  const dH = decl(b17[0].code, [['lebre', 1], ['perdiz-vermelha', 2]], zMonte);
  const dI = decl(b17[1].code, [], zMonte);
  decl(b17[3].code, [['perdiz-vermelha', 1]], zMonte);
  go(-6, '09:00');
  E.validateDecl(s, 'u-rui', dH.id);
  E.validateDecl(s, 'u-rui', dI.id);

  // Future bookings
  go(-12, '11:00');
  ['u-ines', 'u-bruno', 'u-carla', 'u-diogo', 'u-filipa', 'u-goncalo'].forEach((h) => book(h, 'j04')); // full
  ['u-mariana', 'u-nuno'].forEach((h) => book(h, 'j19'));
  // Lottery applications
  go(-10, '18:00');
  for (const h of ['u-carla', 'u-diogo', 'u-goncalo', 'u-helena', 'u-bruno', 'u-filipa', 'u-ines', 'u-joao', 'u-luis', 'u-mariana', 'u-nuno', 'u-olga'])
    E.applyToLottery(s, h, h, 'j06');
  E.applyToLottery(s, 'u-filipa', 'u-filipa', 'j07');
  E.applyToLottery(s, 'u-luis', 'u-luis', 'j07');
  go(-9, '12:00');
  ['u-ana', 'u-bruno', 'u-carla'].forEach((h) => book(h, 'j01'));
  ['u-carla', 'u-filipa'].forEach((h) => book(h, 'j03'));
  ['u-diogo', 'u-helena'].forEach((h) => book(h, 'j02'));
  ['u-diogo'].forEach((h) => book(h, 'j05'));
  ['u-ines', 'u-joao'].forEach((h) => book(h, 'j08'));
  ['u-olga'].forEach((h) => book(h, 'j10'));
  // Expired hold (MB WAY never approved)
  go(-6, '20:00');
  E.createBooking(s, 'u-luis', 'u-luis', 'j08', 'mbway', '912000011');
  // Hunter cancellation already resold (j05): Mariana cancels, Nuno books the resale slot
  go(-6, '21:00');
  const bm = book('u-mariana', 'j05');
  go(-4, '10:00');
  E.cancelByHunter(s, 'u-mariana', bm.id);
  go(-3, '15:00');
  book('u-nuno', 'j05');
  // Entity cancels j19
  go(-2, '09:30');
  E.cancelJornada(s, 'u-marta', 'j19', 'Previsão de chuva intensa');
  // Pending bank transfer with the fixed reference used in AC-A2
  go(0, '05:30');
  const bt = E.createBooking(s, 'u-filipa', 'u-filipa', 'j05', 'transferência');
  const oldCode = bt.code;
  bt.code = 'JR-7K3Q9';
  for (const p of s.payments) if (p.bookingId === bt.id) p.reference = 'JR-7K3Q9-T';
  for (const a of s.audit) if (a.targetId === bt.id && a.after && (a.after as { code?: string }).code === oldCode) (a.after as { code: string }).code = 'JR-7K3Q9';
  for (const a of s.audit) if (a.after && (a.after as { reference?: string }).reference === `${oldCode}-T`) (a.after as { reference: string }).reference = 'JR-7K3Q9-T';

  s.complaints.push({
    id: 'rc-2', kind: 'sugestão', fromUserId: 'u-helena', subject: 'Avisar quando abrir uma jornada',
    text: 'Seria útil receber um aviso quando a minha zona publica jornadas de tordo.', status: 'aberta', createdAt: at(d(-5), '21:10'),
  });
  // Complaint
  s.complaints.push({
    id: 'rc-1', kind: 'reclamação', bookingId: b16[1].id, fromUserId: 'u-bruno', subject: 'Correção da declaração de abates',
    text: 'A entidade corrigiu a minha declaração de 3 para 2 perdizes. Gostaria de perceber o critério usado.', status: 'aberta', createdAt: at(d(-12), '18:00'),
  });

  go(0, '07:30');
  s.mbwayAutoConfirm = true;
  s.currentUserId = null;
  return s;
}
