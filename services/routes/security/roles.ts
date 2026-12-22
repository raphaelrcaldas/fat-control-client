import request, { parseApiResponse, readApiData } from "../../Api";
import type { ApiResponse, ApiResult } from "@/types/api";
import { secRoute } from ".";
import { UserPublic } from "../users";

const rolesPath = secRoute + "roles/";

export interface Role {
   id: number;
   name: string;
   description: string;
}

export interface PermissionDetail {
   id: number;
   resource: string;
   action: string;
   description: string;
}

export interface RoleDetail extends Role {
   permissions: PermissionDetail[];
}

export interface UserWithRole {
   role: Role;
   user: UserPublic;
   organizacao_id: string | null;
}

export async function getUsersRoles(): Promise<UserWithRole[]> {
   const response = await request("GET", rolesPath + "users/");
   const json = await readApiData<ApiResponse<UserWithRole[]>>(response);

   return json.data!;
}

/** Perfis de um militar em uma organização; `null` é o contexto Sistema. */
export async function getUserAccess(
   userId: number,
   organizacaoId: string | null,
   signal?: AbortSignal
): Promise<Role[]> {
   const response = await request(
      "GET",
      `${rolesPath}users/${userId}`,
      null,
      organizacaoId ? { organizacao_id: organizacaoId } : null,
      signal
   );
   const json = await readApiData<ApiResponse<Role[]>>(response);

   return json.data!;
}

export interface UserRolesPayload {
   organizacao_id: string | null;
   /** Conjunto final; vazio remove todo o acesso na organização. */
   role_ids: number[];
   /** O que a tela mostrava; a API responde 409 se o banco já mudou. */
   role_ids_atuais: number[];
}

export async function setUserRoles(
   userId: number,
   payload: UserRolesPayload
): Promise<ApiResult<null> & { status: number }> {
   const response = await request(
      "PUT",
      `${rolesPath}users/${userId}`,
      payload
   );

   return {
      ...(await parseApiResponse<null>(response)),
      status: response.status,
   };
}

export async function getRoles(): Promise<RoleDetail[]> {
   const response = await request("GET", rolesPath);
   const json = await readApiData<ApiResponse<RoleDetail[]>>(response);

   return json.data!;
}

export async function getRoleDetail(roleId: number): Promise<RoleDetail> {
   const response = await request("GET", `${rolesPath}/${roleId}`);
   const json = await readApiData<ApiResponse<RoleDetail>>(response);

   return json.data!;
}

// ========================================
// Role-Permission Management
// ========================================

export async function addRolePermission(
   roleId: number,
   permissionId: number
): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request("POST", `${rolesPath}${roleId}/permissions/`, {
         permission_id: permissionId,
      })
   );
}

export async function removeRolePermission(
   roleId: number,
   permissionId: number
): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request(
         "DELETE",
         `${rolesPath}${roleId}/permissions/${permissionId}`
      )
   );
}
