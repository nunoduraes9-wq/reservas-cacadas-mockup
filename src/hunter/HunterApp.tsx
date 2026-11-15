import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useMe, useS } from '../store/store';
import { cx, Chip } from '../ui/ui';
import { Search } from './Search';
import { ZonePage, JornadaPage, AdmissionPage } from './Discovery';
import { NewPaymentPage, BookingPaymentPage, ConfirmedPage } from './Payment';
import { MyBookings, BookingDetail } from './Bookings';
import { FieldDay } from './Field';
import { Profile } from './Profile';

function HunterShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const s = useS();
  const local = s.declarations.filter((d) => d.syncStatus === 'local').length;
  const tabs = [
    { to: '/c/pesquisa', label: 'Pesquisar', icon: '🔎' },
    { to: '/c/reservas', label: 'Reservas', icon: '🎫' },
    { to: '/c/terreno', label: 'Jornada', icon: '🌿' },
    { to: '/c/perfil', label: 'Perfil', icon: '👤' },
  ];
  return (
    <div className="md:py-6 flex justify-center">
      <div className="w-full md:w-[400px] md:h-[820px] md:rounded-[2rem] md:border-8 md:border-stone-800 md:shadow-2xl bg-stone-50 flex flex-col overflow-hidden min-h-[calc(100vh-24px)] md:min-h-0">
        <header className="bg-mato-800 text-white px-4 py-2.5 flex items-center justify-between">
          <div>
            <div className="font-bold leading-tight">Jornada</div>
            <div className="text-[11px] text-mato-100">{me?.name}</div>
          </div>
          <div className="flex gap-1 items-center">
            {!s.online && <Chip tone="red">Sem rede</Chip>}
            {local > 0 && <Chip tone="amber">{local} por enviar</Chip>}
          </div>
        </header>
        <main className="flex-1 overflow-y-auto">{children}</main>
        <nav className="grid grid-cols-4 border-t border-stone-200 bg-white" aria-label="Navegação principal">
          {tabs.map((t) => (
            <NavLink key={t.to} to={t.to} className={({ isActive }) => cx('flex flex-col items-center py-2 text-[11px]', isActive ? 'text-mato-800 font-semibold' : 'text-stone-500')}>
              <span aria-hidden className="text-lg leading-none">{t.icon}</span>
              {t.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}

export function HunterRoutes() {
  return (
    <HunterShell>
      <Routes>
        <Route path="pesquisa" element={<Search />} />
        <Route path="zona/:id" element={<ZonePage />} />
        <Route path="jornada/:id" element={<JornadaPage />} />
        <Route path="jornada/:id/admissao" element={<AdmissionPage />} />
        <Route path="jornada/:id/pagamento" element={<NewPaymentPage />} />
        <Route path="reserva/:id/pagamento" element={<BookingPaymentPage />} />
        <Route path="reserva/:id/confirmada" element={<ConfirmedPage />} />
        <Route path="reservas" element={<MyBookings />} />
        <Route path="reserva/:id" element={<BookingDetail />} />
        <Route path="terreno" element={<FieldDay />} />
        <Route path="terreno/:id" element={<FieldDay />} />
        <Route path="perfil" element={<Profile />} />
        <Route path="*" element={<Navigate to="/c/pesquisa" replace />} />
      </Routes>
    </HunterShell>
  );
}

export function PageHead({ title, back, children }: { title: string; back?: string; children?: ReactNode }) {
  return (
    <div className="px-4 pt-3 pb-2">
      {back && <NavLink to={back} className="text-xs text-mato-700">← Voltar</NavLink>}
      <h1 className="text-lg font-bold text-stone-800">{title}</h1>
      {children}
    </div>
  );
}
