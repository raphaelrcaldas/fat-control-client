import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getRedop, type RedopReferencia } from "services/routes/ops/redop";
import { operacaoKeys } from "./useOperacoes";

/** Fica sob o detalhe: associar ou retirar etapa relê o REDOP também. */
export function useRedop(opId: number, referencia: RedopReferencia) {
   return useQuery({
      queryKey: [...operacaoKeys.detail(opId), "redop", referencia],
      queryFn: ({ signal }) => getRedop(opId, referencia, signal),
      placeholderData: keepPreviousData,
   });
}
