import { useState } from 'react';
import { useS } from '../store/store';
import * as E from '../domain/engine';
import { fmtDateTime } from '../domain/time';
import { Card, Field, Input, Select, Table } from './ui';
import type { AuditEntry } from '../domain/types';

const short = (v: unknown) => (v === undefined ? '' : JSON.stringify(v).replace(/[{}"]/g, '').replace(/,/g, ', ').slice(0, 160));

export function AuditTable({ entries }: { entries: AuditEntry[] }) {
  const s = useS();
  const [actor, setActor] = useState('');
  const [action, setAction] = useState('');
  const [target, setTarget] = useState('');
  const [date, setDate] = useState('');
  const actors = [...new Set(entries.map((e) => e.actorUserId))];
  const actions = [...new Set(entries.map((e) => e.action))].sort();
  const rows = entries
    .filter((e) => (!actor || e.actorUserId === actor) && (!action || e.action === action) && (!date || fmtDateTime(e.at).startsWith(date.split('-').reverse().join('/')))
      && (!target || `${e.targetType} ${e.targetId}`.toLowerCase().includes(target.toLowerCase()) || short(e.after).toLowerCase().includes(target.toLowerCase())))
    .slice().reverse();
  return (
    <Card>
      <div className="grid md:grid-cols-4 gap-3 mb-3">
        <Field label="Ator"><Select value={actor} onChange={(e) => setActor(e.target.value)}><option value="">Todos</option>{actors.map((a) => <option key={a} value={a}>{E.userName(s, a)}</option>)}</Select></Field>
        <Field label="Ação"><Select value={action} onChange={(e) => setAction(e.target.value)}><option value="">Todas</option>{actions.map((a) => <option key={a}>{a}</option>)}</Select></Field>
        <Field label="Alvo (tipo, id ou código)"><Input value={target} onChange={(e) => setTarget(e.target.value)} /></Field>
        <Field label="Data"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      </div>
      <p className="text-xs text-stone-500 mb-2">{rows.length} registo(s). Registo só de acrescento: nada é apagado ou editado.</p>
      <Table head={['Quando', 'Ator', 'Ação', 'Alvo', 'Antes', 'Depois', 'Nota']} rows={rows.slice(0, 300).map((e) => [
        <span key="w" className="whitespace-nowrap">{fmtDateTime(e.at)}</span>, E.userName(s, e.actorUserId), <code key="a" className="text-xs">{e.action}</code>,
        `${e.targetType} ${e.targetId}`, <span key="b" className="text-xs text-stone-500">{short(e.before)}</span>, <span key="f" className="text-xs">{short(e.after)}</span>, e.note ?? '',
      ])} />
    </Card>
  );
}
