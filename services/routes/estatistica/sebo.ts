import request, { readApiData } from "../../Api";
import type { ApiResponse } from "@/types/api";

const seboRoute = "estatistica/sebo/";

export interface SeboVoo {
   h_ano: number;
   dsv: number | null;
   data_ult_voo: string | null; // "YYYY-MM-DD"
}

export interface SeboCartoes {
   cemal: string | null;
   tovn: string | null;
   imae: string | null;
   crm: string | null;
   val_pass: string | null;
   val_visa: string | null;
   cvi: string | null;
   ptai: string | null;
}

export interface SeboTripItem {
   trip_id: number;
   p_g: string;
   nome_guerra: string;
   trig: string;
   func: string;
   oper: string;
   /** Inativo só vem quando voou no ano filtrado. */
   active: boolean;
   /**
    * Regra de recência da API: OE-3, Obs SAR, aluno e o recorte só de O3 não
    * desadaptam. Falso = DSV sem cor de alerta.
    */
   elegivel_desadaptacao: boolean;
   voo: SeboVoo;
   cartoes: SeboCartoes;
}

export interface GetSeboParams {
   func: string;
   oper?: string[];
   /** Recorte das posições a bordo da função; sem ele, a API usa o catálogo. */
   pos?: string[];
   ano?: number;
}

export async function getSebo(
   params: GetSeboParams,
   signal?: AbortSignal
): Promise<SeboTripItem[]> {
   // Listas vão como parâmetro repetido (`oper=in&oper=op`), o formato que
   // a API lê.
   const queryParams: Record<string, string | string[]> = {
      func: params.func,
   };
   if (params.oper && params.oper.length > 0) queryParams.oper = params.oper;
   if (params.pos && params.pos.length > 0) {
      queryParams.pos = params.pos;
   }
   if (params.ano) queryParams.ano = String(params.ano);
   const response = await request("GET", seboRoute, null, queryParams, signal);
   const json = await readApiData<ApiResponse<SeboTripItem[]>>(response);
   return json.data ?? [];
}
