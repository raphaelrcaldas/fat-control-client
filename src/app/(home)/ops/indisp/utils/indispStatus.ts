import { dateToIso, startOfDay } from "utils/dateHandler";
import type { RestricaoDerivada } from "services/routes/ops/restricoes";

/** Indicador visual; a regra de desadaptação vem exclusivamente da API. */
export function daysSinceLastFlight(
   ultVoo: Date | null,
   dateRef: Date
): number | null {
   if (!(ultVoo instanceof Date) || isNaN(ultVoo.getTime())) return null;
   return Math.floor((startOfDay(dateRef) - startOfDay(ultVoo)) / 86_400_000);
}

export function filterRestricoesForDate(
   restricoes: RestricaoDerivada[],
   dateRef: Date
): RestricaoDerivada[] {
   const date = dateToIso(dateRef);
   return restricoes.filter(
      ({ inicio, fim }) => (!inicio || inicio <= date) && (!fim || fim >= date)
   );
}
