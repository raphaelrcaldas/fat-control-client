import {
   keepPreviousData,
   useMutation,
   useQuery,
   useQueryClient,
   type QueryKey,
} from "@tanstack/react-query";
import type { ApiResult } from "@/types/api";
import { ApiError } from "services/Api";
import {
   createRole,
   deleteRole,
   getRoles,
   getUserAccess,
   getUsersRoles,
   setUserRoles,
   updateRole,
   type Role,
   type RolePayload,
   type UserRolesPayload,
} from "services/routes/security/roles";
import { sortByAntiguidade } from "utils/sortByAntiguidade";

// ========================================
// Query Keys
// ========================================

export const roleKeys = {
   all: ["roles"] as const,
   list: () => [...roleKeys.all, "list"] as const,
   usersRoles: () => [...roleKeys.all, "users"] as const,
   // Fora de `usersRoles`: a gravação relê a lista, e reler também a base da
   // janela aberta mudaria a janela no meio do envio.
   userAccess: (userId: number | undefined, organizacaoId: string | null) =>
      [...roleKeys.all, "access", userId, organizacaoId] as const,
};

// ========================================
// Queries
// ========================================

export function useUsersRoles() {
   return useQuery({
      queryKey: roleKeys.usersRoles(),
      queryFn: getUsersRoles,
      // Ordena por antiguidade sem mutar o cache (cópia nova)
      select: sortByAntiguidade,
      placeholderData: keepPreviousData,
   });
}

export function useRoles() {
   return useQuery({
      queryKey: roleKeys.list(),
      queryFn: getRoles,
   });
}

/** Perfis de um militar numa organização: a lista só traz a organização ativa.
 *  `atuais` evita a leitura quando a lista já os trouxe. */
export function useUserAccess(
   userId: number | undefined,
   organizacaoId: string | null,
   atuais?: Role[]
) {
   return useQuery({
      queryKey: roleKeys.userAccess(userId, organizacaoId),
      queryFn: ({ signal }) => getUserAccess(userId!, organizacaoId, signal),
      enabled: userId !== undefined,
      initialData: atuais,
      // É a base da comparação na gravação: nunca reaproveitar leitura antiga
      gcTime: 0,
   });
}

// ========================================
// Mutations
// ========================================

/**
 * Gravação do controle de acesso. Lança `ApiError`, para o `errors` do 422 chegar
 * ao formulário. `onSettled`: uma recusa (404, 409) também indica lista velha; a
 * promessa devolvida faz a gravação esperar a releitura.
 */
export function useAcessoMutation<TVars>(
   mutationFn: (
      vars: TVars
   ) => Promise<ApiResult<unknown> & { status?: number }>,
   erroPadrao: string,
   queryKeys: QueryKey[]
) {
   const queryClient = useQueryClient();
   return useMutation({
      mutationFn: async (vars: TVars) => {
         const result = await mutationFn(vars);
         if (!result.ok) {
            throw new ApiError(
               result.message || erroPadrao,
               result.errors,
               result.status
            );
         }
         return result;
      },
      onSettled: () =>
         Promise.all(
            queryKeys.map((queryKey) =>
               queryClient.invalidateQueries({ queryKey })
            )
         ),
   });
}

export function useSetUserRoles() {
   return useAcessoMutation(
      ({ userId, ...payload }: UserRolesPayload & { userId: number }) =>
         setUserRoles(userId, payload),
      "Erro ao salvar o acesso",
      [roleKeys.usersRoles()]
   );
}

// O nome do perfil aparece no cadastro e nos vínculos: relê os dois.

export function useSaveRole() {
   return useAcessoMutation(
      ({
         roleId,
         permissionIdsAtuais,
         payload,
      }: {
         roleId: number | null;
         permissionIdsAtuais: number[];
         payload: RolePayload;
      }) =>
         roleId === null
            ? createRole(payload)
            : updateRole(roleId, {
                 ...payload,
                 permission_ids_atuais: permissionIdsAtuais,
              }),
      "Erro ao salvar o perfil",
      [roleKeys.all]
   );
}

export function useDeleteRole() {
   return useAcessoMutation(deleteRole, "Erro ao excluir o perfil", [
      roleKeys.all,
   ]);
}
