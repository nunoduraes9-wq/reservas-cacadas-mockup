import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { Banner, Toast, Chip, Mark } from './ui/ui';
import { Topo } from './ui/Topo';
import { ClockRunner, DemoMenu, NetworkWatcher, homeFor } from './ui/DemoMenu';
import { useAct, useS } from './store/store';
import { profileOf } from './domain/engine';
import { HunterRoutes } from './hunter/HunterApp';
import { EntityRoutes } from './entity/EntityApp';
import { AdminRoutes } from './admin/AdminApp';
import type { Role } from './domain/types';
import { SEED_TODAY } from './domain/seed';

function Login() {
  const s = useS();
  const act = useAct();
  const nav = useNavigate();
  const choose = (id: string, role: Role) => {
    act((d) => { d.currentUserId = id; });
    nav(homeFor(role));
  };
  const hunterNote = (id: string) => {
    const p = profileOf(s, id)!;
    const notes: string[] = [];
    if (p.insuranceValidUntil < SEED_TODAY) notes.push('seguro expirado');
    if (p.municipalityOfResidence === 'Vale Fictício') notes.push('residente em Vale Fictício');
    if (p.associationMemberOf.length) notes.push('sócio da Herdade');
    return notes;
  };
  const col = (role: Role, title: string, desc: string) => (
    <section className="bg-white rounded-2xl border border-stone-900/[0.08] p-5">
      <h2 className="font-display text-[24px] text-stone-900">{title}</h2>
      <p className="text-sm text-stone-500 mt-0.5 mb-4">{desc}</p>
      <ul className="-mx-2 space-y-0.5">
        {s.users.filter((u) => u.role === role).map((u) => (
          <li key={u.id}>
            <button onClick={() => choose(u.id, role)} className="w-full text-left rounded-lg px-2 py-2 transition-colors duration-150 hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-mato-600">
              <div className="text-sm text-stone-900">{u.name}</div>
              {role === 'hunter' && <div className="flex gap-1 flex-wrap mt-1">{hunterNote(u.id).map((n) => <Chip key={n} tone={n.includes('expirado') ? 'red' : 'brown'}>{n}</Chip>)}</div>}
              {role === 'entity' && (() => {
                const e = s.entities.find((x) => x.id === u.entityId)!;
                return <div className="text-xs text-stone-500">{e.name} · {e.verificationStatus}</div>;
              })()}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
  return (
    <main>
      <section className="relative bg-mato-900 text-stone-50 overflow-hidden">
        <div className="absolute inset-0 opacity-90"><Topo seed="jornada-capa" /></div>
        <div className="absolute inset-0 bg-gradient-to-r from-mato-900 via-mato-900/85 to-mato-900/20" />
        <div className="relative max-w-6xl mx-auto px-6 py-16 md:py-24">
          <div className="flex items-center gap-2.5 mb-10"><Mark size={32} /><span className="font-display text-[24px]">Jornada</span></div>
          <h1 className="font-display text-[40px] md:text-[56px] leading-[1.04] tracking-[-0.02em] max-w-2xl">Encontrar uma caçada, reservar o lugar e registar o resultado</h1>
          <p className="text-[18px] leading-7 text-mato-100 mt-5 max-w-xl">Zonas de caça municipais e turísticas, com vagas, preço e condições claras. Para o caçador, para a entidade gestora e para o setor</p>
          <div className="mt-8 h-px w-24 bg-latao-300/70" />
        </div>
      </section>
      <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="flex items-baseline justify-between gap-4 mb-6">
        <h2 className="font-display text-[28px] text-stone-900">Entrar na demonstração</h2>
        <p className="text-sm text-stone-500">Entrada simulada, sem palavra-passe</p>
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        {col('hunter', 'Caçador', 'App móvel: pesquisar, reservar, pagar e declarar abates.')}
        {col('entity', 'Entidade gestora', 'Portal: zonas, jornadas, inscritos, terreno e finanças.')}
        {col('admin', 'Administração', 'Backoffice: verificação, pagamentos, comissões e auditoria.')}
      </div>
      </div>
    </main>
  );
}

export function RequireRole({ role, children }: { role: Role; children: React.ReactNode }) {
  const s = useS();
  const me = s.users.find((u) => u.id === s.currentUserId);
  if (!me || me.role !== role) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <>
      <Banner />
      <ClockRunner />
      <NetworkWatcher />
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/c/*" element={<RequireRole role="hunter"><HunterRoutes /></RequireRole>} />
        <Route path="/e/*" element={<RequireRole role="entity"><EntityRoutes /></RequireRole>} />
        <Route path="/a/*" element={<RequireRole role="admin"><AdminRoutes /></RequireRole>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <DemoMenu />
      <Toast />
    </>
  );
}
