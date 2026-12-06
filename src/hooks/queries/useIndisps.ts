import {
   useQuery,
   useMutation,
   useQueryClient,
   keepPreviousData,
} from "@tanstack/react-query";
import {
   getCrewIndisps,
   getIndispByUser,
   getIndispLogs,
   addIndisp,
   updateIndisp,
   deleteIndisp,
   IndispType,
   IndispFilters,
} from "services/routes/indisps";
import { escalaKeys } from "./useEscala";

// ========================================
// Query Keys - Centralizadas
// ========================================

export const indispKeys = {
   all: ["indisps"] as const,
   lists: () => [...indispKeys.all, "list"] as const,
   list: (filters?: IndispFilters) => [...indispKeys.lists(), filters] as const,
   byFunc: (func: string, from?: string, to?: string) =>
      [...indispKeys.all, "func", func, from, to] as const,
   byUser: (userId: number, filters?: IndispFilters) =>
      [...indispKeys.all, "user", userId, filters] as const,
   // Sob `all`: toda mutação de indisp (criar/editar/excluir) invalida a trilha.
   logs: (id: number) => [...indispKeys.all, "logs", id] as const,
};

// ========================================
// Queries
// ========================================

/**
 * Lista indisponibilidades por funcao e UAE dentro da janela [dateFrom, dateTo].
 * Usado na tabela principal (page.tsx)
 * - A janela e estavel durante a sessao, entao a key e estavel e a busca
 *   acontece uma unica vez por funcao (a navegacao e client-side).
 * - staleTime: 0 = dados sempre stale, refetch em toda mudanca
 * - placeholderData: keepPreviousData = mantem dados anteriores durante fetch
 * - refetchOnMount: 'always' = sempre refetch ao montar
 */
export function useCrewIndisps(func: string, dateFrom: string, dateTo: string) {
   return useQuery({
      queryKey: indispKeys.byFunc(func, dateFrom, dateTo),
      queryFn: ({ signal }) => getCrewIndisps(func, dateFrom, dateTo, signal),
      staleTime: 0,
      refetchOnMount: "always",
      placeholderData: keepPreviousData,
   });
}

/**
 * Lista indisponibilidades de um usuario especifico com filtros
 * Usado no modal de tripulante (tripIndisp.tsx)
 * - staleTime: 0 = dados sempre stale, refetch em toda mudanca
 * - placeholderData: keepPreviousData = mantem dados anteriores durante fetch
 */
export function useUserIndisps(
   userId: number | null | undefined,
   filters?: IndispFilters,
   enabled: boolean = true
) {
   return useQuery({
      queryKey: indispKeys.byUser(userId!, filters),
      queryFn: ({ signal }) => getIndispByUser(userId!, filters, signal),
      enabled: !!userId && enabled,
      staleTime: 0,
      placeholderData: keepPreviousData,
   });
}

/**
 * Histórico de auditoria de uma indisponibilidade (lista completa do
 * backend, sem paginação). `enabled` deve carregar a permissão de leitura
 * (dono ou `ops.indisp.view`): sem a permissão o backend responde 403 e a
 * seção cairia em erro.
 */
export function useIndispActionLogs(
   id: number | null | undefined,
   enabled: boolean
) {
   return useQuery({
      queryKey: indispKeys.logs(id!),
      queryFn: ({ signal }) => getIndispLogs(id!, signal),
      enabled: !!id && enabled,
      staleTime: 30_000,
   });
}

// ========================================
// Mutations
// ========================================

/**
 * Criar nova indisponibilidade
 */
export function useCreateIndisp() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: (data: IndispType) => addIndisp(data),
      onSuccess: () => {
         // Invalida todas as queries de indisps
         queryClient.invalidateQueries({ queryKey: indispKeys.all });
         queryClient.invalidateQueries({ queryKey: escalaKeys.all });
      },
   });
}

/**
 * Atualizar indisponibilidade existente
 */
export function useUpdateIndisp() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: (data: IndispType) => updateIndisp(data),
      onSuccess: () => {
         // Invalida todas as queries de indisps
         queryClient.invalidateQueries({ queryKey: indispKeys.all });
         queryClient.invalidateQueries({ queryKey: escalaKeys.all });
      },
   });
}

/**
 * Excluir indisponibilidade
 */
export function useDeleteIndisp() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: (id: number) => deleteIndisp(id),
      onSuccess: () => {
         // Invalida todas as queries de indisps
         queryClient.invalidateQueries({ queryKey: indispKeys.all });
         queryClient.invalidateQueries({ queryKey: escalaKeys.all });
      },
   });
}
