// §5.5 Harvest-declaration rules.
import { HOUR } from './time';
import type { HarvestDeclaration, HarvestEntry, SpeciesLimit } from './types';

export const DECLARATION_DEADLINE_HOURS = 48; // [ASSUMPTION A7]

export function cleanEntries(entries: HarvestEntry[]): HarvestEntry[] {
  return entries.filter((e) => e.quantity > 0).map((e) => ({ species: e.species, quantity: Math.floor(e.quantity) }));
}

/** Returns an error message (pt-PT) or null when the declaration content is valid. */
export function validateDeclarationInput(entries: HarvestEntry[], zeroHarvest: boolean, allowedSpecies: string[]): string | null {
  const clean = cleanEntries(entries);
  if (entries.some((e) => e.quantity < 0)) return 'As quantidades não podem ser negativas.';
  if (zeroHarvest && clean.length > 0) return 'Uma declaração de zero abates não pode ter quantidades.';
  if (!zeroHarvest && clean.length === 0) return 'Indique pelo menos um abate ou escolha "Zero abates".';
  const bad = clean.find((e) => !allowedSpecies.includes(e.species));
  if (bad) return `A espécie "${bad.species}" não é permitida nesta jornada.`;
  return null;
}

/** Warnings (don't block) when a quantity exceeds the jornada limit. */
export function limitWarnings(entries: HarvestEntry[], limits: SpeciesLimit[]): string[] {
  return cleanEntries(entries).flatMap((e) => {
    const l = limits.find((x) => x.species === e.species);
    return l && e.quantity > l.max ? [`${e.quantity} × ${e.species} excede o limite de ${l.max} por caçador.`] : [];
  });
}

export function canValidate(d: HarvestDeclaration): boolean {
  return d.validationStatus === 'declarado' && d.syncStatus === 'sincronizado';
}

export function validateDeclaration(d: HarvestDeclaration, by: string, now: number): HarvestDeclaration {
  if (!canValidate(d)) throw new Error('Só é possível validar declarações sincronizadas e por validar.');
  return { ...d, validationStatus: 'validado', validatedBy: by, validatedAt: now };
}

export function correctDeclaration(d: HarvestDeclaration, after: HarvestEntry[], reason: string, by: string, now: number): HarvestDeclaration {
  if (!reason.trim()) throw new Error('O motivo da correção é obrigatório.');
  if (d.syncStatus !== 'sincronizado') throw new Error('A declaração ainda não foi sincronizada.');
  if (d.validationStatus === 'corrigido') throw new Error('A declaração já foi corrigida.');
  const clean = cleanEntries(after);
  return {
    ...d,
    validationStatus: 'corrigido',
    validatedBy: by,
    validatedAt: now,
    correction: { before: d.entries, after: clean, reason: reason.trim() },
    entries: d.entries, // declared values stay untouched; validated values live in correction.after
  };
}

/** Entries the entity considers final: corrected values when corrected, declared otherwise. */
export function validatedEntries(d: HarvestDeclaration): HarvestEntry[] | null {
  if (d.validationStatus === 'corrigido') return d.correction!.after;
  if (d.validationStatus === 'validado') return d.entries;
  return null;
}

export function isZero(entries: HarvestEntry[]): boolean {
  return cleanEntries(entries).length === 0;
}

export type DeclarationState =
  | 'sem_declaração' // attended, still within the deadline
  | 'sem_resposta' // attended, deadline passed, nothing declared
  | 'zero_abates'
  | 'declarado'
  | 'validado'
  | 'corrigido'
  | 'não_aplicável'; // not present

/**
 * Overall declaration state for a booking. Zero harvest and no answer are always distinct (§5.5).
 */
export function declarationState(
  attended: boolean,
  decl: HarvestDeclaration | undefined,
  jornadaEnd: number,
  now: number,
): DeclarationState {
  if (decl) {
    if (decl.validationStatus === 'corrigido') return 'corrigido';
    if (decl.validationStatus === 'validado') return decl.zeroHarvest ? 'zero_abates' : 'validado';
    return decl.zeroHarvest ? 'zero_abates' : 'declarado';
  }
  if (!attended) return 'não_aplicável';
  return now > jornadaEnd + DECLARATION_DEADLINE_HOURS * HOUR ? 'sem_resposta' : 'sem_declaração';
}

export const DECLARATION_STATE_LABEL: Record<DeclarationState, string> = {
  sem_declaração: 'Por declarar',
  sem_resposta: 'Sem resposta',
  zero_abates: 'Zero abates',
  declarado: 'Declarado',
  validado: 'Validado',
  corrigido: 'Corrigido',
  não_aplicável: '—',
};
