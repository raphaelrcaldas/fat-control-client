import { z } from "zod";
import request, { parseApiResponse, readApiData } from "../Api";
import type { ApiResponse, ApiResult } from "@/types/api";
import type { ProjetoAnvOut } from "./aeronaves";

const projetoRoute = "projetos/";
const tenantRoute = "tenants/";

// Zod Schemas (equivalentes aos Pydantic schemas de `schemas/projeto.py`)

// Mesma forma de `ProjetoAnvOut` (aeronaves): o tipo vem de lá, o schema só
// valida a resposta do catálogo.
export const ProjetoOutSchema = z.object({
   id_projeto: z.string(),
   modelo: z.string(),
   is_sim: z.boolean(),
}) satisfies z.ZodType<ProjetoAnvOut>;

/** Linha do catálogo: `tenants` são os `organizacao_id` que operam o projeto,
 *  em ordem ascendente (`[]` sem associação). */
export const ProjetoAdminOutSchema = ProjetoOutSchema.extend({
   tenants: z.array(z.string()),
});

export type ProjetoAdminOut = z.infer<typeof ProjetoAdminOutSchema>;

export interface ProjetoCreate {
   id_projeto: string;
   modelo: string;
   /** Só na criação: o backend usa `false` quando ausente. */
   is_sim?: boolean;
}

/** Só o modelo: `id_projeto` (a PK) e `is_sim` (definido na criação) o
 *  backend recusa (422) no corpo. */
export interface ProjetoUpdate {
   modelo: string;
}

// API Services — catálogo (admin de sistema)

export async function getProjetos(
   signal?: AbortSignal
): Promise<ProjetoAdminOut[]> {
   const response = await request("GET", projetoRoute, null, null, signal);
   const json = await readApiData<ApiResponse<ProjetoAdminOut[]>>(
      response,
      (message) => message || "Erro ao carregar projetos"
   );

   return z.array(ProjetoAdminOutSchema).parse(json.data);
}

export async function createProjeto(
   data: ProjetoCreate
): Promise<ApiResult<ProjetoAnvOut>> {
   return parseApiResponse<ProjetoAnvOut>(
      await request("POST", projetoRoute, data)
   );
}

export async function updateProjeto(
   idProjeto: string,
   data: ProjetoUpdate
): Promise<ApiResult<ProjetoAnvOut>> {
   return parseApiResponse<ProjetoAnvOut>(
      await request(
         "PUT",
         `${projetoRoute}${encodeURIComponent(idProjeto)}`,
         data
      )
   );
}

export async function deleteProjeto(
   idProjeto: string
): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request("DELETE", `${projetoRoute}${encodeURIComponent(idProjeto)}`)
   );
}

// API Services — organizações que operam o projeto (`tenant_projetos`)

export async function associarProjetoTenant(
   organizacaoId: string,
   idProjeto: string
): Promise<ApiResult<ProjetoAnvOut>> {
   return parseApiResponse<ProjetoAnvOut>(
      await request(
         "POST",
         `${tenantRoute}${encodeURIComponent(organizacaoId)}/projetos`,
         {
            projeto: idProjeto,
         }
      )
   );
}

export async function desassociarProjetoTenant(
   organizacaoId: string,
   idProjeto: string
): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request(
         "DELETE",
         `${tenantRoute}${encodeURIComponent(organizacaoId)}/projetos/${encodeURIComponent(idProjeto)}`
      )
   );
}
