import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "services/Api";
import {
   getProjetos,
   createProjeto,
   updateProjeto,
   deleteProjeto,
   associarProjetoTenant,
   desassociarProjetoTenant,
   type ProjetoCreate,
   type ProjetoUpdate,
} from "services/routes/projetos";
import type { ApiResult } from "@/types/api";

// ========================================
// Query Keys
// ========================================

export const projetoKeys = {
   all: ["projetos"] as const,
   list: () => [...projetoKeys.all, "list"] as const,
};

// ========================================
// Queries
// ========================================

/** Catálogo global de projetos, com as organizações que operam cada um. */
export function useProjetos() {
   return useQuery({
      queryKey: projetoKeys.list(),
      queryFn: ({ signal }) => getProjetos(signal),
   });
}

// ========================================
// Mutations
// ========================================

/**
 * Toda escrita lança `ApiError` (preserva o `errors` do 422) e invalida a
 * lista. O `onSuccess` devolve a promessa da invalidação: a mutation só
 * termina com a lista já recarregada, então o botão segue ocupado até a tela
 * mostrar o estado novo — sem o instante em que o chip antigo ainda aparece.
 */
function useProjetoMutation<TVars, TData>(
   mutationFn: (vars: TVars) => Promise<ApiResult<TData>>,
   erroPadrao: string
) {
   const queryClient = useQueryClient();
   return useMutation({
      mutationFn: async (vars: TVars) => {
         const result = await mutationFn(vars);
         if (!result.ok) {
            throw new ApiError(result.message ?? erroPadrao, result.errors);
         }
         return result;
      },
      onSuccess: () =>
         queryClient.invalidateQueries({ queryKey: projetoKeys.list() }),
   });
}

export function useCreateProjeto() {
   return useProjetoMutation(
      (data: ProjetoCreate) => createProjeto(data),
      "Erro ao cadastrar projeto"
   );
}

export function useUpdateProjeto() {
   return useProjetoMutation(
      ({ idProjeto, data }: { idProjeto: string; data: ProjetoUpdate }) =>
         updateProjeto(idProjeto, data),
      "Erro ao atualizar projeto"
   );
}

export function useDeleteProjeto() {
   return useProjetoMutation(
      (idProjeto: string) => deleteProjeto(idProjeto),
      "Erro ao excluir projeto"
   );
}

export interface TenantProjetoVars {
   organizacaoId: string;
   idProjeto: string;
}

export function useAssociarProjeto() {
   return useProjetoMutation(
      ({ organizacaoId, idProjeto }: TenantProjetoVars) =>
         associarProjetoTenant(organizacaoId, idProjeto),
      "Erro ao associar projeto"
   );
}

export function useDesassociarProjeto() {
   return useProjetoMutation(
      ({ organizacaoId, idProjeto }: TenantProjetoVars) =>
         desassociarProjetoTenant(organizacaoId, idProjeto),
      "Erro ao desassociar projeto"
   );
}
