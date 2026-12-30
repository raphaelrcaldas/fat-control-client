import request, { parseApiResponse, readApiData } from "../../Api";
import type { ApiResponse, ApiPaginatedResponse, ApiResult } from "@/types/api";
import { cegepRoute } from ".";
import { Missao } from "./missoes";
import { UserPublic } from "../users";

const comissRoute = cegepRoute + "comiss/";

export interface Comiss {
   id?: number | null;
   user_id: number;
   user?: UserPublic;
   status: string;
   dep: boolean;

   data_ab: string;
   qtd_aj_ab: number;
   valor_aj_ab: number;

   data_fc: string;
   qtd_aj_fc: number;
   valor_aj_fc: number;

   dias_cumprir: number | null;

   doc_prop: string;
   doc_aut: string;
   doc_enc: string | null;
}

/** O registro sem o militar, que a escrita manda em `user_id`. */
export type ComissRegistro = Omit<Comiss, "user_id" | "user">;

// Lista de comissionamentos (sem missões). A API manda o militar só em `user`.
export interface ComissList extends ComissRegistro {
   user: UserPublic;
   dias_comp: number;
   diarias_comp: number;
   vals_comp: number;
   modulo: boolean;
   completude: number;
   missoes_count: number;
}

export interface ComissLogUser {
   id: number;
   p_g: string;
   nome_guerra: string;
}

export interface ComissLogSnapshot {
   status: string;
   user_id?: number;
   dep: boolean;
   data_ab: string;
   qtd_aj_ab: number;
   valor_aj_ab: number;
   data_fc: string;
   qtd_aj_fc: number;
   valor_aj_fc: number;
   dias_cumprir: number | null;
   doc_prop: string;
   doc_aut: string;
   doc_enc: string | null;
}

export interface ComissLog {
   id: number;
   user: ComissLogUser;
   action: string;
   before: ComissLogSnapshot | null;
   after: ComissLogSnapshot | null;
   timestamp: string;
}

// Detalhe de comissionamento (com missões e logs de auditoria)
export interface ComissWithMiss extends ComissList {
   missoes: Missao[];
   cache_inconsistente: boolean;
   logs: ComissLog[];
}

export const COMISS_SORT_KEYS = [
   "militar",
   "data_ab",
   "data_fc",
   "tipo",
   "completude",
   "modulo",
   "previsto",
   "computado",
   "restante",
] as const;

export type ComissOrderBy = (typeof COMISS_SORT_KEYS)[number];
export type ComissRecordsResponse =
   ApiResponse<ComissList[]> | ApiPaginatedResponse<ComissList>;

export interface ComissFilters {
   status?: string;
   search?: string;
   pg?: string[];
   tipo?: string;
   modulo?: string;
   order_by?: ComissOrderBy;
   direction?: "asc" | "desc";
   page?: number;
   per_page?: number;
}

export async function getCmtos(
   filters?: ComissFilters,
   signal?: AbortSignal
): Promise<ComissList[]> {
   const json = await getComissRecords(filters, signal);
   return json.data || [];
}

export async function getComissRecords(
   filters?: ComissFilters,
   signal?: AbortSignal
): Promise<ComissRecordsResponse> {
   const response = await request(
      "GET",
      comissRoute,
      null,
      {
         status: filters?.status ?? "aberto",
         search: filters?.search ?? "",
         pg: filters?.pg?.length ? filters.pg.join(",") : "",
         tipo: filters?.tipo ?? "",
         modulo: filters?.modulo ?? "",
         order_by: filters?.order_by,
         direction: filters?.direction,
         page: filters?.status === "fechado" ? filters.page : undefined,
         per_page: filters?.status === "fechado" ? filters.per_page : undefined,
      },
      signal
   );
   return readApiData<ComissRecordsResponse>(response);
}

export async function getCmtoById(
   comissId: number,
   signal?: AbortSignal
): Promise<ComissWithMiss> {
   const response = await request(
      "GET",
      `${comissRoute}${comissId}`,
      null,
      null,
      signal
   );
   const json = await readApiData<ApiResponse<ComissWithMiss>>(response);
   return json.data as ComissWithMiss;
}

/** `id` e `data_ab` nulos: o aberto é de outra organização. */
export interface ComissAberto {
   id: number | null;
   data_ab: string | null;
}

/** Comissionamento aberto do militar, em qualquer organização; null se livre. */
export async function getComissAberto(
   userId: number,
   signal?: AbortSignal
): Promise<ComissAberto | null> {
   const response = await request(
      "GET",
      `${comissRoute}aberto`,
      null,
      { user_id: userId },
      signal
   );
   const json = await readApiData<ApiResponse<ComissAberto | null>>(response);
   return json.data ?? null;
}

export async function createCmto(comiss: Comiss): Promise<ApiResult<null>> {
   return parseApiResponse<null>(await request("POST", comissRoute, comiss));
}

export async function updateCmto(comiss: Comiss): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request("PUT", `${comissRoute}${comiss.id}`, comiss)
   );
}

export interface DeletePreviewMission {
   id: number;
   tipo_doc: string;
   n_doc: string;
   desc: string;
   afast: string;
   regres: string;
   bloqueada_por: number[];
}

export interface DeletePreview {
   missoes_count: number;
   missoes: DeletePreviewMission[];
}

export async function deleteCmto(
   comissId: number,
   confirm?: boolean,
   preview?: boolean
): Promise<ApiResult<DeletePreview | null>> {
   // `preview` é o modo só-prévia: nunca exclui, sempre devolve `data`.
   const params =
      confirm || preview
         ? {
              ...(confirm && { confirm: "true" }),
              ...(preview && { preview: "true" }),
           }
         : null;
   return parseApiResponse<DeletePreview | null>(
      await request("DELETE", `${comissRoute}${comissId}`, null, params)
   );
}

export interface ComissSummaryStats {
   soma: number;
   orcamento: number;
   previsao?: number;
   soma_abertura?: number;
   soma_fechamento?: number;
}

export interface ComissSummaryResponse {
   orcamento_id: number | null;
   abertura: ComissSummaryStats;
   fechamento: ComissSummaryStats;
   total: ComissSummaryStats;
   comissionamentos: ComissList[];
}

export async function getComissSummary(
   ano: number,
   signal?: AbortSignal
): Promise<ComissSummaryResponse> {
   const response = await request(
      "GET",
      `${comissRoute}summary`,
      null,
      { ano: ano.toString() },
      signal
   );
   const json = await readApiData<ApiResponse<ComissSummaryResponse>>(response);
   return json.data as ComissSummaryResponse;
}
