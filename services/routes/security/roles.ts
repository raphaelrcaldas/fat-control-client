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
// Cadastro de perfis
// ========================================

export interface RolePayload {
   name: string;
   description: string;
   permission_ids: number[];
}

export interface RoleUpdatePayload extends RolePayload {
   /** O que a tela mostrava: se o banco divergir, a API responde 409 */
   permission_ids_atuais: number[];
}

type RoleWriteResult = ApiResult<null> & { status: number };

async function writeRole(
   method: "POST" | "PUT" | "DELETE",
   path: string,
   payload: RolePayload | null = null
): Promise<RoleWriteResult> {
   const response = await request(method, path, payload);

   return {
      ...(await parseApiResponse<null>(response)),
      status: response.status,
   };
}

export function createRole(payload: RolePayload) {
   return writeRole("POST", rolesPath, payload);
}

export function updateRole(roleId: number, payload: RoleUpdatePayload) {
   return writeRole("PUT", `${rolesPath}${roleId}`, payload);
}

export function deleteRole(roleId: number) {
   return writeRole("DELETE", `${rolesPath}${roleId}`);
}
