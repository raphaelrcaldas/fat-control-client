import {
   useQuery,
   useMutation,
   useQueryClient,
   queryOptions,
} from "@tanstack/react-query";
import {
   getDadosBancarios,
   getDadosBancariosOrfaos,
   getRemuneracaoMilitar,
   createDadosBancarios,
   updateDadosBancarios,
   deleteDadosBancarios,
   deleteDadosBancariosOrfaos,
   syncRemuneracaoPortal,
   DadosBancariosCreate,
   DadosBancariosUpdate,
} from "services/routes/cegep/dadosBancarios";
import { ApiError } from "services/Api";
import { sortByAntiguidade } from "utils/sortByAntiguidade";

// ========================================
// Query Keys - Centralizadas
// ========================================

export const dadosBancariosKeys = {
   all: ["dadosBancarios"] as const,
   list: () => [...dadosBancariosKeys.all, "list"] as const,
   orfaos: () => [...dadosBancariosKeys.all, "orfaos"] as const,
   remuneracao: (userId: number) =>
      [...dadosBancariosKeys.all, "remuneracao", userId] as const,
};

/**
 * Remuneração de um militar. Exposta como `queryOptions` (e não como hook)
 * porque quem a consome busca sob demanda, na ação do usuário — a proposta
 * lê a remuneração no instante em que o militar entra no cenário, não a cada
 * render. O `staleTime` longo torna repetição do mesmo militar gratuita.
 */
export function remuneracaoQueryOptions(userId: number) {
   return queryOptions({
      queryKey: dadosBancariosKeys.remuneracao(userId),
      queryFn: ({ signal }) => getRemuneracaoMilitar(userId, signal),
      staleTime: 1000 * 60 * 30,
      // Sem retry: o erro esperado aqui é 403 (sem permissão de PII), que não
      // é transitório — repetir só faria o usuário esperar o backoff para
      // receber a mesma negação.
      retry: false,
   });
}

// ========================================
// Queries
// ========================================

/** Dados bancários da organização, por antiguidade. */
export function useDadosBancarios() {
   return useQuery({
      queryKey: dadosBancariosKeys.list(),
      queryFn: async ({ signal }) =>
         sortByAntiguidade(await getDadosBancarios(signal)),
      staleTime: 0,
   });
}

/**
 * Lista de dados bancários órfãos (de militares desativados). `enabled`
 * permite não buscar para quem não pode limpá-los — o alerta não aparece.
 */
export function useDadosBancariosOrfaos({ enabled = true } = {}) {
   return useQuery({
      queryKey: dadosBancariosKeys.orfaos(),
      enabled,
      queryFn: async ({ signal }) => {
         const data = await getDadosBancariosOrfaos(signal);
         return sortByAntiguidade(data);
      },
      staleTime: 0,
   });
}

// ========================================
// Mutations
// ========================================

/**
 * Criar novos dados bancários
 */
export function useCreateDadosBancarios() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: async (data: DadosBancariosCreate) => {
         const result = await createDadosBancarios(data);
         if (!result.ok) {
            throw new ApiError(
               result.message || "Erro ao criar dados bancários",
               result.errors
            );
         }
         return result;
      },
      onSuccess: () => {
         queryClient.invalidateQueries({ queryKey: dadosBancariosKeys.all });
      },
   });
}

/**
 * Atualizar dados bancários existentes
 */
export function useUpdateDadosBancarios() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: async ({
         id,
         data,
      }: {
         id: number;
         data: DadosBancariosUpdate;
      }) => {
         const result = await updateDadosBancarios(id, data);
         if (!result.ok) {
            throw new ApiError(
               result.message || "Erro ao atualizar dados bancários",
               result.errors
            );
         }
         return result;
      },
      onSuccess: () => {
         queryClient.invalidateQueries({ queryKey: dadosBancariosKeys.all });
      },
   });
}

/**
 * Sincronizar remuneração com o Portal da Transparência
 * (apenas consulta — não persiste no banco)
 */
export function useSyncRemuneracaoPortal() {
   return useMutation({
      mutationFn: ({
         user_id,
         mes_ano,
      }: {
         user_id: number;
         mes_ano: string;
      }) => syncRemuneracaoPortal(user_id, mes_ano),
   });
}

/**
 * Remover em lote registros órfãos por seleção parcial
 */
export function useDeleteDadosBancariosOrfaos() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: async (ids: number[]) => {
         const result = await deleteDadosBancariosOrfaos(ids);
         if (!result.ok) {
            throw new ApiError(
               result.message || "Erro ao limpar dados bancários órfãos",
               result.errors
            );
         }
         return result;
      },
      onSuccess: () => {
         queryClient.invalidateQueries({ queryKey: dadosBancariosKeys.all });
      },
   });
}

/**
 * Deletar dados bancários
 */
export function useDeleteDadosBancarios() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: async (id: number) => {
         const result = await deleteDadosBancarios(id);
         if (!result.ok) {
            throw new ApiError(
               result.message || "Erro ao deletar dados bancários",
               result.errors
            );
         }
         return result;
      },
      onSuccess: () => {
         queryClient.invalidateQueries({ queryKey: dadosBancariosKeys.all });
      },
   });
}
