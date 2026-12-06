import { MdErrorOutline } from "react-icons/md";
import { HiClock } from "react-icons/hi";
import { useTripLogs } from "@/hooks/queries/useTrips";
import { useFuncoes } from "@/hooks/queries";
import { OPER_LABELS } from "@/constants/tripulantes/operacionalidade";
import type { OperType } from "@/constants/tripulantes/types";
import { formatNaiveDate } from "utils/dateHandler";
import { Historico } from "@/components/audit/Historico";
import { TRIP_FIELD_LABELS } from "./tripFieldLabels";

/**
 * Traduz os valores crus do log de auditoria do tripulante para linguagem
 * humana. `func`/`oper` resolvem pelas mesmas fontes usadas no formulário
 * (FuncFields/TripReadView); `data_op` é `date` puro (sem hora) — formatado
 * por parsing de string (`formatNaiveDate`), nunca via `new Date()`, para não
 * arriscar deslocar o dia por fuso.
 */
function formatTripFieldValue(
   field: string,
   value: string,
   funcLabel: (cod: string) => string
): string {
   const str = String(value ?? "");
   if (!str) return str;

   switch (field) {
      case "func": {
         const label = funcLabel(str);
         return label ? `${str.toUpperCase()} - ${label}` : str.toUpperCase();
      }
      case "oper": {
         const label = OPER_LABELS[str as OperType];
         return label ? `${str.toUpperCase()} - ${label}` : str.toUpperCase();
      }
      case "active":
         return str === "true" ? "Ativo" : "Inativo";
      case "proj":
         return str.toUpperCase();
      case "data_op":
         return formatNaiveDate(str) || str;
      default:
         return str;
   }
}

export function TripAudit({ tripId }: { tripId: number }) {
   const { data, isLoading, isError, isFetching, refetch } =
      useTripLogs(tripId);
   const { label: funcLabel } = useFuncoes();
   const logs = data ?? [];
   // Falha sem dado: `Historico` mostra o erro com "Tentar novamente". Com
   // trilha em cache, um refetch falho mantém a trilha.
   const falhou = isError && !data;

   const aviso = isError && !!data && (
      <p
         role="status"
         className="flex items-center gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500"
      >
         <MdErrorOutline aria-hidden className="size-3.5 shrink-0" />
         <span className="min-w-0 flex-1 truncate">
            Não foi possível atualizar o histórico
         </span>
         <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="min-h-[24px] shrink-0 font-semibold text-slate-900 underline underline-offset-2 disabled:opacity-50"
         >
            Tentar novamente
         </button>
      </p>
   );

   // Enquanto carrega, `Historico` mostra o esqueleto da trilha na mesma
   // moldura do resultado; o estado vazio só vale depois da resposta.
   if (!isLoading && (!isError || !!data) && !logs.length) {
      return (
         <div className="space-y-2">
            {aviso}
            <div className="flex flex-col items-center justify-center py-16">
               <div className="mb-4 rounded-full bg-gray-100 p-4">
                  <HiClock className="h-12 w-12 text-gray-400" />
               </div>
               <h2 className="mb-2 text-lg font-semibold text-gray-900">
                  Sem registros de alteração
               </h2>
               <p className="max-w-sm text-center text-gray-500">
                  O registro de alterações deste tripulante começou a ser
                  guardado agora — mudanças feitas antes deste momento não
                  entraram na auditoria.
               </p>
            </div>
         </div>
      );
   }

   return (
      <div className="space-y-2">
         {aviso}
         <Historico
            logs={logs}
            isLoading={isLoading}
            isError={falhou}
            isRetrying={isFetching}
            onRetry={() => refetch()}
            fieldLabels={TRIP_FIELD_LABELS}
            formatFieldValue={(field, value) =>
               formatTripFieldValue(field, value, funcLabel)
            }
            title="Histórico de Alterações"
            maxHeight="max-h-[600px]"
         />
      </div>
   );
}
