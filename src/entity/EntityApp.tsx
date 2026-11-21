import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { create } from 'zustand';
import { useMe, useS } from '../store/store';
import * as E from '../domain/engine';
import { BarChart3, CalendarDays, Crosshair, History as HistoryIcon, LayoutDashboard, Map as MapIcon, MessageSquare, Repeat, Users, Wallet } from 'lucide-react';
import { FeedbackPanel } from '../ui/Feedback';
import { cx, Select, SideNav, Wordmark } from '../ui/ui';
import { fmtDateTime } from '../domain/time';
import { Dashboard, ZonesPage, ZoneEditor } from './DashboardZones';
import { JornadasPage, JornadaForm } from './Jornadas';
import { Registrants, FieldOps } from './Operations';
import { Resale, Finance, Reports, History } from './FinanceReports';

export const useZoneFilter = create<{ zoneId: string; set: (z: string) => void }>((set) => ({ zoneId: '', set: (zoneId) => set({ zoneId }) }));

/** Everything the current entity user is allowed to see, narrowed by the zone selector. */
export function useScope() {
  const s = useS();
  const me = useMe()!;
  const zoneId = useZoneFilter((z) => z.zoneId);
  const entity = E.getEntity(s, me.entityId!);
  const allZones = s.zones.filter((z) => z.entityId === entity.id);
  const zones = zoneId ? allZones.filter((z) => z.id === zoneId) : allZones;
  const zoneIds = new Set(zones.map((z) => z.id));
  const jornadas = s.jornadas.filter((j) => zoneIds.has(j.zoneId)).sort((a, b) => E.jornadaStart(a) - E.jornadaStart(b));
  const jIds = new Set(jornadas.map((j) => j.id));
  const bookings = s.bookings.filter((b) => jIds.has(b.jornadaId));
  return { s, me, entity, allZones, zones, jornadas, bookings, zoneId };
}

const NAV = [
  ['painel', 'Painel', LayoutDashboard], ['zonas', 'Zonas', MapIcon], ['jornadas', 'Jornadas', CalendarDays], ['inscritos', 'Inscritos', Users], ['terreno', 'Terreno', Crosshair],
  ['revenda', 'Revenda', Repeat], ['financeiro', 'Financeiro', Wallet], ['relatorios', 'Relatórios', BarChart3], ['historico', 'Histórico', HistoryIcon], ['sugestoes', 'Sugestões', MessageSquare],
] as const;

function Shell({ children }: { children: ReactNode }) {
  const { s, me, entity, allZones, zoneId } = useScope();
  const setZone = useZoneFilter((z) => z.set);
  const pendingZones = allZones.filter((z) => z.validationStatus !== 'validada');
  return (
    <div className="flex min-h-[calc(100vh-24px)]">
      <aside className="w-64 bg-mato-900 flex-none hidden md:flex flex-col">
        <div className="px-5 h-20 flex items-center border-b border-white/[0.06] mb-3"><Wordmark inverse sub="Portal da entidade" /></div>
        <SideNav base="/e" items={NAV} label="Portal da entidade" />
        <div className="mx-3 mb-3 px-3 py-3 rounded-lg bg-white/[0.04] text-xs text-mato-200"><div className="text-stone-100 text-sm">{me.name}</div>Sessão de demonstração</div>
      </aside>
      <div className="flex-1 min-w-0">
        <header className="bg-white border-b border-stone-900/[0.08] px-8 min-h-16 py-3 flex flex-wrap items-center gap-4 justify-between">
          <div>
            <div className="text-[15px] font-medium text-stone-900">{entity.name}</div>
            <div className="text-xs text-stone-500">Entidade {entity.type} · {entity.verificationStatus}{entity.suspended ? ' · suspensa' : ''} · agora <span className="font-code">{fmtDateTime(s.now)}</span></div>
          </div>
          <label className="flex items-center gap-2 text-sm text-stone-600">
            Zona
            <Select value={zoneId} onChange={(e) => setZone(e.target.value)} className="!w-64">
              <option value="">Todas as zonas ({allZones.length})</option>
              {allZones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
            </Select>
          </label>
          <nav className="md:hidden flex flex-wrap gap-1 w-full">
            {NAV.map(([to, label]) => <NavLink key={to} to={`/e/${to}`} className={({ isActive }) => cx('text-xs px-2 py-1 rounded-md', isActive ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-700')}>{label}</NavLink>)}
          </nav>
        </header>
        {(entity.verificationStatus !== 'verificada' || entity.suspended || pendingZones.length > 0) && (
          <div role="alert" className="bg-amber-50 border-b border-amber-900/10 text-amber-950 px-8 py-2.5 text-sm">
            <span className="font-medium">Pendente de validação.</span>{' '}
            {entity.suspended ? 'A entidade está suspensa: não pode publicar jornadas.' :
              entity.verificationStatus !== 'verificada' ? 'A administração da plataforma tem de verificar a entidade antes de poder publicar jornadas.' : ''}
            {pendingZones.length > 0 && ` Zona(s) por validar: ${pendingZones.map((z) => z.name).join(', ')}.`}
          </div>
        )}
        <main className="px-8 py-8 max-w-[1440px]">{children}</main>
      </div>
    </div>
  );
}

export function EntityRoutes() {
  return (
    <Shell>
      <Routes>
        <Route path="painel" element={<Dashboard />} />
        <Route path="zonas" element={<ZonesPage />} />
        <Route path="zonas/:id" element={<ZoneEditor />} />
        <Route path="jornadas" element={<JornadasPage />} />
        <Route path="jornadas/nova" element={<JornadaForm />} />
        <Route path="jornadas/:id/editar" element={<JornadaForm />} />
        <Route path="inscritos" element={<Registrants />} />
        <Route path="terreno" element={<FieldOps />} />
        <Route path="revenda" element={<Resale />} />
        <Route path="financeiro" element={<Finance />} />
        <Route path="relatorios" element={<Reports />} />
        <Route path="historico" element={<History />} />
        <Route path="sugestoes" element={<><H1>Reclamações e sugestões</H1><div className="max-w-xl"><FeedbackPanel /></div></>} />
        <Route path="*" element={<Navigate to="/e/painel" replace />} />
      </Routes>
    </Shell>
  );
}

export function H1({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-6">
      <h1 className="font-display text-[36px] leading-tight text-stone-900">{children}</h1>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}
