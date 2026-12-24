"use client";

import { useParams, useRouter } from "next/navigation";
import {
   useSearchParamsUpdater,
   getStringParam,
} from "@/hooks/useSearchParamsState";
import { useComissDetail } from "@/hooks/queries";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { ComissPage } from "../components/ComissPage";
import { ComissPageSkeleton } from "../components/ComissPageSkeleton";
import { ComissForm } from "../components/ComissForm";
import { isoDateToString } from "@/../utils/dateHandler";
import { Timeline } from "flowbite-react";
import { AuditTimelineItem } from "@/components/audit/AuditTimelineItem";
import { AuditValueDelta } from "@/components/audit/AuditValueDelta";
import { TIMELINE_DENSO } from "@/components/audit/timelineTheme";
import { realCurrency } from "utils/financeiro";
import type {
   ComissLog,
   ComissLogSnapshot,
} from "services/routes/cegep/comiss";

const ACTION_LABEL: Record<string, string> = {
   create: "Criação",
   update: "Atualização",
};

// A COR do evento é compartilhada com as demais trilhas (verde nasce, amarelo
// muda); o rótulo, não — cada domínio tem o seu vocabulário. Antes toda ação
// saía com a mesma bolinha cinza: a trilha não dizia o que era criação.
const ACTION_TONE = { create: "create", update: "update" } as const;

const FIELD_LABELS: Record<keyof ComissLogSnapshot, string> = {
   status: "Status",
   user_id: "Militar",
   dep: "Dependente",
   data_ab: "Abertura",
   qtd_aj_ab: "Qtd Aj. Abertura",
   valor_aj_ab: "Vl. Aj. Abertura",
   data_fc: "Fechamento",
   qtd_aj_fc: "Qtd Aj. Fechamento",
   valor_aj_fc: "Vl. Aj. Fechamento",
   dias_cumprir: "Dias a Cumprir",
   doc_prop: "Doc. Proposta",
   doc_aut: "Doc. Autorização",
   doc_enc: "Doc. Encerramento",
};

const MONEY_FIELDS = new Set<keyof ComissLogSnapshot>([
   "valor_aj_ab",
   "valor_aj_fc",
]);
const DATE_FIELDS = new Set<keyof ComissLogSnapshot>(["data_ab", "data_fc"]);
const BOOL_FIELDS = new Set<keyof ComissLogSnapshot>(["dep"]);

function formatFieldValue(
   field: keyof ComissLogSnapshot,
   value: unknown
): string {
   if (value === null || value === undefined) return "—";
   if (MONEY_FIELDS.has(field)) return realCurrency(value as number);
   if (DATE_FIELDS.has(field)) return isoDateToString(value as string);
   if (BOOL_FIELDS.has(field)) return value ? "Sim" : "Não";
   return String(value);
}

export default function ComissDetailPage() {
   const params = useParams<{ id: string }>();
   const router = useRouter();
   const comissId = Number(params.id);

   // Modo de edição vive na URL (?edit=1) para sobreviver ao F5/compartilhamento.
   const { searchParams, setParams } = useSearchParamsUpdater();
   const { hasPerm } = usePermBased();
   // Sem a permissão, `?edit=1` na URL abre só a visualização
   const isEditMode =
      getStringParam(searchParams, "edit") === "1" &&
      hasPerm("cegep.comiss", "update");
   const openEdit = () => setParams({ edit: "1" });
   const closeEdit = () => setParams({ edit: undefined });

   const {
      data: comiss,
      isLoading,
      isError,
      isFetching,
      refetch,
   } = useComissDetail(comissId);

   const handleNavigateBack = () => {
      router.back();
   };

   if (isLoading) {
      return <ComissPageSkeleton />;
   }

   // Falha de carga não é "não encontrado": diz a verdade e oferece nova
   // tentativa.
   if (!comiss && isError) {
      return (
         <div
            role="alert"
            className="flex h-96 flex-col items-center justify-center gap-4"
         >
            <p className="text-base text-gray-500">
               Não foi possível carregar o comissionamento.
            </p>
            <div className="flex items-center gap-4">
               <button
                  onClick={() => refetch()}
                  disabled={isFetching}
                  className="text-primary-700 text-xs font-medium hover:underline disabled:opacity-50"
               >
                  Tentar novamente
               </button>
               <button
                  onClick={handleNavigateBack}
                  className="text-xs font-medium text-gray-600 hover:underline"
               >
                  Voltar
               </button>
            </div>
         </div>
      );
   }

   if (!comiss) {
      return (
         <div className="flex h-96 flex-col items-center justify-center gap-4">
            <p className="text-base text-gray-500">
               Comissionamento não encontrado.
            </p>
            <button
               onClick={handleNavigateBack}
               className="text-primary-700 text-xs font-medium hover:underline"
            >
               Voltar para lista de comissionamentos
            </button>
         </div>
      );
   }

   if (isEditMode) {
      return (
         <ComissForm
            comiss={comiss}
            onCancel={closeEdit}
            onSuccess={closeEdit}
         />
      );
   }

   return (
      <div className="flex flex-col gap-4">
         <ComissPage
            detail={comiss}
            onEdit={openEdit}
            onClose={handleNavigateBack}
         />

         {/* HISTÓRICO DE AUDITORIA */}
         {comiss.logs.length > 0 && (
            <div className="flex w-full justify-center">
               <div className="w-full max-w-7xl rounded border border-slate-200 bg-white shadow-sm">
                  <div className="border-b border-gray-100 bg-gray-50/50 px-4 py-2.5">
                     <h3 className="text-sm font-semibold text-gray-800">
                        Histórico de Alterações
                     </h3>
                     <p className="text-xs text-gray-500">
                        Registro de criações e atualizações deste
                        comissionamento.
                     </p>
                  </div>
                  <div className="p-4">
                     <Timeline theme={TIMELINE_DENSO}>
                        {comiss.logs.map((log) => (
                           <ComissLogEntry key={log.id} log={log} />
                        ))}
                     </Timeline>
                  </div>
               </div>
            </div>
         )}
      </div>
   );
}

function ComissLogEntry({ log }: { log: ComissLog }) {
   const action = ACTION_LABEL[log.action] ?? log.action;
   const before = log.before;
   const after = log.after;

   const diffs: {
      field: keyof ComissLogSnapshot;
      before: unknown;
      after: unknown;
   }[] = [];

   if (after) {
      for (const field of Object.keys(
         FIELD_LABELS
      ) as (keyof ComissLogSnapshot)[]) {
         const b = before ? before[field] : undefined;
         const a = after[field];
         if (b === a) continue;
         // Na criação (sem `before`), campos opcionais vazios não são mudança.
         if (!before && (a === null || a === undefined)) continue;
         diffs.push({ field, before: b, after: a });
      }
   }

   return (
      <AuditTimelineItem
         tone={ACTION_TONE[log.action as keyof typeof ACTION_TONE] ?? "update"}
         label={action}
         timestamp={log.timestamp}
         user={log.user}
      >
         {diffs.length > 0 && (
            <ul className="space-y-0.5 wrap-break-word text-slate-600">
               {diffs.map((d) => (
                  <li key={d.field}>
                     <span className="font-medium text-slate-700">
                        {FIELD_LABELS[d.field]}:
                     </span>{" "}
                     <AuditValueDelta
                        before={
                           d.before === undefined || d.before === null
                              ? null
                              : formatFieldValue(d.field, d.before)
                        }
                        after={formatFieldValue(d.field, d.after)}
                     />
                  </li>
               ))}
            </ul>
         )}
      </AuditTimelineItem>
   );
}
