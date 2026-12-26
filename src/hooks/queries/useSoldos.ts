import {
   useQuery,
   useMutation,
   useQueryClient,
   keepPreviousData,
} from "@tanstack/react-query";
import {
   getSoldos,
   createSoldo,
   updateSoldo,
   deleteSoldo,
   type SoldoCreate,
   type SoldoUpdate,
} from "services/routes/admin/soldos";
import { invalidateFinanceiro } from "./financeiroInvalidation";

// ========================================
// Query Keys - Centralizadas
// ========================================

export interface GetSoldosParams {
   circulo?: string;
   activeOnly?: boolean;
}

export const soldoKeys = {
   all: ["soldos"] as const,
   lists: () => [...soldoKeys.all, "list"] as const,
   list: (filters?: GetSoldosParams) =>
      [...soldoKeys.lists(), filters] as const,
};

// ========================================
// Queries
// ========================================

/**
 * Lista de soldos com filtros
 */
export function useSoldos(params?: GetSoldosParams) {
   return useQuery({
      queryKey: soldoKeys.list(params),
      queryFn: () => getSoldos(params?.circulo, params?.activeOnly),
      placeholderData: keepPreviousData,
   });
}

// ========================================
// Mutations
// ========================================

/**
 * Criar novo soldo
 */
export function useCreateSoldo() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: (data: SoldoCreate) => createSoldo(data),
      onSuccess: () => {
         invalidateFinanceiro(queryClient, soldoKeys.all);
      },
   });
}

/**
 * Atualizar soldo existente
 */
export function useUpdateSoldo() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: ({ id, data }: { id: number; data: SoldoUpdate }) =>
         updateSoldo(id, data),
      onSuccess: () => {
         invalidateFinanceiro(queryClient, soldoKeys.all);
      },
   });
}

/**
 * Deletar soldo
 */
export function useDeleteSoldo() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: (id: number) => deleteSoldo(id),
      onSuccess: () => {
         invalidateFinanceiro(queryClient, soldoKeys.all);
      },
   });
}
