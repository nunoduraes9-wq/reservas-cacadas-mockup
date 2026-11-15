import { useEffect, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type SelectHTMLAttributes } from 'react';
import { useStore } from '../store/store';
import { BOOKING_STATUS_LABEL, RESALE_LABEL, type JornadaDisplayStatus } from '../domain/engine';
import type { Booking } from '../domain/types';
import { DECLARATION_STATE_LABEL, type DeclarationState } from '../domain/harvest';

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

export function Banner() {
  return (
    <div role="note" className="sticky top-0 z-[1100] bg-amber-300 text-amber-950 text-center text-xs font-bold tracking-wide py-1">
      PROTÓTIPO — dados fictícios
    </div>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; small?: boolean };
export function Button({ variant = 'primary', small, className, ...p }: BtnProps) {
  return (
    <button
      {...p}
      className={cx(
        'rounded-lg font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-mato-700 disabled:opacity-40 disabled:cursor-not-allowed',
        small ? 'px-2.5 py-1 text-xs' : 'px-4 py-2 text-sm',
        variant === 'primary' && 'bg-mato-700 text-white hover:bg-mato-800',
        variant === 'secondary' && 'bg-white text-mato-800 border border-mato-300 hover:bg-mato-50',
        variant === 'danger' && 'bg-red-700 text-white hover:bg-red-800',
        variant === 'ghost' && 'text-mato-800 hover:bg-mato-50',
        className,
      )}
    />
  );
}

export function Card({ children, className, title, actions }: { children: ReactNode; className?: string; title?: ReactNode; actions?: ReactNode }) {
  return (
    <section className={cx('bg-white rounded-xl border border-stone-200 shadow-sm', className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-2 px-4 pt-3">
          {title && <h2 className="font-semibold text-stone-800">{title}</h2>}
          {actions}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

const TONES = {
  green: 'bg-mato-100 text-mato-800 border-mato-200',
  brown: 'bg-terra-100 text-terra-800 border-terra-200',
  amber: 'bg-amber-100 text-amber-900 border-amber-200',
  red: 'bg-red-100 text-red-800 border-red-200',
  gray: 'bg-stone-100 text-stone-700 border-stone-200',
  blue: 'bg-sky-100 text-sky-800 border-sky-200',
  purple: 'bg-violet-100 text-violet-800 border-violet-200',
};
export type Tone = keyof typeof TONES;
export function Chip({ children, tone = 'gray', className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap', TONES[tone], className)}>{children}</span>;
}

const BOOKING_TONE: Record<Booking['status'], Tone> = {
  pendente_pagamento: 'amber', confirmada: 'green', expirada: 'gray', cancelada_pelo_caçador: 'brown', cancelada_pela_entidade: 'red',
  presente: 'blue', declarada: 'purple', validada: 'green', ausente: 'gray',
};
export function BookingChip({ b }: { b: Booking }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      <Chip tone={BOOKING_TONE[b.status]}>{BOOKING_STATUS_LABEL[b.status]}</Chip>
      {b.resaleStatus && <Chip tone={b.resaleStatus === 'revendida' ? 'green' : b.resaleStatus === 'não_revendida' ? 'gray' : 'amber'}>{RESALE_LABEL[b.resaleStatus]}</Chip>}
    </span>
  );
}

const JORNADA_TONE: Record<JornadaDisplayStatus, Tone> = {
  rascunho: 'gray', publicada: 'green', 'inscrições fechadas': 'amber', 'sorteio realizado': 'purple', completa: 'brown', 'em curso': 'blue', concluída: 'gray', cancelada: 'red',
};
export function JornadaChip({ st }: { st: JornadaDisplayStatus }) {
  return <Chip tone={JORNADA_TONE[st]}>{st.charAt(0).toUpperCase() + st.slice(1)}</Chip>;
}

const DECL_TONE: Record<DeclarationState, Tone> = {
  sem_declaração: 'amber', sem_resposta: 'red', zero_abates: 'blue', declarado: 'purple', validado: 'green', corrigido: 'brown', não_aplicável: 'gray',
};
export function DeclChip({ st }: { st: DeclarationState }) {
  return <Chip tone={DECL_TONE[st]}>{DECLARATION_STATE_LABEL[st]}</Chip>;
}

export function Field({ label, children, hint, error }: { label: string; children: ReactNode; hint?: string; error?: string }) {
  return (
    <label className="block text-sm">
      <span className="block font-medium text-stone-700 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-stone-500 mt-1">{hint}</span>}
      {error && <span className="block text-xs text-red-700 mt-1">{error}</span>}
    </label>
  );
}

const inputCls = 'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-mato-500';
export function Input(p: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={cx(inputCls, p.className)} />;
}
export function Select(p: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...p} className={cx(inputCls, p.className)} />;
}
export function Textarea(p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...p} className={cx(inputCls, p.className)} />;
}

export function Modal({ open, title, children, onClose, footer }: { open: boolean; title: string; children: ReactNode; onClose: () => void; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1200] bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 pt-4 pb-2 font-semibold text-lg text-stone-800">{title}</div>
        <div className="px-5 pb-4 text-sm text-stone-700 space-y-3">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-stone-200 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

export function Toast() {
  const toast = useStore((st) => st.toast);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => useStore.setState({ toast: null }), 4500);
    return () => clearTimeout(t);
  }, [toast]);
  if (!toast) return null;
  return (
    <div role="status" className={cx('fixed z-[1300] left-1/2 -translate-x-1/2 bottom-6 max-w-md w-[92%] rounded-lg px-4 py-3 text-sm shadow-lg', toast.kind === 'erro' ? 'bg-red-700 text-white' : 'bg-mato-800 text-white')}>
      {toast.text}
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { id: T; label: ReactNode }[] }) {
  return (
    <div role="tablist" className="flex gap-1 border-b border-stone-200 overflow-x-auto">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={cx('px-3 py-2 text-sm whitespace-nowrap border-b-2 -mb-px', value === t.id ? 'border-mato-700 text-mato-800 font-semibold' : 'border-transparent text-stone-500 hover:text-stone-800')}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="text-center text-sm text-stone-500 py-8">{children}</div>;
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-stone-200 p-4">
      <div className="text-xs uppercase tracking-wide text-stone-500">{label}</div>
      <div className="text-2xl font-bold text-stone-800 mt-1">{value}</div>
      {sub && <div className="text-xs text-stone-500 mt-1">{sub}</div>}
    </div>
  );
}

export function Table({ head, rows, empty = 'Sem registos.' }: { head: ReactNode[]; rows: ReactNode[][]; empty?: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs uppercase text-stone-500 border-b border-stone-200">
            {head.map((h, i) => <th key={i} className="py-2 pr-3 font-medium">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={head.length} className="py-6 text-center text-stone-500">{empty}</td></tr>}
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-stone-100 align-top">
              {r.map((c, j) => <td key={j} className="py-2 pr-3">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Bar({ label, value, max, text }: { label: string; value: number; max: number; text?: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="text-sm">
      <div className="flex justify-between"><span>{label}</span><span className="text-stone-600">{text ?? value}</span></div>
      <div className="h-2 bg-stone-100 rounded"><div className="h-2 bg-mato-500 rounded" style={{ width: `${Math.min(100, pct)}%` }} /></div>
    </div>
  );
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
