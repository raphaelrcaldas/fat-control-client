import {
   keepPreviousData,
   useMutation,
   useQuery,
   useQueryClient,
} from "@tanstack/react-query";
import {
   createRole,
   deleteRole,
   getRoles,
   getUserAccess,
   getUsersRoles,
   setUserRoles,
   updateRole,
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
   userAccess: (userId: number | null, organizacaoId: string | null) =>
      [...roleKeys.usersRoles(), userId, organizacaoId] as const,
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

/** Leitura própria do militar: a lista só traz a organização ativa. */
export function useUserAccess(
   userId: number | null,
   organizacaoId: string | null,
   enabled: boolean
) {
   return useQuery({
      queryKey: roleKeys.userAccess(userId, organizacaoId),
      queryFn: ({ signal }) => getUserAccess(userId!, organizacaoId, signal),
      enabled: enabled && userId !== null,
      // É a base da comparação na gravação: nunca reaproveitar leitura antiga
      gcTime: 0,
   });
}

// ========================================
// Mutations
// ========================================

export function useSetUserRoles() {
   const queryClient = useQueryClient();
   return useMutation({
      mutationFn: ({
         userId,
         ...payload
      }: UserRolesPayload & { userId: number }) =>
         setUserRoles(userId, payload),
      onSuccess: (result) => {
         // No 409 a lista em tela também está velha
         if (result.ok || result.status === 409) {
            queryClient.invalidateQueries({ queryKey: roleKeys.usersRoles() });
         }
      },
   });
}

/**
 * Cadastro de perfis: o nome aparece no catálogo e nos vínculos, por isso
 * invalida tudo. Sem `return`: o envio não espera o refetch.
 */
function useRoleWrite<T>(
   mutationFn: (variables: T) => ReturnType<typeof createRole>
) {
   const queryClient = useQueryClient();
   return useMutation({
      mutationFn,
      onSettled: () => {
         queryClient.invalidateQueries({ queryKey: roleKeys.all });
      },
   });
}

export function useSaveRole() {
   return useRoleWrite(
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
              })
   );
}

export function useDeleteRole() {
   return useRoleWrite((roleId: number) => deleteRole(roleId));
}
