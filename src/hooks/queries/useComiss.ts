import {
   useQuery,
   useMutation,
   useQueryClient,
   keepPreviousData,
} from "@tanstack/react-query";
import {
   getCmtos,
   getComissRecords,
   getCmtoById,
   createCmto,
   updateCmto,
   deleteCmto,
   getComissSummary,
   getComissAberto,
   ComissFilters,
   Comiss,
} from "services/routes/cegep/comiss";
import { ApiError } from "services/Api";
import { comissKeys, invalidateFinanceiro } from "./financeiroInvalidation";

// ========================================
// Query Keys - Centralizadas
// ========================================

export { comissKeys };

// ========================================
// Queries
// ========================================

/**
 * Lista de comissionamentos com filtros
 * Usa keepPreviousData para transicao suave entre filtros
 */
export function useComissList(filters?: ComissFilters) {
   return useQuery({
      queryKey: comissKeys.list(filters),
      queryFn: ({ signal }) => getCmtos(filters, signal),
      placeholderData: keepPreviousData,
   });
}

/** Lista com metadados do histórico; os consumidores de arrays usam useComissList. */
export function useComissRecords(filters: ComissFilters, enabled = true) {
   return useQuery({
      enabled,
      queryKey: [...comissKeys.lists(), "records", filters],
      queryFn: ({ signal }) => getComissRecords(filters, signal),
      placeholderData: keepPreviousData,
   });
}

/**
 * Detalhes de um comissionamento com missoes
 * gcTime: 0 remove cache ao fechar, forcando novo fetch ao reabrir
 * Ideal para trabalho colaborativo
 */
export function useComissDetail(id: number | null | undefined) {
   return useQuery({
      queryKey: comissKeys.detail(id!),
      queryFn: ({ signal }) => getCmtoById(id!, signal),
      enabled: !!id,
      gcTime: 0,
   });
}

/**
 * Comissionamento aberto do militar escolhido no cadastro. Sem cache e sem
 * `keepPreviousData`: a resposta é sempre nova e nunca a de outro militar.
 * Relê ao voltar à aba, onde o aberto pode ter sido resolvido.
 *
 * `falhou`: a última consulta falhou; aí o dado anterior não vale (`aberto`
 * fica indefinido) e não bloqueia o cadastro.
 */
export function useComissAberto(userId: number | undefined) {
   const consulta = useQuery({
      queryKey: comissKeys.aberto(userId!),
      queryFn: ({ signal }) => getComissAberto(userId!, signal),
      enabled: !!userId,
      staleTime: 0,
      gcTime: 0,
      refetchOnWindowFocus: true,
   });
   // Na nova tentativa o estado de falha continua até o sucesso: com dado, o
   // `isError` persiste; sem dado, o TanStack o zera e restam as datas.
   const falhou =
      consulta.isError || consulta.errorUpdatedAt > consulta.dataUpdatedAt;
   return {
      aberto: falhou ? undefined : consulta.data,
      falhou,
      isFetching: consulta.isFetching,
      refetch: consulta.refetch,
   };
}

// ========================================
// Mutations
// ========================================

/**
 * Criar novo comissionamento
 */
export function useCreateComiss() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: async (data: Comiss) => {
         const result = await createCmto(data);
         if (!result.ok) {
            throw new ApiError(
               result.message ?? "Erro ao salvar o comissionamento",
               result.errors
            );
         }
         return result;
      },
      onSuccess: () => {
         invalidateFinanceiro(queryClient);
      },
   });
}

/**
 * Atualizar comissionamento existente
 */
export function useUpdateComiss() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: async (data: Comiss) => {
         const result = await updateCmto(data);
         if (!result.ok) {
            throw new ApiError(
               result.message ?? "Erro ao salvar o comissionamento",
               result.errors
            );
         }
         return result;
      },
      // Fechar/reabrir recalcula missões no backend
      onSuccess: () => {
         invalidateFinanceiro(queryClient);
      },
   });
}

/**
 * Excluir comissionamento (2 etapas)
 * Sem confirm: retorna preview com missoes vinculadas
 * Com confirm: executa exclusao em cascata
 * Com preview: modo só-prévia, nunca exclui e sempre devolve `data`
 */
export function useDeleteComiss() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: async ({
         id,
         confirm,
         preview,
      }: {
         id: number;
         confirm?: boolean;
         preview?: boolean;
      }) => {
         const result = await deleteCmto(id, confirm, preview);
         if (!result.ok) {
            throw new ApiError(
               result.message ?? "Erro ao excluir comissionamento",
               result.errors
            );
         }
         return result;
      },
      onSuccess: (result, { preview }) => {
         if (!preview && !result.data) {
            invalidateFinanceiro(queryClient);
         }
      },
   });
}

/**
 * Retorna os totais e as listagens para a dashboard financeira de comissionamentos
 */
export function useComissSummary(ano: number) {
   return useQuery({
      queryKey: [...comissKeys.all, "summary", ano] as const,
      queryFn: ({ signal }) => getComissSummary(ano, signal),
      enabled: !!ano,
      placeholderData: keepPreviousData,
   });
}
