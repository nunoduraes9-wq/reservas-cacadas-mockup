import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pause, Play, SlidersHorizontal, X } from 'lucide-react';
import { useStore, useS, useAct } from '../store/store';
import * as E from '../domain/engine';
import { DAY, fmtDateTime, HOUR, MIN, weekday, ymd } from '../domain/time';
import { eur } from '../domain/money';
import { Button, Select, cx } from './ui';
import { jornadaTitle } from './helpers';

export const clockState = { running: true };

/** Advances the simulated clock in real time (1 s per s) while running. */
export function ClockRunner() {
  const tick = useStore((st) => st.tick);
  const [running] = useClockRunning();
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => tick(1000), 1000);
    return () => clearInterval(t);
  }, [running, tick]);
  return null;
}

/** Follows the device's real connection too: losing the network on the phone switches the app to "Sem rede". */
export function NetworkWatcher() {
  const act = useAct();
  useEffect(() => {
    const on = () => act((d) => E.setOnline(d, true), 'Voltou a ter rede.');
    const off = () => act((d) => E.setOnline(d, false));
    if (!navigator.onLine) off();
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, [act]);
  return null;
}

let listeners: ((v: boolean) => void)[] = [];
export function useClockRunning(): [boolean, (v: boolean) => void] {
  const [v, setV] = useState(clockState.running);
  useEffect(() => {
    listeners.push(setV);
    return () => { listeners = listeners.filter((l) => l !== setV); };
  }, []);
  return [v, (nv: boolean) => { clockState.running = nv; listeners.forEach((l) => l(nv)); }];
}

export function homeFor(role: string) {
  return role === 'hunter' ? '/c/pesquisa' : role === 'entity' ? '/e/painel' : '/a/visao';
}

export function DemoMenu() {
  const [open, setOpen] = useState(false);
  const s = useS();
  const act = useAct();
  const reset = useStore((st) => st.reset);
  const nav = useNavigate();
  const [running, setRunning] = useClockRunning();
  const [jid, setJid] = useState('');

  const upcoming = s.jornadas
    .filter((j) => j.status === 'publicada' && E.jornadaEnd(j) > s.now)
    .sort((a, b) => E.jornadaStart(a) - E.jornadaStart(b));
  const pendingPayments = s.payments.filter((p) => p.status === 'pendente');
  const jump = (ms: number) => act((d) => E.advanceTo(d, d.now + ms));

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed z-[1150] right-3 bottom-20 md:bottom-4 inline-flex items-center gap-2 h-9 rounded-lg bg-stone-900 text-stone-100 shadow-[0_8px_24px_rgba(0,0,0,0.12)] px-3 text-sm font-medium transition-colors duration-150 hover:bg-stone-800"
        aria-expanded={open}
      >
        <SlidersHorizontal aria-hidden size={16} strokeWidth={1.5} />Demo
      </button>
      {open && (
        <aside className="fixed z-[1150] right-3 bottom-32 md:bottom-16 w-[340px] max-w-[94vw] max-h-[75vh] overflow-auto rounded-2xl bg-stone-900 text-stone-100 border border-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.18)] p-4 text-sm space-y-4" aria-label="Menu de demonstração">
          <div className="flex justify-between items-center">
            <span className="font-medium">Menu de demonstração</span>
            <button onClick={() => setOpen(false)} aria-label="Fechar" className="text-stone-400 hover:text-white transition-colors duration-150"><X aria-hidden size={16} strokeWidth={1.5} /></button>
          </div>

          <section className="space-y-2">
            <div className="text-xs text-stone-400">Utilizador</div>
            <Select
              value={s.currentUserId ?? ''}
              onChange={(e) => {
                const id = e.target.value;
                const u = s.users.find((x) => x.id === id);
                act((d) => { d.currentUserId = id || null; });
                nav(u ? homeFor(u.role) : '/');
              }}
              className="!text-stone-900"
            >
              <option value="">— Ecrã de entrada —</option>
              <optgroup label="Caçadores">{s.users.filter((u) => u.role === 'hunter').map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</optgroup>
              <optgroup label="Entidades">{s.users.filter((u) => u.role === 'entity').map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</optgroup>
              <optgroup label="Administração">{s.users.filter((u) => u.role === 'admin').map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</optgroup>
            </Select>
          </section>

          <section className="space-y-2">
            <div className="text-xs text-stone-400">Relógio simulado</div>
            <div className="font-mono text-base">{fmtDateTime(s.now)} <span className="text-stone-400 text-xs">({weekday(ymd(s.now))})</span></div>
            <div className="flex flex-wrap gap-2">
              <Button small variant="secondary" onClick={() => jump(15 * MIN)}>+15 min</Button>
              <Button small variant="secondary" onClick={() => jump(HOUR)}>+1 h</Button>
              <Button small variant="secondary" onClick={() => jump(DAY)}>+1 dia</Button>
              <Button small variant="secondary" onClick={() => jump(48 * HOUR)}>+48 h</Button>
              <Button small variant="ghost" className="!text-stone-200" onClick={() => setRunning(!running)}>{running ? <><Pause aria-hidden size={14} strokeWidth={1.5} />Pausar</> : <><Play aria-hidden size={14} strokeWidth={1.5} />Retomar</>}</Button>
            </div>
            <div className="flex gap-2">
              <Select value={jid} onChange={(e) => setJid(e.target.value)} className="!text-stone-900 !py-1 text-xs" aria-label="Jornada">
                <option value="">Escolha uma jornada…</option>
                {upcoming.map((j) => <option key={j.id} value={j.id}>{jornadaTitle(s, j)} {j.startTime}</option>)}
              </Select>
            </div>
            <div className="flex gap-2">
              <Button small variant="secondary" disabled={!jid} onClick={() => {
                const j = s.jornadas.find((x) => x.id === jid)!;
                act((d) => E.advanceTo(d, Math.max(d.now, E.jornadaStart(j))), 'Relógio movido para o início da jornada.');
              }}>Ir para a data da jornada (início)</Button>
              <Button small variant="secondary" disabled={!jid} onClick={() => {
                const j = s.jornadas.find((x) => x.id === jid)!;
                act((d) => E.advanceTo(d, Math.max(d.now, E.jornadaEnd(j) + MIN)), 'Relógio movido para o fim da jornada.');
              }}>Fim</Button>
            </div>
          </section>

          <section className="space-y-2">
            <div className="text-xs text-stone-400">Rede (modo offline)</div>
            <div className="flex gap-2">
              <button onClick={() => act((d) => E.setOnline(d, true), 'Online: declarações pendentes sincronizadas.')} className={cx('flex-1 rounded-lg h-8 font-medium transition-colors duration-150', s.online ? 'bg-stone-100 text-stone-900' : 'bg-stone-800 text-stone-300 hover:bg-stone-700')}>Online</button>
              <button onClick={() => act((d) => E.setOnline(d, false))} className={cx('flex-1 rounded-lg h-8 font-medium transition-colors duration-150', !s.online ? 'bg-red-700 text-white' : 'bg-stone-800 text-stone-300 hover:bg-stone-700')}>Sem rede</button>
            </div>
          </section>

          <section className="space-y-2">
            <div className="text-xs text-stone-400">Pagamentos</div>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={s.mbwayAutoConfirm} onChange={(e) => act((d) => { d.mbwayAutoConfirm = e.target.checked; })} />
              Confirmar MB WAY automaticamente após 5 s
            </label>
            {pendingPayments.length === 0 && <div className="text-xs text-stone-400">Sem pagamentos pendentes.</div>}
            {pendingPayments.map((p) => {
              const b = s.bookings.find((x) => x.id === p.bookingId)!;
              return (
                <div key={p.id} className="flex items-center justify-between gap-2 bg-stone-800 rounded-lg px-2 py-1.5">
                  <div className="text-xs">
                    <div className="font-mono">{p.reference}</div>
                    <div className="text-stone-400">{p.method === 'mbway' ? 'MB WAY' : 'Transferência'} · {eur(p.amount)} · {E.userName(s, b.hunterId)}</div>
                  </div>
                  <Button small onClick={() => act((d) => E.confirmPayment(d, E.SYSTEM, p.id), 'Pagamento confirmado.')}>
                    {p.method === 'mbway' ? 'Confirmar' : 'Recebida'}
                  </Button>
                </div>
              );
            })}
          </section>

          <section>
            <Button variant="danger" className="w-full" onClick={() => { reset(); setRunning(true); }}>Repor dados de demonstração</Button>
          </section>
        </aside>
      )}
    </>
  );
}
