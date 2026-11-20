import type { SpeciesCalendar } from './species';
// Domain model (§4). All money values are integer cents. All instants are epoch milliseconds.

export type Role = 'hunter' | 'entity' | 'admin';

export interface User {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone: string;
  entityId?: string;
}

export interface HunterProfile {
  userId: string;
  nif: string;
  licenceNumber: string;
  licenceValidUntil: string; // YYYY-MM-DD
  insuranceValidUntil: string; // YYYY-MM-DD
  municipalityOfResidence: string;
  associationMemberOf: string[]; // entityIds
  friends?: string[]; // userIds de outros caçadores, vindos dos contactos do telemóvel
}

export type DocumentType = 'carta_caçador' | 'licença' | 'seguro' | 'outro';

export interface Doc {
  id: string;
  ownerUserId: string;
  type: DocumentType;
  fileName: string;
  validUntil: string; // YYYY-MM-DD, lida do próprio documento
  uploadedAt: number;
  status?: 'verificado' | 'rejeitado'; // sem estado = documento antigo, conta como verificado
  number?: string;
  holderName?: string;
  rejectReason?: string;
}

export type ZoneType = 'municipal' | 'turística';

export interface ManagingEntity {
  id: string;
  name: string;
  type: ZoneType;
  nif: string;
  contact: string;
  verificationStatus: 'pendente' | 'verificada' | 'rejeitada';
  suspended?: boolean;
  rejectionReason?: string;
  iban: string;
  documents: string[]; // file names (mock)
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Zone {
  id: string;
  entityId: string;
  name: string;
  processCode: string; // código de processo da zona no ICNF, ex. "9101-ICNF"
  calendar: SpeciesCalendar[]; // período e dias de caça de cada espécie na zona
  type: ZoneType;
  region: string;
  municipality: string;
  perimeter: [number, number][]; // [lat, lng] ring (simplified GeoJSON polygon)
  meetingPoint: LatLng & { description: string };
  species: string[];
  modalities: string[];
  photos: string[];
  rules: string;
  access: string;
  includedServices: string[];
  validationStatus: 'pendente' | 'validada' | 'rejeitada';
  rejectionReason?: string;
}

export type CriterionType = 'licença_válida' | 'seguro_válido' | 'residente_município' | 'sócio_entidade';

export interface Criterion {
  type: CriterionType;
  municipality?: string; // for residente_município
}

export interface SpeciesLimit {
  species: string;
  max: number;
}

export interface Extra {
  id: string;
  label: string;
  price: number; // cents, por caçador
}

export type JornadaBaseStatus = 'rascunho' | 'publicada' | 'cancelada';

export interface Jornada {
  id: string;
  zoneId: string;
  season: string;
  species: string[];
  modality: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  slots: number;
  admissionCriteria: Criterion[];
  admissionMode: 'imediata' | 'sorteio';
  applicationDeadline?: number;
  lotteryAt?: number;
  lotteryDrawnAt?: number;
  lotterySeed?: number;
  basePrice: number; // cents, preço para o público geral
  groupPrices?: { residente?: number; sócio?: number }; // preço próprio para residentes / sócios
  extras?: Extra[];
  cancellationPolicyText: string;
  limitsText: string;
  limits: SpeciesLimit[];
  status: JornadaBaseStatus;
  cancelledAt?: number;
}

export type PriorityGroup = 'residente' | 'sócio' | 'geral';

export interface Application {
  id: string;
  jornadaId: string;
  hunterId: string;
  priorityGroup: PriorityGroup;
  status: 'submetida' | 'selecionada' | 'não selecionada' | 'expirada';
  drawPosition?: number; // position among selected
  reservePosition?: number; // position on the reserve list
  createdAt: number;
  offeredBookingId?: string;
}

export type BookingStatus =
  | 'pendente_pagamento'
  | 'confirmada'
  | 'expirada'
  | 'cancelada_pelo_caçador'
  | 'cancelada_pela_entidade'
  | 'presente'
  | 'declarada'
  | 'validada'
  | 'ausente';

export type PaymentMethod = 'mbway' | 'transferência';

export type ResaleStatus = 'aguarda_revenda' | 'revendida' | 'não_revendida';

export interface Booking {
  id: string;
  code: string;
  jornadaId: string;
  hunterId: string;
  basePrice: number;
  hunterFee: number;
  totalPaid: number;
  status: BookingStatus;
  paymentMethod?: PaymentMethod;
  holdExpiresAt: number;
  createdAt: number;
  confirmedAt?: number;
  cancelledAt?: number;
  cancelledBy?: string;
  resaleOfBookingId?: string;
  resaleStatus?: ResaleStatus;
  resoldToBookingId?: string;
  applicationId?: string;
  jornadaPrice?: number; // preço da jornada sem extras (basePrice = jornadaPrice + extras)
  extras?: Extra[];
  bookedBy?: string; // quem fez a reserva, quando foi feita por um amigo
  groupId?: string; // reservas feitas em conjunto e pagas de uma vez
}

export interface Payment {
  id: string;
  bookingId: string;
  method: PaymentMethod;
  amount: number;
  reference: string;
  phone?: string;
  status: 'pendente' | 'confirmado' | 'expirado';
  createdAt: number;
  autoConfirmAt?: number;
  confirmedAt?: number;
}

export interface Attendance {
  bookingId: string;
  status: 'presente' | 'ausente';
  checkedInAt: number;
  method: 'código' | 'qr';
}

export interface HarvestEntry {
  species: string;
  quantity: number;
}

export type DeclarationValidation = 'declarado' | 'validado' | 'corrigido';

export interface HarvestDeclaration {
  id: string;
  bookingId: string;
  entries: HarvestEntry[];
  zeroHarvest: boolean;
  location: LatLng & { source: 'gps' | 'mapa' };
  declaredAt: number;
  syncStatus: 'local' | 'sincronizado';
  syncedAt?: number;
  validationStatus: DeclarationValidation;
  validatedBy?: string;
  validatedAt?: number;
  correction?: { before: HarvestEntry[]; after: HarvestEntry[]; reason: string };
}

export type LedgerType =
  | 'pagamento'
  | 'comissão_caçador'
  | 'comissão_entidade'
  | 'reembolso'
  | 'penalização_entidade'
  | 'retenção_plataforma'
  | 'valor_entidade';

export interface LedgerEntry {
  id: string;
  bookingId: string;
  type: LedgerType;
  amount: number; // cents, signed (negative = reversal)
  party: 'caçador' | 'entidade' | 'plataforma';
  at: number;
  note?: string;
  processedAt?: number; // refunds: when the admin marked it as paid out
}

export interface Complaint {
  id: string;
  kind?: 'reclamação' | 'sugestão';
  bookingId?: string; // sem reserva = sobre a aplicação
  fromUserId: string;
  subject: string;
  text: string;
  status: 'aberta' | 'em análise' | 'resolvida';
  resolutionNote?: string;
  createdAt: number;
}

export interface AuditEntry {
  id: string;
  at: number;
  actorUserId: string;
  action: string;
  targetType: string;
  targetId: string;
  before?: unknown;
  after?: unknown;
  note?: string;
}

export interface AppState {
  version: number;
  now: number;
  online: boolean;
  mbwayAutoConfirm: boolean;
  currentUserId: string | null;
  seq: number;
  users: User[];
  hunterProfiles: HunterProfile[];
  documents: Doc[];
  entities: ManagingEntity[];
  zones: Zone[];
  jornadas: Jornada[];
  applications: Application[];
  bookings: Booking[];
  payments: Payment[];
  attendance: Attendance[];
  declarations: HarvestDeclaration[];
  ledger: LedgerEntry[];
  complaints: Complaint[];
  audit: AuditEntry[];
}
