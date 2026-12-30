import { useQuery, keepPreviousData } from "@tanstack/react-query";
import {
   getPgts,
   getPgtsTotais,
   PagamentosFilters,
} from "services/routes/cegep/financeiro";

// ========================================
// Query Keys - Centralizadas
// ========================================

export const pagamentoKeys = {
   all: ["pagamentos"] as const,
   lists: () => [...pagamentoKeys.all, "list"] as const,
   list: (filters?: PagamentosFilters) =>
      [...pagamentoKeys.lists(), filters] as const,
   totais: (filters?: PagamentosFilters) =>
      [...pagamentoKeys.all, "totals", filters] as const,
};

// ========================================
// Queries
// ========================================

/**
 * Lista paginada de pagamentos com filtros
 * Usa keepPreviousData para paginacao suave
 */
export function usePagamentos(
   filters?: PagamentosFilters,
   options?: { enabled?: boolean }
) {
   return useQuery({
      queryKey: pagamentoKeys.list(filters),
      queryFn: ({ signal }) => getPgts(filters, signal),
      placeholderData: keepPreviousData,
      enabled: options?.enabled ?? true,
   });
}

/**
 * Totais do filtro inteiro (sem página nem limite). Sem `keepPreviousData`: o
 * valor do filtro anterior passaria pelo do novo.
 */
export function usePagamentosTotais(filters?: PagamentosFilters) {
   return useQuery({
      queryKey: pagamentoKeys.totais(filters),
      queryFn: ({ signal }) => getPgtsTotais(filters, signal),
   });
}
