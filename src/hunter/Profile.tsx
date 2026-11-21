import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ChevronRight, FileText, Loader2, MessageSquare, ShieldAlert, ShieldCheck, UserMinus, Users } from 'lucide-react';
import { useAct, useMe, useS } from '../store/store';
import * as E from '../domain/engine';
import { fmtDate, ymd } from '../domain/time';
import { DEMO_CONTACTS } from '../domain/seed';
import { Button, Card, Chip, Field, Input, OfflineHint, Select, cx } from '../ui/ui';
import { PageHead } from './HunterApp';
import type { Doc, DocumentType } from '../domain/types';

const DOC_LABEL: Record<DocumentType, string> = { carta_caçador: 'Carta de caçador', licença: 'Licença de caça', seguro: 'Seguro', outro: 'Outro' };

/** Contact Picker API (Chrome no Android). Noutros browsers devolve null e usamos os contactos de exemplo. */
async function pickPhoneContacts(): Promise<{ name: string; tel: string }[] | null> {
  const nav = navigator as Navigator & { contacts?: { select: (p: string[], o: { multiple: boolean }) => Promise<{ name?: string[]; tel?: string[] }[]> } };
  if (!nav.contacts || !('ContactsManager' in window)) return null;
  const picked = await nav.contacts.select(['name', 'tel'], { multiple: true });
  return picked.flatMap((c) => (c.tel ?? []).map((tel) => ({ name: c.name?.[0] ?? tel, tel })));
}

export function Profile() {
  const s = useS();
  const me = useMe()!;
  const p = E.profileOf(s, me.id)!;
  const today = ymd(s.now);
  const entityNames = p.associationMemberOf.map((id) => E.getEntity(s, id).name);
  const row = (label: string, date: string) => {
    const expired = date < today;
    return (
      <div className="flex items-center gap-3 py-2.5 border-b border-stone-900/[0.05] last:border-0">
        {expired ? <ShieldAlert aria-hidden size={20} strokeWidth={1.5} className="text-red-700 flex-none" /> : <ShieldCheck aria-hidden size={20} strokeWidth={1.5} className="text-mato-700 flex-none" />}
        <div className="flex-1 text-sm text-stone-900">{label}</div>
        <span className={cx('text-sm', expired ? 'text-red-700 font-medium' : 'text-stone-600')}>{expired ? `Expirado em ${fmtDate(date)}` : `Válido até ${fmtDate(date)}`}</span>
      </div>
    );
  };
  return (
    <div>
      <PageHead title="Perfil e documentos" />
      <div className="px-4 space-y-4 pb-6">
        <div className="flex items-center gap-4 bg-white rounded-2xl border border-stone-900/[0.08] p-4">
          <div className="h-14 w-14 rounded-full bg-mato-800 text-stone-50 flex items-center justify-center font-display text-[24px] ring-2 ring-latao-300/60 ring-offset-2 ring-offset-white" aria-hidden>
            {me.name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('')}
          </div>
          <div className="min-w-0">
            <div className="font-display text-[20px] leading-tight text-stone-900">{me.name}</div>
            <div className="text-sm text-stone-500">Licença n.º <span className="font-code">{p.licenceNumber}</span></div>
          </div>
        </div>
        <Card title="Licença e seguro">
          {row('Licença de caça', p.licenceValidUntil)}
          {row('Seguro de responsabilidade civil', p.insuranceValidUntil)}
          <p className="text-xs text-stone-500 mt-2">Sem licença e seguro válidos na data da jornada não é possível reservar, nem para si nem através de um amigo.</p>
        </Card>
        <Documents />
        <Friends />
        <Card title="Dados pessoais">
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            <dt className="text-stone-500">Nome</dt><dd>{me.name}</dd>
            <dt className="text-stone-500">E-mail</dt><dd>{me.email}</dd>
            <dt className="text-stone-500">Telemóvel</dt><dd>{me.phone}</dd>
            <dt className="text-stone-500">NIF</dt><dd>{p.nif} <span className="text-xs text-stone-400">(fictício)</span></dd>
            <dt className="text-stone-500">Residência</dt><dd>{p.municipalityOfResidence}</dd>
            <dt className="text-stone-500">Sócio de</dt><dd>{entityNames.length ? entityNames.join(', ') : '—'}</dd>
          </dl>
        </Card>
        <Link to="/c/ajuda" className="flex items-center gap-3 bg-white rounded-2xl border border-stone-900/[0.08] p-4 hover:border-stone-900/20 transition-colors duration-150">
          <MessageSquare aria-hidden size={20} strokeWidth={1.5} className="text-mato-700" />
          <span className="flex-1 text-sm text-stone-900">Reclamações e sugestões</span>
          <ChevronRight aria-hidden size={18} strokeWidth={1.5} className="text-stone-400" />
        </Link>
      </div>
    </div>
  );
}

function DocStatus({ d, today }: { d: Doc; today: string }) {
  if (d.status === 'rejeitado') return <span className="text-sm text-red-700 font-medium whitespace-nowrap">Rejeitado</span>;
  const expired = d.validUntil < today;
  return <span className={cx('text-sm whitespace-nowrap tabular-nums', expired ? 'text-red-700 font-medium' : 'text-stone-500')}>{expired ? 'expirou' : 'até'} {fmtDate(d.validUntil)}</span>;
}

function Documents() {
  const s = useS();
  const me = useMe()!;
  const act = useAct();
  const [params] = useSearchParams();
  const today = ymd(s.now);
  const docs = s.documents.filter((d) => d.ownerUserId === me.id).sort((a, b) => b.uploadedAt - a.uploadedAt);
  const [type, setType] = useState<DocumentType>((params.get('doc') as DocumentType) || 'seguro');
  const [file, setFile] = useState('');
  const [reading, setReading] = useState(false);
  const [result, setResult] = useState<Doc | null>(null);
  const uploadRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (params.get('doc')) uploadRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [params]);

  const upload = () => {
    setReading(true);
    setResult(null);
    // The pause stands for the automatic reading (OCR) of the file on the server.
    setTimeout(() => {
      let d: Doc | null = null;
      act((st) => { d = E.uploadDocument(st, me.id, me.id, type, file); });
      setReading(false);
      if (d) { setResult(d); setFile(''); }
    }, 1200);
  };
  const example = type === 'carta_caçador' ? 'carta' : type === 'licença' ? 'licenca' : type === 'seguro' ? 'seguro' : 'documento';

  return (
    <>
      <Card title="Documentos">
        <ul className="divide-y divide-stone-100">
          {docs.map((d) => (
            <li key={d.id} className="py-2 text-sm">
              <div className="flex justify-between gap-2">
                <span>{DOC_LABEL[d.type]} <span className="text-xs text-stone-500">· {d.fileName}</span></span>
                <DocStatus d={d} today={today} />
              </div>
              {d.rejectReason && <div className="text-xs text-red-700 mt-0.5">{d.rejectReason}</div>}
            </li>
          ))}
        </ul>
        <p className="text-xs text-stone-500 mt-2">Só a entidade das jornadas em que se inscreve e a administração podem ver os seus documentos.</p>
      </Card>
      <div ref={uploadRef}>
        <Card title="Carregar documento">
          <div className="space-y-2">
            <p className="text-xs text-stone-500 -mt-1">A app lê o número, o titular e a validade do próprio documento e verifica-o logo. Não precisa de escrever datas.</p>
            <Field label="Tipo"><Select value={type} onChange={(e) => { setType(e.target.value as DocumentType); setResult(null); }}>
              {Object.entries(DOC_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select></Field>
            <Field label="Ficheiro ou fotografia">
              <Input type="file" accept=".pdf,.jpg,.jpeg,.png,.heic,image/*" capture="environment" onChange={(e) => { setFile(e.target.files?.[0]?.name ?? ''); setResult(null); }} />
            </Field>
            {!file && (
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                <span className="text-stone-500">Exemplos:</span>
                <button type="button" className="text-mato-700 underline" onClick={() => setFile(`${example}_2027.pdf`)}>válido</button>
                <button type="button" className="text-mato-700 underline" onClick={() => setFile(`${example}_expirado.pdf`)}>caducado</button>
                <button type="button" className="text-mato-700 underline" onClick={() => setFile(`${example}_outra_pessoa.jpg`)}>de outra pessoa</button>
              </div>
            )}
            {file && <div className="flex items-center gap-1.5 text-xs text-stone-600"><FileText aria-hidden size={14} strokeWidth={1.5} />{file}</div>}
            {reading && <div className="flex items-center gap-2 text-sm text-stone-600" role="status"><Loader2 aria-hidden size={16} strokeWidth={1.5} className="animate-spin" />A ler e a verificar o documento…</div>}
            {result && (
              <div className={cx('rounded-lg p-3 text-sm', result.status === 'verificado' ? 'bg-mato-50 text-mato-900' : 'bg-red-50 text-red-900')} role="status">
                <div className="font-medium">{result.status === 'verificado' ? 'Documento verificado' : 'Documento rejeitado'}</div>
                <div className="text-xs mt-1">Lido do documento: n.º <span className="font-code">{result.number}</span> · {result.holderName} · válido até {fmtDate(result.validUntil)}</div>
                {result.rejectReason && <div className="text-xs mt-1">{result.rejectReason} Carregue outro ficheiro.</div>}
              </div>
            )}
            {!s.online && <OfflineHint what="O carregamento de documentos" />}
            <Button className="w-full" disabled={!file || reading || !s.online} onClick={upload}>Carregar e verificar</Button>
          </div>
        </Card>
      </div>
    </>
  );
}

function Friends() {
  const s = useS();
  const me = useMe()!;
  const act = useAct();
  const { hash } = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const friends = E.friendsOf(s, me.id);
  const today = ymd(s.now);
  useEffect(() => { if (hash === '#amigos') ref.current?.scrollIntoView({ behavior: 'smooth' }); }, [hash]);

  const sync = async () => {
    setBusy(true);
    let contacts: { name: string; tel: string }[] | null = null;
    let demo = false;
    try { contacts = await pickPhoneContacts(); } catch { contacts = null; }
    if (!contacts) { contacts = DEMO_CONTACTS; demo = true; }
    let r: ReturnType<typeof E.syncContacts> | null = null;
    act((d) => { r = E.syncContacts(d, me.id, me.id, contacts!); });
    setBusy(false);
    if (!r) return;
    const res = r as ReturnType<typeof E.syncContacts>;
    setMsg(`${demo ? 'Este browser não deixa ler a agenda, por isso usámos os contactos de um telemóvel de exemplo. ' : ''}`
      + `${res.added.length} ${res.added.length === 1 ? 'amigo novo' : 'amigos novos'}, ${res.already.length} já estavam, ${res.notOnApp} ${res.notOnApp === 1 ? 'contacto não usa' : 'contactos não usam'} a app.`);
  };

  return (
    <div ref={ref} id="amigos">
      <Card title="Amigos">
        <p className="text-xs text-stone-500 -mt-1 mb-3">Junte os caçadores que tem nos contactos do telemóvel para reservar jornadas para vários de uma vez. Só os números são comparados; quem não usa a app não fica guardado.</p>
        {friends.length > 0 && (
          <ul className="divide-y divide-stone-900/[0.06] mb-3">
            {friends.map((uid) => {
              const fp = E.profileOf(s, uid);
              const ok = !!fp && fp.licenceValidUntil >= today && fp.insuranceValidUntil >= today;
              return (
                <li key={uid} className="flex items-center gap-3 py-2 text-sm">
                  <Users aria-hidden size={16} strokeWidth={1.5} className="text-stone-400 flex-none" />
                  <span className="flex-1 min-w-0">
                    {E.userName(s, uid)}
                    <span className={cx('block text-xs', ok ? 'text-stone-500' : 'text-red-700')}>{ok ? 'Licença e seguro em dia' : 'Licença ou seguro caducado'}</span>
                  </span>
                  <button className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-900" aria-label={`Remover ${E.userName(s, uid)} dos amigos`}
                    onClick={() => act((d) => E.removeFriend(d, me.id, me.id, uid))}>
                    <UserMinus aria-hidden size={16} strokeWidth={1.5} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {msg && <p className="text-xs text-stone-600 mb-2" role="status">{msg}</p>}
        {!s.online && <div className="mb-2"><OfflineHint what="A sincronização dos contactos" /></div>}
        <Button variant="secondary" className="w-full" disabled={busy || !s.online} onClick={sync}>{busy ? 'A sincronizar…' : 'Sincronizar contactos'}</Button>
      </Card>
    </div>
  );
}
