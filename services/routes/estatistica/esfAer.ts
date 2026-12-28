import request, { ApiError, parseApiResponse, readApiData } from "../../Api";
import type { ApiResponse } from "@/types/api";

const esfAerRoute = "estatistica/esfaer/";

export interface EsfAerItem {
   id: number;
   descricao: string;
}

export async function getEsfAerList(
   signal?: AbortSignal
): Promise<EsfAerItem[]> {
   const response = await request(
      "GET",
      `${esfAerRoute}list`,
      null,
      null,
      signal
   );
   const json = await readApiData<ApiResponse<EsfAerItem[]>>(response);
   if (!json?.data) {
      throw new Error(
         json?.message ??
            `Falha ao carregar os esforços aéreos (HTTP ${response.status})`
      );
   }
   return json.data;
}

export interface EsfAerResumoItem {
   id: number;
   descricao: string;
   /** Nome curto: aplicação, subprograma ou programa. */
   nome: string;
   grupo: string;
   alocado: number;
   voado: number;
   saldo: number;
   meses_sagem: number[];
   meses_voados: number[];
}

export interface EsfAerResumoResponse {
   items: EsfAerResumoItem[];
   total_alocado: number;
   total_voado: number;
   total_saldo: number;
   total_meses_sagem: number[];
   total_meses_voados: number[];
}

export interface EsfAerUpdateItem {
   tipo: string;
   modelo: string;
   grupo: string;
   programa: string;
   subprograma: string;
   aplicacao: string;
   horas_alocadas: number;
   meses_sagem: number[];
}

export interface EsfAerUpdateRequest {
   ano_ref: number;
   items: EsfAerUpdateItem[];
}

export interface EsfAerDiffRow {
   descricao: string;
   antes: number | null;
   depois: number | null;
}

export interface EsfAerImportResponse {
   ano_ref: number;
   rows: EsfAerDiffRow[];
   total_antes: number;
   total_depois: number;
}

export async function updateEsfAer(
   data: EsfAerUpdateRequest
): Promise<EsfAerImportResponse> {
   const response = await request("PUT", esfAerRoute, data);
   const {
      ok,
      data: result,
      message,
      errors,
   } = await parseApiResponse<EsfAerImportResponse>(response);
   if (!ok || result === null) {
      throw new ApiError(
         message ?? `Erro ${response.status} ao importar`,
         errors,
         response.status
      );
   }
   return result;
}

/**
 * Tipos do endpoint `GET estatistica/esfaer/historico?ano_ref=`.
 * Unidade de tempo SEMPRE em minutos (formatar com `minutesToTime`).
 *
 * `grupo` é string livre (coluna real do backend) — a lista de grupos é
 * DERIVADA dos dados (ver `deriveGrupos` em `historico/utils.ts`) e grupos
 * desconhecidos recebem cor/paleta de fallback (`historico/constants.ts`).
 */

export interface HistPoint {
   /** Data ISO da mudança, "YYYY-MM-DD". */
   data: string;
   /** Esforço alocado vigente a partir desta data, em MINUTOS. */
   alocado: number;
   /** Variação em relação ao ponto anterior, em MINUTOS (criação = alocado). */
   delta: number;
}

export interface HistPrograma {
   esfaer_id: number;
   /** Descrição completa do programa (ex.: "COMAE PEO SPMAS FAB-TAL"). */
   descricao: string;
   /**
    * Nome curto de exibição (ex.: "FAB-TAL", "SAR-OPS"). O endpoint real deve
    * fornecê-lo (ou derivá-lo no backend); não é confiável derivar da
    * `descricao` na UI. Use sempre `nome` para rótulos de série/lista/legenda.
    */
   nome: string;
   /** Grupo do programa (string livre vinda do backend, ex.: "COMAE"). */
   grupo: string;
   /** Último alocado vigente da timeline, em MINUTOS. */
   atual: number;
   timeline: HistPoint[];
}

export interface EsfAerHistorico {
   ano_ref: number;
   programas: HistPrograma[];
   total: {
      /** Soma dos `atual` de todos os programas, em MINUTOS. */
      atual: number;
      /** Timeline carry-forward do total (união das datas de mudança). */
      timeline: HistPoint[];
   };
}

/**
 * Busca o histórico de esforço aéreo de um ano de referência.
 *
 * Falha de carga vira ERRO, nunca histórico vazio — mesmo padrão de
 * `getIndicadores`. `request()` não lança em 4xx/5xx (devolve a `Response`
 * crua) e o envelope de erro do backend não traz `data`: com um
 * `json.data ?? fallback` a query RESOLVE com sucesso, `isError` fica `false`
 * e a tela anuncia "nenhum histórico" sobre dados que nunca foram lidos.
 */
export async function getEsfAerHistorico(
   anoRef: number,
   signal?: AbortSignal
): Promise<EsfAerHistorico> {
   const response = await request(
      "GET",
      `${esfAerRoute}historico`,
      null,
      { ano_ref: anoRef },
      signal
   );

   const json = await readApiData<ApiResponse<EsfAerHistorico>>(response);

   if (!json?.data) {
      throw new Error(
         json?.message ??
            `Falha ao carregar o histórico (HTTP ${response.status})`
      );
   }

   return json.data;
}

export async function getEsfAerResumo(
   anoRef: number,
   simulador: boolean,
   signal?: AbortSignal
): Promise<EsfAerResumoResponse> {
   const response = await request(
      "GET",
      esfAerRoute,
      null,
      {
         ano_ref: anoRef,
         simulador: simulador ? "true" : "false",
      },
      signal
   );
   const json = await readApiData<ApiResponse<EsfAerResumoResponse>>(response);
   if (!json?.data) {
      throw new Error(
         json?.message ?? `Falha ao carregar o resumo (HTTP ${response.status})`
      );
   }
   return json.data;
}
