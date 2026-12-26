import { useQuery } from "@tanstack/react-query";
import {
   getResources,
   getPermissions,
   createResource,
   updateResource,
   deleteResource,
   createPermission,
   updatePermission,
   deletePermission,
   type ResourceUpdate,
   type PermissionUpdate,
} from "services/routes/security/resources";
import { roleKeys, useAcessoMutation } from "./useRoles";

// ========================================
// Query Keys
// ========================================

export const securityKeys = {
   all: ["security"] as const,
   resources: () => [...securityKeys.all, "resources"] as const,
   permissions: () => [...securityKeys.all, "permissions"] as const,
};

// ========================================
// Queries
// ========================================

export function useResources() {
   return useQuery({
      queryKey: securityKeys.resources(),
      queryFn: getResources,
   });
}

export function usePermissions() {
   return useQuery({
      queryKey: securityKeys.permissions(),
      queryFn: () => getPermissions(),
   });
}

// ========================================
// Mutations
// ========================================

// Recurso, permissão e perfil mostram o nome um do outro: relê os três.
const CATALOGO = [securityKeys.all, roleKeys.list()];

export function useCreateResource() {
   return useAcessoMutation(createResource, "Erro ao criar recurso", CATALOGO);
}

export function useUpdateResource() {
   return useAcessoMutation(
      ({ id, data }: { id: number; data: ResourceUpdate }) =>
         updateResource(id, data),
      "Erro ao atualizar recurso",
      CATALOGO
   );
}

export function useDeleteResource() {
   return useAcessoMutation(
      deleteResource,
      "Erro ao excluir recurso",
      CATALOGO
   );
}

export function useCreatePermission() {
   return useAcessoMutation(
      createPermission,
      "Erro ao criar permissão",
      CATALOGO
   );
}

export function useUpdatePermission() {
   return useAcessoMutation(
      ({ id, data }: { id: number; data: PermissionUpdate }) =>
         updatePermission(id, data),
      "Erro ao atualizar permissão",
      CATALOGO
   );
}

export function useDeletePermission() {
   return useAcessoMutation(
      deletePermission,
      "Erro ao excluir permissão",
      CATALOGO
   );
}
