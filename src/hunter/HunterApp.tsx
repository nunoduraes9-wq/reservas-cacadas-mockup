import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useMe, useS } from '../store/store';
import { ChevronLeft, MapPin, Search as SearchIcon, Ticket, User } from 'lucide-react';
import { cx, Chip, Mark } from '../ui/ui';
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
    { to: '/c/pesquisa', label: 'Pesquisar', icon: SearchIcon },
    { to: '/c/reservas', label: 'Reservas', icon: Ticket },
    { to: '/c/terreno', label: 'Jornada', icon: MapPin },
    { to: '/c/perfil', label: 'Perfil', icon: User },
  ];
  return (
    <div className="md:py-8 flex justify-center">
      <div className="w-full md:w-[400px] md:h-[820px] md:rounded-[2.25rem] md:border-[10px] md:border-stone-900 md:shadow-[0_8px_24px_rgba(0,0,0,0.10)] bg-stone-50 flex flex-col overflow-hidden min-h-[calc(100vh-24px)] md:min-h-0">
        <header className="bg-white border-b border-stone-900/[0.08] px-4 h-14 flex-none flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mark />
            <div>
              <div className="text-[15px] font-semibold leading-tight text-stone-900">Jornada</div>
              <div className="text-xs text-stone-500 leading-tight">{me?.name}</div>
            </div>
          </div>
          <div className="flex gap-1 items-center">
            {!s.online && <Chip tone="red">Sem rede</Chip>}
            {local > 0 && <Chip tone="amber">{local} por enviar</Chip>}
          </div>
        </header>
        <main className="flex-1 overflow-y-auto">{children}</main>
        <nav className="grid grid-cols-4 border-t border-stone-900/[0.08] bg-white flex-none" aria-label="Navegação principal">
          {tabs.map((t) => (
            <NavLink key={t.to} to={t.to} className={({ isActive }) => cx('flex flex-col items-center gap-1 pt-2 pb-2.5 text-[11px] transition-colors duration-150', isActive ? 'text-mato-700 font-medium' : 'text-stone-500 hover:text-stone-900')}>
              <t.icon aria-hidden size={20} strokeWidth={1.5} />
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
    <div className="px-4 pt-4 pb-3">
      {back && (
        <NavLink to={back} className="inline-flex items-center gap-1 -ml-1 mb-1 text-sm text-stone-500 hover:text-stone-900 transition-colors duration-150">
          <ChevronLeft aria-hidden size={16} strokeWidth={1.5} />Voltar
        </NavLink>
      )}
      <h1 className="text-xl font-medium text-stone-900">{title}</h1>
      {children}
    </div>
  );
}
