import { useTripLogs } from "@/hooks/queries/useTrips";
import { useFuncoes } from "@/hooks/queries";
import { OPER_LABELS } from "@/constants/tripulantes/operacionalidade";
import type { OperType } from "@/constants/tripulantes/types";
import { formatDateFull } from "utils/dateHandler";
import { Historico } from "@/components/audit/Historico";
import { TRIP_FIELD_LABELS } from "./tripFieldLabels";

/**
 * Traduz os valores crus do log de auditoria do tripulante para linguagem
 * humana. `func`/`oper` resolvem pelas mesmas fontes usadas no formulário
 * (FuncFields/TripReadView); `data_op` é `date` puro (sem hora) — formatado em
 * UTC (`formatDateFull`), para não deslocar o dia por fuso.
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
         return formatDateFull(str) || str;
      default:
         return str;
   }
}

export function TripAudit({ tripId }: { tripId: number }) {
   const { data, isError, isFetching, refetch } = useTripLogs(tripId);
   const { label: funcLabel } = useFuncoes();

   return (
      <Historico
         logs={data}
         isError={isError}
         onRetry={refetch}
         isRetrying={isFetching}
         fieldLabels={TRIP_FIELD_LABELS}
         formatFieldValue={(field, value) =>
            formatTripFieldValue(field, value, funcLabel)
         }
      />
   );
}
