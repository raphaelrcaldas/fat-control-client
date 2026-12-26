"use client";

import {
   AuditChange,
   AuditChanges,
   AuditListDelta,
} from "@/components/audit/AuditChanges";
import { AuditTimelineItem } from "@/components/audit/AuditTimelineItem";
import { AuditValueDelta } from "@/components/audit/AuditValueDelta";
import type {
   ListDiff,
   OrdemHistoricoAction,
   OrdemHistoricoEvent,
   ValueChange,
} from "./utils/ordemHistorico";
import { VALOR_VAZIO } from "./utils/ordemHistoricoLabels";

/**
 * O verbo é feminino aqui (a Ordem de Missão), masculino no histórico do
 * indisp (o registro) — por isso o rótulo não vem do módulo compartilhado.
 * A COR vem, porque o sinal tem de ser o mesmo nas duas trilhas.
 */
const ACTION_LABEL: Record<OrdemHistoricoAction, string> = {
   create: "Criada",
   update: "Alterada",
   delete: "Excluída",
};

function Delta({ change }: { change: ValueChange }) {
   return (
      <AuditValueDelta
         before={change.before}
         after={change.after ?? VALOR_VAZIO}
         vazio={VALOR_VAZIO}
      />
   );
}

function ListDiffChange({ diff }: { diff: ListDiff }) {
   return (
      <AuditChange label={diff.label} wide>
         {(diff.added.length > 0 || diff.removed.length > 0) && (
            <AuditListDelta
               added={diff.added.map((item) => item.text)}
               removed={diff.removed.map((item) => item.text)}
            />
         )}
         {diff.changed.map((item) => (
            <div key={item.key}>
               <p className="font-medium text-slate-900">{item.label}</p>
               <ul className="space-y-0.5 pl-3">
                  {item.fields.map((field) => (
                     <li key={field.field}>
                        {field.label}: <Delta change={field} />
                     </li>
                  ))}
               </ul>
            </div>
         ))}
      </AuditChange>
   );
}

interface OrdemHistoricoItemProps {
   event: OrdemHistoricoEvent;
   /**
    * Mesmo autor e mesmo minuto do cartão anterior: o cabeçalho vira ruído
    * repetido na tela, mas continua no DOM para leitor de tela — cada cartão
    * precisa se explicar sozinho fora do contexto visual.
    */
   repeatsHeader?: boolean;
}

/** Um evento do histórico de auditoria da OM (criação, alteração ou exclusão). */
export function OrdemHistoricoItem({
   event,
   repeatsHeader = false,
}: OrdemHistoricoItemProps) {
   return (
      <AuditTimelineItem
         tone={event.action}
         label={ACTION_LABEL[event.action]}
         timestamp={event.timestamp}
         user={event.user}
         repeatsHeader={repeatsHeader}
      >
         {event.summary && (
            <div className="mt-1">
               <p className="font-mono text-slate-700">
                  {event.summary.identificacao}
               </p>
               <p className="text-slate-500">
                  {event.summary.counts.join(" · ")}
               </p>
            </div>
         )}

         {(event.scalars.length > 0 || event.lists.length > 0) && (
            <AuditChanges>
               {event.scalars.map((change) => (
                  <AuditChange key={change.field} label={change.label}>
                     <Delta change={change} />
                  </AuditChange>
               ))}
               {event.lists.map((diff) => (
                  <ListDiffChange key={diff.key} diff={diff} />
               ))}
            </AuditChanges>
         )}

         {!event.hasDetail && (
            <p className="text-slate-500">
               Registro sem detalhamento de alterações.
            </p>
         )}
      </AuditTimelineItem>
   );
}
