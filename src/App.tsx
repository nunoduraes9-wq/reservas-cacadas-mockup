import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { Banner, Toast, Chip } from './ui/ui';
import { ClockRunner, DemoMenu, homeFor } from './ui/DemoMenu';
import { useAct, useS } from './store/store';
import { profileOf } from './domain/engine';
import { HunterRoutes } from './hunter/HunterApp';
import { EntityRoutes } from './entity/EntityApp';
import { AdminRoutes } from './admin/AdminApp';
import type { Role } from './domain/types';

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
    if (p.insuranceValidUntil < '2026-11-16') notes.push('seguro expirado');
    if (p.municipalityOfResidence === 'Vale Fictício') notes.push('residente em Vale Fictício');
    if (p.associationMemberOf.length) notes.push('sócio da Herdade');
    return notes;
  };
  const col = (role: Role, title: string, desc: string) => (
    <section className="bg-white rounded-xl border border-stone-200 p-4">
      <h2 className="font-semibold text-lg text-mato-800">{title}</h2>
      <p className="text-xs text-stone-500 mb-3">{desc}</p>
      <ul className="space-y-1">
        {s.users.filter((u) => u.role === role).map((u) => (
          <li key={u.id}>
            <button onClick={() => choose(u.id, role)} className="w-full text-left rounded-lg px-3 py-2 hover:bg-mato-50 border border-transparent hover:border-mato-200">
              <div className="font-medium text-sm">{u.name}</div>
              {role === 'hunter' && <div className="flex gap-1 flex-wrap mt-0.5">{hunterNote(u.id).map((n) => <Chip key={n} tone={n.includes('expirado') ? 'red' : 'brown'}>{n}</Chip>)}</div>}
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
    <main className="max-w-5xl mx-auto p-6">
      <div className="text-center my-6">
        <h1 className="text-3xl font-bold text-mato-800">Jornada</h1>
        <p className="text-stone-600">Reservas de jornadas de caça em zonas municipais e turísticas</p>
        <p className="text-xs text-stone-500 mt-2">Entrada simulada (sem palavra-passe): escolha um utilizador de demonstração.</p>
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        {col('hunter', 'Caçador', 'App móvel: pesquisar, reservar, pagar e declarar abates.')}
        {col('entity', 'Entidade gestora', 'Portal: zonas, jornadas, inscritos, terreno e finanças.')}
        {col('admin', 'Administração', 'Backoffice: verificação, pagamentos, comissões e auditoria.')}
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
