"use client";

import type { UserActionLog, LogUser } from "services/routes/logs";
import { formatDateFull, formatNaiveDateTime } from "utils/dateHandler";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { cn } from "@/lib/utils";
import { AuditChange, AuditChanges } from "./AuditChanges";
import {
   AuditTimeline,
   AuditTimelineItem,
   auditTone,
} from "./AuditTimelineItem";
import { AuditTimelineSkeleton } from "./AuditTimelineSkeleton";
import { AuditValueDelta } from "./AuditValueDelta";

const ROTULO = { create: "Criado", update: "Alterado", delete: "Removido" };

const DATA_ISO =
   /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})?)?$/;

/** Os valores chegam como texto; os que são data viram data legível, sem
 *  passar por fuso, que moveria o dia. */
export function formatarSeData(valor: string): string {
   if (!DATA_ISO.test(valor)) return valor;
   return valor.includes("T")
      ? formatNaiveDateTime(valor)
      : formatDateFull(valor);
}

/** `before`/`after` são JSON em texto, mas alguns eventos gravam texto livre:
 *  o que não for objeto conta como evento sem detalhe. */
export function parseLogPayload(raw: string | null): Record<string, unknown> {
   if (!raw) return {};
   try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
         return parsed;
      }
   } catch {
      // texto livre (ex.: motivo de acesso negado)
   }
   return {};
}

export interface HistoricoProps {
   /** Ausente enquanto não carregou; `[]` é sem registros. */
   logs: UserActionLog[] | undefined;
   /** Criação do registro, para recursos que não a gravam como log. */
   createdAt?: string | null;
   createdBy?: LogUser | null;
   fieldLabels?: Record<string, string>;
   formatFieldValue?: (field: string, value: string) => string;
   /** Rótulos específicos por ação (ex.: reset-pwd → Senha redefinida). */
   actionLabels?: Record<string, string>;
   /** Título, quando a tela em volta ainda não diz que é o histórico. */
   title?: string;
   /** Teto de altura, com rolagem própria; sem ele, quem rola é a página. */
   maxHeight?: string;
   isError?: boolean;
   onRetry: () => void;
   isRetrying?: boolean;
}

/** Histórico de alterações de um registro, do mais recente ao mais antigo. */
export function Historico({
   logs,
   createdAt,
   createdBy = null,
   fieldLabels = {},
   formatFieldValue = (_, value) => value,
   actionLabels = {},
   title,
   maxHeight,
   isError = false,
   onRetry,
   isRetrying = false,
}: HistoricoProps) {
   const eventos = (logs ?? [])
      .map(({ id, action, timestamp, user, before, after }) => ({
         id,
         action,
         timestamp,
         user: user as LogUser | null,
         before,
         after,
      }))
      .concat(
         createdAt
            ? {
                 id: 0,
                 action: "create",
                 timestamp: createdAt,
                 user: createdBy,
                 before: null,
                 after: null,
              }
            : []
      )
      .sort(
         (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime() ||
            b.id - a.id
      );

   const mudancas = ({ action, before, after }: (typeof eventos)[number]) => {
      if (action === "delete") return [];
      const antes = parseLogPayload(before);
      return Object.entries(parseLogPayload(after))
         .map(([field, valor]) => ({
            field,
            antes: formatFieldValue(field, String(antes[field] ?? "")),
            depois: formatFieldValue(field, String(valor ?? "")),
         }))
         .filter(({ antes, depois }) => antes || depois);
   };

   return (
      <section className="space-y-2">
         {title && (
            <h3 className="text-xs font-semibold text-slate-700">{title}</h3>
         )}
         {isError && logs && (
            <StaleNotice
               message="Não foi possível atualizar o histórico"
               onRetry={onRetry}
               retrying={isRetrying}
            />
         )}
         {/* Com rolagem própria, precisa receber foco: sem isso o teclado não
             a rola. `ring-inset` porque o anel externo seria cortado. */}
         <div
            role="region"
            aria-label="Histórico de alterações"
            tabIndex={maxHeight ? 0 : undefined}
            className={cn(
               maxHeight &&
                  "focus-visible:ring-primary-500 overflow-y-auto rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-inset",
               maxHeight
            )}
         >
            {!logs ? (
               isError ? (
                  <ErrorState
                     embedded
                     compact
                     title="Não foi possível carregar o histórico"
                     onRetry={onRetry}
                     retrying={isRetrying}
                  />
               ) : (
                  <AuditTimelineSkeleton
                     linhasPorEvento={maxHeight ? [2] : undefined}
                  />
               )
            ) : eventos.length === 0 ? (
               <p className="py-6 text-center text-xs text-slate-500">
                  Sem registros de alteração. Mudanças anteriores ao início da
                  auditoria não aparecem aqui.
               </p>
            ) : (
               <AuditTimeline events={eventos}>
                  {(evento) => {
                     const tone = auditTone(evento.action);
                     const campos = mudancas(evento);
                     return (
                        <AuditTimelineItem
                           key={evento.id}
                           tone={tone}
                           label={actionLabels[evento.action] ?? ROTULO[tone]}
                           timestamp={evento.timestamp}
                           user={evento.user}
                        >
                           {campos.length > 0 && (
                              <AuditChanges>
                                 {campos.map(({ field, antes, depois }) => (
                                    <AuditChange
                                       key={field}
                                       label={fieldLabels[field] || field}
                                    >
                                       {/* Igual dos dois lados é contexto (a unidade de
                                           um perfil removido), não mudança. */}
                                       {antes === depois ? (
                                          formatarSeData(depois)
                                       ) : (
                                          <AuditValueDelta
                                             before={
                                                antes
                                                   ? formatarSeData(antes)
                                                   : null
                                             }
                                             after={formatarSeData(depois)}
                                          />
                                       )}
                                    </AuditChange>
                                 ))}
                              </AuditChanges>
                           )}
                        </AuditTimelineItem>
                     );
                  }}
               </AuditTimeline>
            )}
         </div>
      </section>
   );
}
