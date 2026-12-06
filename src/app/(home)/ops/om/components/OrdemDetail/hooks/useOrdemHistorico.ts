"use client";

import { useMemo } from "react";
import { useOrdemLogs } from "@/hooks/queries/useOrdens";
import {
   buildOrdemHistoricoEvents,
   type OrdemHistoricoEvent,
} from "../utils/ordemHistorico";

interface UseOrdemHistoricoResult {
   events: OrdemHistoricoEvent[];
   isLoading: boolean;
   isError: boolean;
   /** Retry em andamento: a UI desabilita "Tentar novamente" para não empilhar cliques. */
   isFetching: boolean;
   /** Há dado em cache: erro de refetch não deve esconder a trilha. */
   hasData: boolean;
   /** Em erro o TanStack Query não retenta sozinho: a UI precisa oferecer saída. */
   refetch: () => void;
}

/**
 * Histórico de auditoria de uma OM: busca os logs do recurso e os converte em
 * eventos com diff item a item. Só consulta quando há OM salva (na criação não
 * há id) e `podeVer` (`ops.ordem_missao.view`, o gate do backend).
 */
export function useOrdemHistorico(
   ordemId: number | null | undefined,
   podeVer: boolean
): UseOrdemHistoricoResult {
   const enabled = typeof ordemId === "number" && ordemId > 0 && podeVer;

   const { data, isLoading, isError, isFetching, refetch } = useOrdemLogs(
      ordemId,
      enabled
   );

   const events = useMemo(() => buildOrdemHistoricoEvents(data ?? []), [data]);

   return {
      events,
      isLoading: enabled && isLoading,
      isError,
      isFetching,
      hasData: data !== undefined,
      refetch,
   };
}
