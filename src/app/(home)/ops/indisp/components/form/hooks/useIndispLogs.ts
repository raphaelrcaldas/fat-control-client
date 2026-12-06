import { useIndispActionLogs } from "@/hooks/queries/useIndisps";

/**
 * Logs de alteração de uma indisponibilidade (histórico do form).
 * `enabled` deve incluir a permissão de leitura (dono ou `ops.indisp.view`).
 */
export function useIndispLogs(
   indispId: number | null | undefined,
   enabled: boolean
) {
   const { data, isLoading, isError, isFetching, refetch } =
      useIndispActionLogs(indispId, enabled);

   // `isError` sobe junto: sem ele, a falha de carga caía em `logs: []` e o
   // histórico se escondia como se o registro nunca tivesse sido alterado —
   // exatamente o que não pode acontecer numa trilha de auditoria.
   return { logs: data ?? [], isLoading, isError, isFetching, refetch };
}
