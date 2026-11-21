import { useEffect, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type SelectHTMLAttributes } from 'react';
import { NavLink } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { useStore } from '../store/store';
import { BOOKING_STATUS_LABEL, RESALE_LABEL, type JornadaDisplayStatus } from '../domain/engine';
import type { Booking } from '../domain/types';
import { DECLARATION_STATE_LABEL, type DeclarationState } from '../domain/harvest';

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

export function Banner() {
  return (
    <div role="note" className="sticky top-0 z-[1100] bg-stone-900 text-stone-300 text-center text-xs py-1">
      <span className="font-medium text-amber-300">Protótipo</span> · dados fictícios
    </div>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; small?: boolean };
export function Button({ variant = 'primary', small, className, ...p }: BtnProps) {
  return (
    <button
      {...p}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-mato-600 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100',
        small ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-sm',
        variant === 'primary' && 'bg-mato-700 text-white hover:bg-mato-800',
        variant === 'secondary' && 'bg-white text-stone-800 border border-stone-900/10 hover:bg-stone-100',
        variant === 'danger' && 'bg-white text-red-700 border border-red-700/25 hover:bg-red-50',
        variant === 'ghost' && 'text-stone-700 hover:bg-stone-100',
        className,
      )}
    />
  );
}

export function Card({ children, className, title, actions }: { children: ReactNode; className?: string; title?: ReactNode; actions?: ReactNode }) {
  return (
    <section className={cx('bg-white rounded-xl border border-stone-900/[0.08] shadow-[0_1px_2px_rgba(31,27,22,0.04)]', className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-2 px-4 pt-4">
          {title && <h2 className="text-sm font-medium text-stone-900">{title}</h2>}
          {actions}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

/** Status tags are quiet: neutral text with one small dot that carries the meaning. */
const DOTS = {
  green: 'bg-mato-600',
  amber: 'bg-amber-500',
  red: 'bg-red-600',
  blue: 'bg-stone-700',
  purple: 'bg-stone-500',
  brown: 'bg-terra-500',
  gray: 'bg-stone-300',
};
export type Tone = keyof typeof DOTS;
export function Chip({ children, tone = 'gray', className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-md bg-stone-100 px-2 py-0.5 text-xs text-stone-700 whitespace-nowrap', className)}>
      <span aria-hidden className={cx('h-1.5 w-1.5 rounded-full flex-none', DOTS[tone])} />
      {children}
    </span>
  );
}
/** A plain tag without status meaning, like a species or a modality. */
export function Tag({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center rounded-md border border-stone-900/10 px-2 py-0.5 text-xs text-stone-600 whitespace-nowrap">{children}</span>;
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
      <span className="block text-stone-700 mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-xs text-stone-500 mt-1">{hint}</span>}
      {error && <span className="block text-xs text-red-700 mt-1">{error}</span>}
    </label>
  );
}

const inputCls = 'w-full h-10 rounded-lg border border-stone-900/15 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 transition-colors duration-150 hover:border-stone-900/25 focus:outline-none focus:border-mato-600 focus:ring-2 focus:ring-mato-600/20';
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
    <div className="fixed inset-0 z-[1200] bg-stone-950/40 flex items-center justify-center p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className="bg-white rounded-2xl border border-stone-900/10 shadow-[0_8px_24px_rgba(0,0,0,0.08)] w-full max-w-md max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 pt-5 pb-2 text-lg font-medium text-stone-900">{title}</div>
        <div className="px-6 pb-5 text-sm text-stone-700 space-y-3">{children}</div>
        {footer && <div className="px-6 py-4 border-t border-stone-900/[0.08] flex justify-end gap-2">{footer}</div>}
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
    <div role="status" className={cx('fixed z-[1300] left-1/2 -translate-x-1/2 bottom-6 max-w-md w-[92%] rounded-lg px-4 py-3 text-sm shadow-[0_8px_24px_rgba(0,0,0,0.12)]', toast.kind === 'erro' ? 'bg-red-700 text-white' : 'bg-stone-900 text-stone-100')}>
      {toast.text}
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { id: T; label: ReactNode }[] }) {
  return (
    <div role="tablist" className="flex gap-4 border-b border-stone-900/[0.08] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={cx('py-2 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors duration-150', value === t.id ? 'border-mato-700 text-stone-900 font-medium' : 'border-transparent text-stone-500 hover:text-stone-800')}>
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
    <div className="bg-white rounded-xl border border-stone-900/[0.08] p-5">
      <div className="text-sm text-stone-500">{label}</div>
      <div className="font-display text-[36px] leading-none text-stone-900 mt-3 tabular-nums">{value}</div>
      {sub && <div className="text-xs text-stone-500 mt-2">{sub}</div>}
    </div>
  );
}

const NUMERIC = /^[−+-]?\s*[\d\s.,]+\s*(€|%|h)?$/;
const isNumericCell = (c: ReactNode) => typeof c === 'number' || (typeof c === 'string' && c.trim() !== '' && NUMERIC.test(c.trim()));

export function Table({ head, rows, empty = 'Sem registos' }: { head: ReactNode[]; rows: ReactNode[][]; empty?: string }) {
  // A column is numeric when every filled cell in it is a number or an amount.
  const numeric = head.map((_, j) => rows.length > 0 && rows.every((r) => r[j] === '' || r[j] === '—' || r[j] == null || isNumericCell(r[j])) && rows.some((r) => isNumericCell(r[j])));
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-stone-500 border-b border-stone-900/[0.08]">
            {head.map((h, i) => <th key={i} className={cx('py-2 pr-4 last:pr-0 font-normal', numeric[i] && 'text-right')}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={head.length} className="py-6 text-center text-stone-500">{empty}</td></tr>}
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-stone-900/[0.05] align-top hover:bg-stone-50 transition-colors duration-150">
              {r.map((c, j) => <td key={j} className={cx('py-2.5 pr-4 last:pr-0', numeric[j] && 'text-right tabular-nums whitespace-nowrap')}>{c}</td>)}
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
      <div className="flex justify-between mb-1.5"><span className="text-stone-700">{label}</span><span className="font-code text-xs text-stone-500 tabular-nums">{text ?? value}</span></div>
      <div className="h-1.5 bg-stone-100 rounded-full"><div className="h-1.5 bg-mato-600 rounded-full" style={{ width: `${Math.min(100, pct)}%` }} /></div>
    </div>
  );
}

/** The product mark: a loden seal with brass contour lines, like an embossed badge. */
export function Mark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 28 28" width={size} height={size} className={cx('flex-none', className)} fill="none">
      <rect x="0.5" y="0.5" width="27" height="27" rx="7" fill="#24382c" stroke="#a8823c" strokeOpacity="0.55" />
      <path d="M6 17.5c3-3.4 6-3.9 8.2-1.7s5.4 1.7 7.8-1.6" stroke="#d2b77c" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M6 12.5c3-3.4 6-3.9 8.2-1.7s5.4 1.7 7.8-1.6" stroke="#f2ead8" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M8 21.5c2.4-1.8 4.6-2 6.4-.9s4 .9 5.6-.8" stroke="#f2ead8" strokeOpacity="0.3" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

/** Wordmark used by the shells. `inverse` is for dark loden surfaces. */
export function Wordmark({ sub, inverse }: { sub: string; inverse?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <Mark />
      <div>
        <div className={cx('font-display text-[20px] leading-none', inverse ? 'text-stone-50' : 'text-stone-900')}>Jornada</div>
        <div className={cx('text-xs leading-tight mt-1', inverse ? 'text-mato-200' : 'text-stone-500')}>{sub}</div>
      </div>
    </div>
  );
}

/** Side navigation shared by the entity portal and the backoffice, on a loden panel. */
export function SideNav({ base, items, label }: { base: string; items: readonly (readonly [string, string, LucideIcon])[]; label: string }) {
  return (
    <nav className="flex-1 px-3 space-y-0.5" aria-label={label}>
      {items.map(([to, text, Icon]) => (
        <NavLink key={to} to={`${base}/${to}`}
          className={({ isActive }) => cx('relative flex items-center gap-3 h-10 rounded-lg px-3 text-sm transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-latao-300',
            isActive ? 'bg-white/[0.08] text-stone-50 font-medium' : 'text-mato-200 hover:bg-white/[0.05] hover:text-stone-50')}>
          {({ isActive }) => (
            <>
              {isActive && <span aria-hidden className="absolute left-0 top-2 bottom-2 w-[2px] rounded-full bg-latao-300" />}
              <Icon aria-hidden size={18} strokeWidth={1.5} />
              {text}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

/** Large figure set in the serif, used for prices and key numbers. */
export function Figure({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('font-display tabular-nums tracking-[-0.01em]', className)}>{children}</span>;
}

/** A thin meter for occupancy: filled share in loden, the rest as a hairline track. */
export function Meter({ value, max, className }: { value: number; max: number; className?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className={cx('h-1 rounded-full bg-stone-900/[0.08] overflow-hidden', className)} role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <div className="h-full rounded-full bg-mato-600" style={{ width: `${pct}%` }} />
    </div>
  );
}

export const cap =(s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Shown next to an action that needs the network while the app is offline. */
export function OfflineHint({ what = 'Esta ação' }: { what?: string }) {
  return (
    <p className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
      <span aria-hidden className="h-1.5 w-1.5 flex-none rounded-full bg-amber-600" />
      Sem rede: {what.charAt(0).toLowerCase() + what.slice(1)} fica disponível quando voltar a ter rede.
    </p>
  );
}
