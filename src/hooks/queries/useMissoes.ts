import {
   useQuery,
   useMutation,
   useQueryClient,
   keepPreviousData,
} from "@tanstack/react-query";
import {
   getFragMissoes,
   getFragMissao,
   getPostosMissao,
   createUpdateFragMis,
   deleteFragMis,
   MissoesRequest,
   PeriodoMissao,
   PostosMissaoRequest,
   Missao,
} from "services/routes/cegep/missoes";
import { ApiError } from "services/Api";
import { pagamentoKeys } from "./usePagamentos";
import {
   comissKeys,
   invalidateFinanceiro,
   missaoKeys,
} from "./financeiroInvalidation";

// ========================================
// Query Keys - Centralizadas
// ========================================

export { missaoKeys };

// ========================================
// Queries
// ========================================

/**
 * Lista paginada de missoes com filtros
 * Usa keepPreviousData para paginacao suave
 */
export function useMissoes(
   filters?: Partial<MissoesRequest>,
   { enabled = true }: { enabled?: boolean } = {}
) {
   return useQuery({
      enabled,
      queryKey: missaoKeys.list(filters),
      queryFn: ({ signal }) => getFragMissoes(filters, signal),
      placeholderData: keepPreviousData,
   });
}

/**
 * Missões pendentes, sem os filtros da tela. A chave fica sob as listas, que
 * salvar e excluir missão já invalidam.
 */
export function useMissoesPendentes() {
   const filters = { status: "pendente", per_page: 100 } as const;
   return useQuery({
      queryKey: missaoKeys.list(filters),
      queryFn: ({ signal }) => getFragMissoes(filters, signal),
   });
}

/**
 * Buscar uma missão específica por ID
 */
export function useMissao(id: number) {
   return useQuery({
      queryKey: missaoKeys.detail(id),
      queryFn: ({ signal }) => getFragMissao(id, signal),
      enabled: !!id && id > 0,
   });
}

/**
 * Posto de cada militar no período da missão, com os avisos. Sem o período
 * preenchido não há o que consultar.
 */
export function usePostosMissao(
   periodo: PeriodoMissao,
   militares: PostosMissaoRequest["militares"],
   { enabled = true }: { enabled?: boolean } = {}
) {
   const payload = { ...periodo, militares };
   return useQuery({
      queryKey: [...missaoKeys.all, "postos", payload],
      queryFn: ({ signal }) => getPostosMissao(payload, signal),
      enabled:
         enabled && !!periodo.afast && !!periodo.regres && militares.length > 0,
      // O aviso leva ao histórico em outra aba: na volta, consulta de novo.
      staleTime: 0,
      refetchOnWindowFocus: true,
   });
}

// ========================================
// Mutations
// ========================================

/**
 * Criar ou atualizar missao (unificado conforme API backend)
 */
export function useCreateUpdateMissao() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: async (data: Missao) => {
         const result = await createUpdateFragMis(data);
         if (!result.ok) {
            throw new ApiError(
               result.message ?? "Erro ao salvar missão",
               result.errors
            );
         }
         return result;
      },
      onSuccess: () => {
         // Também invalida o detalhe (inclui logs) da missão editada
         invalidateFinanceiro(queryClient);
      },
   });
}

/**
 * Excluir missao
 */
export function useDeleteMissao() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: async (id: number) => {
         const result = await deleteFragMis(id);
         if (!result.ok) {
            throw new ApiError(
               result.message ?? "Erro ao deletar missão",
               result.errors
            );
         }
         return result;
      },
      onSuccess: () => {
         // Sem missaoKeys.all: refaria o detalhe da missão excluída (404)
         queryClient.invalidateQueries({ queryKey: missaoKeys.lists() });
         queryClient.invalidateQueries({ queryKey: comissKeys.all });
         queryClient.invalidateQueries({ queryKey: pagamentoKeys.all });
      },
   });
}
