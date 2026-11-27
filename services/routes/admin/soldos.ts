import request, { ApiError, readApiData } from "../../Api";
import type { ApiMutation, ApiResponse } from "@/types/api";

const soldosRoute = "admin/soldos/";

export interface PostoGradSimple {
   short: string;
   mid: string;
   long: string;
   circulo: string;
   ant: number;
}

export interface SoldoPublic {
   id: number;
   pg: string;
   data_inicio: string;
   data_fim: string | null;
   valor: number;
   posto_grad: PostoGradSimple | null;
}

export interface SoldoCreate {
   pg: string;
   data_inicio: string;
   data_fim?: string | null;
   valor: number;
}

export interface SoldoUpdate {
   pg?: string;
   data_inicio?: string;
   data_fim?: string | null;
   valor?: number;
}

export interface SoldoStats {
   total: number;
   min_valor: number | null;
   max_valor: number | null;
}

// GET - Retorna estatisticas dos soldos
export async function getSoldoStats(circulo?: string): Promise<SoldoStats> {
   const params: Record<string, string> = {};

   if (circulo && circulo.trim() !== "") {
      params.circulo = circulo;
   }

   const response = await request(
      "GET",
      `${soldosRoute}stats`,
      null,
      Object.keys(params).length > 0 ? params : null
   );

   const json = await readApiData<ApiResponse<SoldoStats>>(response);

   return json.data as SoldoStats;
}

// GET - Lista todos os soldos
export async function getSoldos(
   circulo?: string,
   activeOnly?: boolean
): Promise<SoldoPublic[]> {
   const params: Record<string, string> = {};

   if (circulo && circulo.trim() !== "") {
      params.circulo = circulo;
   }

   if (activeOnly) {
      params.active_only = "true";
   }

   const response = await request(
      "GET",
      soldosRoute,
      null,
      Object.keys(params).length > 0 ? params : null
   );

   const json = await readApiData<ApiResponse<SoldoPublic[]>>(response);

   return json.data || [];
}

// GET - Busca soldo por ID
export async function getSoldoById(soldo_id: number): Promise<SoldoPublic> {
   const response = await request("GET", `${soldosRoute}${soldo_id}`);

   const json = await readApiData<ApiResponse<SoldoPublic>>(response);

   return json.data as SoldoPublic;
}

// POST - Cria novo soldo
export async function createSoldo(
   data: SoldoCreate
): Promise<ApiMutation<SoldoPublic>> {
   const response = await request("POST", soldosRoute, data);

   const json: ApiResponse<SoldoPublic> = await response.json();
   if (!response.ok) {
      throw new ApiError(json.message || "Erro ao criar soldo", json.errors);
   }

   return { data: json.data as SoldoPublic, message: json.message };
}

// PUT - Atualiza soldo existente
export async function updateSoldo(
   soldo_id: number,
   data: SoldoUpdate
): Promise<ApiMutation<SoldoPublic>> {
   const response = await request("PUT", `${soldosRoute}${soldo_id}`, data);

   const json: ApiResponse<SoldoPublic> = await response.json();
   if (!response.ok) {
      throw new ApiError(
         json.message || "Erro ao atualizar soldo",
         json.errors
      );
   }

   return { data: json.data as SoldoPublic, message: json.message };
}

// DELETE - Deleta soldo
export async function deleteSoldo(soldo_id: number): Promise<ApiMutation> {
   const response = await request("DELETE", `${soldosRoute}${soldo_id}`);

   const json: ApiResponse<null> = await response.json();
   if (!response.ok) {
      throw new ApiError(json.message || "Erro ao deletar soldo", json.errors);
   }

   return { data: null, message: json.message };
}
