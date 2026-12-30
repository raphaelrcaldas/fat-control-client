import request, { readApiData } from "../../Api";
import type { ApiPaginatedResponse, ApiResponse } from "@/types/api";
import { Missao, UserMission } from "./missoes";
import { cegepRoute } from ".";

const financeiroRoute = cegepRoute + "financeiro/pgts";

export interface PaginatedResponse<T> {
   items: T[];
   total: number;
   page: number;
   limit: number;
   total_pages: number;
}

export interface PagamentoRecord {
   user_mis: UserMission;
   missao: Missao;
}

export interface PagamentosFilters {
   [key: string]: string | number | string[] | undefined;
   page?: number;
   limit?: number;
   tipo_doc?: string[];
   n_doc?: string;
   tipo?: string[];
   sit?: string[];
   user?: string;
   ini?: string;
   fim?: string;
}

/** Valores de todas as linhas do filtro, sem paginação. */
export interface PagamentosTotais {
   diarias: { quantidade: number; valor: number; diarias: number };
   representacao: { quantidade: number; valor: number };
   /** Não entram em nenhum dos dois valores. */
   comissionados: { quantidade: number };
   /** Só das linhas de diária e de representação. */
   custo: { invalidos: number; desatualizados: number };
}

export async function getPgtsTotais(
   filtros?: PagamentosFilters,
   signal?: AbortSignal
): Promise<PagamentosTotais> {
   const response = await request(
      "GET",
      financeiroRoute + "/totais",
      null,
      filtros,
      signal
   );
   const json = await readApiData<ApiResponse<PagamentosTotais>>(response);
   return json.data!;
}

export async function getPgts(
   search?: PagamentosFilters,
   signal?: AbortSignal
): Promise<PaginatedResponse<PagamentoRecord>> {
   const response = await request("GET", financeiroRoute, null, search, signal);
   const json =
      await readApiData<ApiPaginatedResponse<PagamentoRecord>>(response);
   return {
      items: json.data || [],
      total: json.total,
      page: json.page,
      limit: json.per_page,
      total_pages: json.pages,
   };
}
