import { useState } from 'react';
import { useAct, useMe, useS } from '../store/store';
import * as E from '../domain/engine';
import { fmtDate } from '../domain/time';
import { Button, Card, Chip, Field, Input, OfflineHint, Textarea, cx } from './ui';
import type { Complaint } from '../domain/types';

/**
 * Reclamações e sugestões sobre a aplicação (não sobre uma reserva: essas abrem-se na própria reserva).
 * Chegam à administração, que responde no backoffice.
 */
export function FeedbackPanel() {
  const s = useS();
  const me = useMe()!;
  const act = useAct();
  const [kind, setKind] = useState<NonNullable<Complaint['kind']>>('sugestão');
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const mine = s.complaints.filter((c) => c.fromUserId === me.id).sort((a, b) => b.createdAt - a.createdAt);
  const send = () => {
    if (act((d) => { E.addComplaint(d, me.id, { kind, fromUserId: me.id, subject, text }); }, kind === 'sugestão' ? 'Obrigado pela sugestão.' : 'Reclamação enviada à administração.')) {
      setSubject('');
      setText('');
    }
  };
  return (
    <div className="space-y-4">
      <Card title="Escrever à equipa da aplicação">
        <div className="space-y-3">
          <div className="inline-flex rounded-lg border border-stone-900/10 bg-white p-0.5 text-sm" role="group" aria-label="Tipo">
            {(['sugestão', 'reclamação'] as const).map((k) => (
              <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k}
                className={cx('h-8 px-3 rounded-md transition-colors duration-150', kind === k ? 'bg-stone-100 text-stone-900 font-medium' : 'text-stone-500 hover:text-stone-900')}>
                {k === 'sugestão' ? 'Sugestão' : 'Reclamação'}
              </button>
            ))}
          </div>
          <Field label="Assunto"><Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={kind === 'sugestão' ? 'Ex.: avisar quando abrir uma jornada' : 'Ex.: o pagamento não foi confirmado'} /></Field>
          <Field label={kind === 'sugestão' ? 'O que mudava?' : 'O que aconteceu?'}><Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} /></Field>
          <p className="text-xs text-stone-500">Para um problema com uma reserva, abra a reclamação a partir da própria reserva.</p>
          {!s.online && <OfflineHint what="O envio" />}
          <Button className="w-full" disabled={!s.online} onClick={send}>Enviar</Button>
        </div>
      </Card>
      {mine.length > 0 && (
        <Card title="O que já enviou">
          <ul className="divide-y divide-stone-900/[0.06] -my-1">
            {mine.map((c) => (
              <li key={c.id} className="py-2.5 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-stone-900">{c.subject}</span>
                  <Chip tone={c.status === 'resolvida' ? 'green' : c.status === 'em análise' ? 'blue' : 'amber'}>{c.status}</Chip>
                </div>
                <div className="text-xs text-stone-500">{c.kind === 'sugestão' ? 'Sugestão' : 'Reclamação'} · {fmtDate(c.createdAt)}</div>
                {c.resolutionNote && <div className="text-xs text-stone-700 mt-1">Resposta: {c.resolutionNote}</div>}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
