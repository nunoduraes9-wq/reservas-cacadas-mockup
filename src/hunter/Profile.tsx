import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileText, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useAct, useMe, useS } from '../store/store';
import * as E from '../domain/engine';
import { fmtDate, ymd } from '../domain/time';
import { Button, Card, Chip, Field, Input, Select, cx } from '../ui/ui';
import { PageHead } from './HunterApp';
import type { DocumentType } from '../domain/types';

const DOC_LABEL: Record<DocumentType, string> = { carta_caçador: 'Carta de caçador', licença: 'Licença de caça', seguro: 'Seguro', outro: 'Outro' };

export function Profile() {
  const s = useS();
  const me = useMe()!;
  const act = useAct();
  const [params] = useSearchParams();
  const p = E.profileOf(s, me.id)!;
  const today = ymd(s.now);
  const docs = s.documents.filter((d) => d.ownerUserId === me.id).sort((a, b) => b.uploadedAt - a.uploadedAt);
  const [type, setType] = useState<DocumentType>((params.get('doc') as DocumentType) || 'seguro');
  const [file, setFile] = useState('');
  const [valid, setValid] = useState('');
  const uploadRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (params.get('doc')) uploadRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [params]);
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
          <div className="h-14 w-14 rounded-full bg-mato-800 text-stone-50 flex items-center justify-center font-serif text-[22px] ring-2 ring-latao-300/60 ring-offset-2 ring-offset-white" aria-hidden>
            {me.name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('')}
          </div>
          <div className="min-w-0">
            <div className="font-serif text-[20px] leading-tight text-stone-900">{me.name}</div>
            <div className="text-sm text-stone-500">Licença n.º <span className="font-mono">{p.licenceNumber}</span></div>
          </div>
        </div>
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
        <Card title="Licença e seguro">
          {row('Licença de caça', p.licenceValidUntil)}
          {row('Seguro de responsabilidade civil', p.insuranceValidUntil)}
        </Card>
        <Card title="Documentos">
          <ul className="divide-y divide-stone-100">
            {docs.map((d) => (
              <li key={d.id} className="py-1.5 text-sm flex justify-between gap-2">
                <span>{DOC_LABEL[d.type]} <span className="text-xs text-stone-500">· {d.fileName}</span></span>
                <Chip tone={d.validUntil < today ? 'red' : 'green'}>{d.validUntil < today ? 'Expirado' : 'Válido'} {fmtDate(d.validUntil)}</Chip>
              </li>
            ))}
          </ul>
          <p className="text-xs text-stone-500 mt-2">Só a entidade das jornadas em que se inscreve e a administração podem ver os seus documentos.</p>
        </Card>
        <div ref={uploadRef}>
          <Card title="Carregar documento">
            <div className="space-y-2">
              <Field label="Tipo"><Select value={type} onChange={(e) => setType(e.target.value as DocumentType)}>
                {Object.entries(DOC_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select></Field>
              <Field label="Ficheiro" hint="Simulação: só o nome do ficheiro é guardado.">
                <Input type="file" accept=".pdf,.jpg,.png" onChange={(e) => setFile(e.target.files?.[0]?.name ?? '')} />
              </Field>
              {!file && <button type="button" className="text-xs text-mato-700 underline" onClick={() => setFile(`${type}_novo.pdf`)}>Usar ficheiro de exemplo</button>}
              {file && <div className="flex items-center gap-1.5 text-xs text-stone-600"><FileText aria-hidden size={14} strokeWidth={1.5} />{file}</div>}
              <Field label="Válido até"><Input type="date" value={valid} onChange={(e) => setValid(e.target.value)} /></Field>
              <Button className="w-full" onClick={() => {
                if (act((d) => { E.uploadDocument(d, me.id, me.id, type, file, valid); }, 'Documento carregado.')) { setFile(''); setValid(''); }
              }}>Carregar</Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
