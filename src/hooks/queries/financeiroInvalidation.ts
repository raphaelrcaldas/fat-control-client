import type { QueryClient, QueryKey } from "@tanstack/react-query";
import type { MissoesRequest } from "services/routes/cegep/missoes";
import type { ComissFilters } from "services/routes/cegep/comiss";
import { pagamentoKeys } from "./usePagamentos";

export const missaoKeys = {
   all: ["missoes-cegep"] as const,
   lists: () => [...missaoKeys.all, "list"] as const,
   list: (filters?: Partial<MissoesRequest>) =>
      [...missaoKeys.lists(), filters] as const,
   details: () => [...missaoKeys.all, "detail"] as const,
   detail: (id: number) => [...missaoKeys.details(), id] as const,
};

export const comissKeys = {
   all: ["comiss"] as const,
   lists: () => [...comissKeys.all, "list"] as const,
   list: (filters?: ComissFilters) => [...comissKeys.lists(), filters] as const,
   details: () => [...comissKeys.all, "detail"] as const,
   detail: (id: number) => [...comissKeys.details(), id] as const,
   aberto: (userId: number) => [...comissKeys.all, "aberto", userId] as const,
};

/**
 * Invalida os consumidores dos custos que o backend recalcula (missões,
 * comissionamentos e pagamentos). Não aguarda o refetch: quem chama não deve
 * bloquear a navegação. Só a releitura do catálogo é devolvida, para a janela
 * dele fechar com a lista já atual.
 */
export function invalidateFinanceiro(
   queryClient: QueryClient,
   catalogKey?: QueryKey
) {
   const keys: QueryKey[] = [missaoKeys.all, comissKeys.all, pagamentoKeys.all];
   for (const queryKey of keys) queryClient.invalidateQueries({ queryKey });
   return catalogKey && queryClient.invalidateQueries({ queryKey: catalogKey });
}
