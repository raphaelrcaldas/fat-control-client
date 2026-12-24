import request, { parseApiResponse, readApiData } from "../../Api";
import type { ApiResponse, ApiResult } from "@/types/api";

const etapasRoute = "estatistica/etapas/";

export interface EtapaItem {
   id: number;
   data: string;
   origem: string;
   destino: string;
   dep: string;
   arr: string;
   tvoo: number;
   anv: string;
   pousos: number;
   sagem: boolean;
   parte1: boolean;
   obs: string | null;
   tow: number | null;
   pax: number | null;
   carga: number | null;
   comb: number | null;
   lub: number | null;
   nivel: string | null;
   oi_etapas: OIEtapaItem[];
   tripulantes: TripEtapaItem[];
   pqd: PqdEtapaItem[];
   revo: RevoEtapaItem[];
   heavy_cds: HeavyCdsEtapaItem[];
}

export interface MissaoComEtapas {
   id: number;
   titulo: string | null;
   obs: string | null;
   is_simulador: boolean;
   etapas: EtapaItem[];
}

export interface MissaoPublic {
   id: number;
   titulo: string | null;
   obs: string | null;
   is_simulador: boolean;
}

export interface MissaoCreate {
   titulo?: string | null;
   obs?: string | null;
   is_simulador?: boolean;
}

export interface MissaoUpdate {
   titulo?: string | null;
   obs?: string | null;
}

export interface GetEtapasParams {
   data_ini?: string;
   data_fim?: string;
   origem?: string;
   destino?: string;
   anv?: string[];
   esf_aer_id?: number;
   tipo_missao_cod?: string[];
   trip_search?: string;
   funcao?: string;
   is_simulador?: boolean;
}

/** Etapa com a missão achatada — formato que a planilha de etapas exporta. */
export interface EtapaExportItem extends EtapaItem {
   missao_id: number;
   missao_titulo: string | null;
}

export interface TripEtapaItem {
   trip_id: number;
   trig: string;
   nome_guerra: string;
   p_g: string;
   func: string;
   func_bordo: string;
   ant: number;
   ult_promo: string | null;
   ant_rel: number | null;
}

export interface OIEtapaItem {
   esf_aer_id: number;
   tipo_missao_id: number;
   esf_aer: string;
   tipo_missao_cod: string;
   reg: "d" | "n" | "v";
   tvoo: number;
}

export type PqdTipo = "VTC" | "LV" | "PREC" | "LIVRE";
export type HeavyCdsTipo = "heavy" | "cds";

export interface PqdEtapaItem {
   tipo: PqdTipo;
   qtd: number;
}

export interface RevoEtapaItem {
   comb_transf: number;
}

export interface HeavyCdsEtapaItem {
   tipo: HeavyCdsTipo;
   peso: number;
   dist: number;
   radial: number;
}

// Carga/combustível/nível passaram a vir já em EtapaItem (a listagem os
// expõe para consumidores externos). Mantido como o contrato do detalhe.
export type EtapaDetail = EtapaItem;

export interface MissaoComEtapasDetail extends Omit<MissaoComEtapas, "etapas"> {
   etapas: EtapaDetail[];
}

export async function getEtapas(
   params?: GetEtapasParams,
   signal?: AbortSignal
): Promise<MissaoComEtapas[]> {
   const queryParams = params
      ? {
           ...(params.data_ini && { data_ini: params.data_ini }),
           ...(params.data_fim && { data_fim: params.data_fim }),
           ...(params.origem && { origem: params.origem }),
           ...(params.destino && { destino: params.destino }),
           ...(params.anv && params.anv.length > 0 && { anv: params.anv }),
           ...(params.esf_aer_id != null && {
              esf_aer_id: String(params.esf_aer_id),
           }),
           ...(params.tipo_missao_cod &&
              params.tipo_missao_cod.length > 0 && {
                 tipo_missao_cod: params.tipo_missao_cod,
              }),
           ...(params.trip_search && { trip_search: params.trip_search }),
           ...(params.funcao && { funcao: params.funcao }),
           ...(params.is_simulador != null && {
              is_simulador: params.is_simulador ? "true" : "false",
           }),
        }
      : undefined;
   const response = await request(
      "GET",
      etapasRoute,
      null,
      queryParams,
      signal
   );
   // `readApiData` só aplica este `fallbackMessage` quando o erro traz corpo
   // JSON (sem `message`: "Erro ao buscar etapas"). Erro com corpo não JSON,
   // como um 502 em HTML do proxy, mostra "Erro 502 no servidor". E um 200
   // com corpo inválido agora lança em vez de devolver `[]` em silêncio —
   // mudança aceita em relação ao comportamento anterior.
   const json = await readApiData<ApiResponse<MissaoComEtapas[]>>(
      response,
      (message) => message || "Erro ao buscar etapas"
   );
   return json?.data ?? [];
}

// ─── Pendentes de verificação ──────────────────────────────────────────────

export interface MissaoPendente {
   missao_id: number;
   titulo: string | null;
   /** Etapa pendente mais antiga da missão — ancora o link do alerta. */
   etapa_id: number;
   /** Intervalo das etapas PENDENTES (não de todas as da missão). */
   primeira_data: string;
   ultima_data: string;
   total: number;
   /**
    * Trigramas da dupla, por antiguidade (pode passar de 2 se houve
    * substituição). Só o simulador preenche; vazio nas demais missões.
    */
   trigramas: string[];
}

export interface EtapasPendentes {
   total: number;
   total_missoes: number;
   /** Truncada em `limit`; `total_missoes` diz quantas existem ao todo. */
   missoes: MissaoPendente[];
}

/**
 * Pendências de SAGEM/Parte 1 da org ativa — a varredura é sem filtro de
 * data, de propósito: serve para pescar a missão antiga que ficou fora da
 * janela da tela.
 */
export async function getEtapasPendentes(
   limit?: number,
   signal?: AbortSignal,
   isSimulador = false
): Promise<EtapasPendentes> {
   const response = await request(
      "GET",
      `${etapasRoute}pendentes`,
      null,
      {
         ...(limit != null ? { limit: String(limit) } : {}),
         is_simulador: String(isSimulador),
      },
      signal
   );
   const json = await readApiData<ApiResponse<EtapasPendentes>>(
      response,
      (message) => message || "Erro ao buscar etapas pendentes"
   );
   const data = json.data!;
   return {
      ...data,
      // `?? []` tolera API antiga que ainda não devolve `trigramas`.
      missoes: data.missoes.map((missao) => ({
         ...missao,
         trigramas: missao.trigramas ?? [],
      })),
   };
}

// ─── Etapa CRUD ────────────────────────────────────────────────────────────

export interface TripEtapaIn {
   trip_id: number;
   func: string;
   func_bordo: string;
}

export interface OIEtapaIn {
   esf_aer_id: number;
   tipo_missao_id: number;
   reg: "d" | "n" | "v";
   tvoo: number;
}

export interface PqdEtapaIn {
   tipo: PqdTipo;
   qtd: number;
}

export interface RevoEtapaIn {
   comb_transf: number;
}

export interface HeavyCdsEtapaIn {
   tipo: HeavyCdsTipo;
   peso: number;
   dist: number;
   radial: number;
}

export interface EtapaCreatePayload {
   missao_id: number;
   data: string;
   origem: string;
   destino: string;
   dep: string;
   arr: string;
   tvoo: number;
   anv: string;
   pousos: number;
   tow?: number | null;
   pax?: number | null;
   carga?: number | null;
   comb?: number | null;
   lub?: number | null;
   nivel?: string | null;
   sagem: boolean;
   parte1: boolean;
   obs?: string | null;
   tripulantes: TripEtapaIn[];
   oi_etapas: OIEtapaIn[];
}

export interface EtapaUpdatePayload extends Partial<
   Omit<EtapaCreatePayload, "missao_id">
> {
   tripulantes?: TripEtapaIn[];
   oi_etapas?: OIEtapaIn[];
}

export interface EtapaPublic {
   id: number;
}

export async function createEtapa(
   data: EtapaCreatePayload
): Promise<ApiResult<EtapaPublic>> {
   return parseApiResponse<EtapaPublic>(
      await request("POST", etapasRoute, data)
   );
}

export async function updateEtapa(
   id: number,
   data: EtapaUpdatePayload
): Promise<ApiResult<EtapaPublic>> {
   return parseApiResponse<EtapaPublic>(
      await request("PUT", `${etapasRoute}${id}`, data)
   );
}

/**
 * `notFound` distingue 404 de outras falhas: a etapa já havia sido excluída
 * por outra pessoa, e quem mantém rascunho local precisa tratá-la como removida
 * (o `ApiResult` não carrega o status HTTP).
 *
 * `data.missao_removida` (só no sucesso) diz se era a última etapa e a API
 * removeu a missão junto — quem decide o cache e a navegação lê isto, não a
 * contagem local de etapas, que pode estar defasada.
 */
export async function deleteEtapa(
   id: number
): Promise<ApiResult<{ missao_removida: boolean }> & { notFound: boolean }> {
   const response = await request("DELETE", `${etapasRoute}${id}`);
   return {
      ...(await parseApiResponse<{ missao_removida: boolean }>(response)),
      notFound: response.status === 404,
   };
}

// ─── Bulk Update ──────────────────────────────────────────────────────────

export interface BulkUpdatePayload {
   ids: number[];
   data: Pick<EtapaUpdatePayload, "sagem" | "parte1">;
}

export async function bulkUpdateEtapas(
   payload: BulkUpdatePayload
): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request("PATCH", `${etapasRoute}bulk`, payload)
   );
}

// ─── Missão CRUD ───────────────────────────────────────────────────────────

const missaoRoute = "estatistica/missao/";

export async function getMissao(
   id: number,
   signal?: AbortSignal
): Promise<MissaoComEtapasDetail> {
   const response = await request(
      "GET",
      `${missaoRoute}${id}`,
      null,
      undefined,
      signal
   );
   const json = await readApiData<ApiResponse<MissaoComEtapasDetail>>(
      response,
      (message) => message || "Erro ao buscar a missão"
   );
   return json.data!;
}

export async function createMissao(
   data: MissaoCreate
): Promise<ApiResult<MissaoPublic>> {
   return parseApiResponse<MissaoPublic>(
      await request("POST", missaoRoute, data)
   );
}

export async function updateMissao(
   id: number,
   data: MissaoUpdate
): Promise<ApiResult<MissaoPublic>> {
   return parseApiResponse<MissaoPublic>(
      await request("PUT", `${missaoRoute}${id}`, data)
   );
}

export async function deleteMissao(id: number): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request("DELETE", `${missaoRoute}${id}`)
   );
}

export async function deleteMissaoComEtapas(
   id: number
): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request("DELETE", `${missaoRoute}${id}/com-etapas`)
   );
}

// ─── Missão + Etapas atomico ──────────────────────────────────────────────

export interface EtapaCreateNestedPayload {
   data: string;
   origem: string;
   destino: string;
   dep: string; // HH:mm:ss
   arr: string; // HH:mm:ss
   tvoo: number;
   anv: string;
   pousos: number;
   tow: number | null;
   pax: number | null;
   carga: number | null;
   comb: number | null;
   lub: number | null;
   nivel: string | null;
   sagem: boolean;
   parte1: boolean;
   obs: string | null;
   tripulantes: TripEtapaIn[];
   oi_etapas: OIEtapaIn[];
   pqd: PqdEtapaIn[];
   revo: RevoEtapaIn[];
   heavy_cds: HeavyCdsEtapaIn[];
}

export interface MissaoComEtapasCreatePayload {
   titulo: string | null;
   obs: string | null;
   is_simulador: boolean;
   etapas: EtapaCreateNestedPayload[];
}

export async function createMissaoWithEtapas(
   data: MissaoComEtapasCreatePayload
): Promise<ApiResult<MissaoPublic>> {
   return parseApiResponse<MissaoPublic>(
      await request("POST", `${missaoRoute}with-etapas`, data)
   );
}

export interface EtapaUpdateNestedPayload extends EtapaCreateNestedPayload {
   id: number;
}

export interface MissaoComEtapasUpdatePayload {
   titulo: string | null;
   obs: string | null;
   delete_ids: number[];
   update: EtapaUpdateNestedPayload[];
   create: EtapaCreateNestedPayload[];
}

export async function updateMissaoWithEtapas(
   id: number,
   data: MissaoComEtapasUpdatePayload
): Promise<ApiResult<MissaoComEtapasDetail>> {
   return parseApiResponse<MissaoComEtapasDetail>(
      await request("PUT", `${missaoRoute}${id}/with-etapas`, data)
   );
}
