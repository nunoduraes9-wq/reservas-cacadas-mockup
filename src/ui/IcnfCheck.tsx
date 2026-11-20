import { useEffect, useState } from 'react';
import { icnfZoneByProcess, processNumber, type IcnfZone } from './icnf';

/** Compares a zone's process code with the ICNF register (for the admin, before validating the zone). */
export function IcnfCheck({ code, name }: { code: string; name: string }) {
  const [state, setState] = useState<{ status: 'loading' | 'found' | 'missing' | 'error'; zone?: IcnfZone }>({ status: 'loading' });
  useEffect(() => {
    const n = processNumber(code);
    if (!n) { setState({ status: 'missing' }); return; }
    let alive = true;
    setState({ status: 'loading' });
    icnfZoneByProcess(n)
      .then((zone) => alive && setState(zone ? { status: 'found', zone } : { status: 'missing' }))
      .catch(() => alive && setState({ status: 'error' }));
    return () => { alive = false; };
  }, [code]);
  const box = 'rounded-lg p-3 text-sm';
  if (state.status === 'loading') return <p className={`${box} bg-stone-50 text-stone-600`}>A consultar o registo do ICNF…</p>;
  if (state.status === 'error') return <p className={`${box} bg-amber-50 text-amber-900`}>Não foi possível consultar o ICNF agora.</p>;
  if (state.status === 'missing') return <p className={`${box} bg-amber-50 text-amber-900`}>O processo {code} não existe no registo do ICNF. Confirme o código com a entidade antes de validar (as zonas de exemplo são fictícias).</p>;
  const z = state.zone!;
  const same = z.name.toLowerCase().includes(name.toLowerCase().replace(/^(zcm|zct|zca)( d[aeo]s?)?\s+/i, '').slice(0, 12));
  return (
    <p className={`${box} ${same ? 'bg-mato-50 text-mato-900' : 'bg-amber-50 text-amber-900'}`}>
      No ICNF, o processo {z.process} é <strong className="font-medium">{z.name}</strong> ({z.type}).{same ? '' : ' O nome não coincide com o indicado pela entidade.'}
    </p>
  );
}
