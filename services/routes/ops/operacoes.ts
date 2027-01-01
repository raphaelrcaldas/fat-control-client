import request, { parseApiResponse, readApiData } from "../../Api";
import type { ApiResponse, ApiResult } from "@/types/api";
import type { UserPublic } from "services/routes/users";

const operacoesRoute = "ops/operacoes/";

export type OperTipo = "operacao" | "manobra" | "exercicio";
export type OperStatus = "planejada" | "andamento" | "encerrada" | "cancelada";

export interface CidadeMini {
   codigo: number;
   nome: string;
   uf: string;
}

export interface OperacaoListItem {
   id: number;
   numero: number;
   nome: string;
   tipo: OperTipo;
   status: OperStatus;
   documento_referencia: string | null;
   cidade: CidadeMini | null;
   data_inicio: string;
   data_fim: string;
   dias: number;
   horas: number; // Σ tvoo em minutos
   etapas: number;
   anv: number;
}

export interface OperacaoTabCounts {
   todas: number;
   andamento: number;
   encerrada: number;
   planejada: number;
   cancelada: number;
}

export interface OperacaoListResponse {
   items: OperacaoListItem[];
   counts: OperacaoTabCounts;
}

export interface OperacaoKpis {
   horas: number;
   etapas: number;
   anv: number;
   pax: number;
   carga: number; // carga transportada, em kg
   comb: number; // combustível consumido, em litros
   lub: number; // lubrificante consumido, em litros (uma casa decimal)
   pqd: number; // paraquedistas lançados
   comb_transf: number; // combustível transferido em REVO, em litros
   heavy_qtd: number; // lançamentos heavy com peso > 0
   cds_qtd: number; // lançamentos CDS com peso > 0
   peso_lancado: number; // peso total lançado, em kg
   missoes: number;
   modelos: number;
}

export interface EsforcoRow {
   esf_aer_id: number;
   descricao: string;
   etapas: number;
   horas: number;
}

export interface EsforcoBloco {
   rows: EsforcoRow[];
   total_etapas: number;
   total_horas: number;
}

interface SeboMilitar {
   trip_id: number;
   p_g: string;
   nome_guerra: string;
   /** Operacionalidade atual do tripulante. */
   oper: string;
   etapas: number;
   horas: number;
}

/** Soma de todas as funções; `func` é a predominante. */
export interface SeboRow extends SeboMilitar {
   func: string;
}

/** O voado numa função. */
export interface SeboFuncaoRow extends SeboMilitar {
   antiguidade: number;
   /** Minutos por posição a bordo; só as posições em que voou. */
   posicoes: Record<string, number>;
}

export interface SeboFuncao {
   func: string;
   militares: SeboFuncaoRow[];
}

export interface OperacaoDetail {
   id: number;
   numero: number;
   nome: string;
   tipo: OperTipo;
   status: OperStatus;
   documento_referencia: string | null;
   cidade: CidadeMini | null;
   data_inicio: string;
   data_fim: string;
   dias: number;
   obs: string | null;
   created_at: string;
   kpis: OperacaoKpis;
   esforco: EsforcoBloco;
   /** Reais; `null` é não informado. */
   valor_diarias: number | null;
   /** Hora Zulu (HH:MM:SS) gravada para o REDOP. */
   redop_referencia: string | null;
   /** `null`: sem permissão de ver o pau de sebo. */
   sebo: SeboRow[] | null;
   /** Quem voou em duas funções aparece nas duas. */
   sebo_funcoes: SeboFuncao[] | null;
}

export interface OperacaoEtapaRow {
   id: number;
   data: string;
   origem: string;
   destino: string;
   anv: string;
   esforco: string | null;
   tvoo: number;
   dep: string;
   arr: string;
   // Opcionais na origem: `null` é "não informado", não zero.
   pax: number | null;
   carga: number | null; // kg
   comb: number | null; // L
   lub: number | null; // L
}

export interface EtapaCandidata {
   id: number;
   data: string;
   origem: string;
   destino: string;
   anv: string;
   missao_id: number;
   tvoo: number;
   dep: string;
   arr: string;
   bloqueada: boolean;
   operacao_atual: number | null;
}

export type FuncPessoal = "Tripulante" | "Apoio" | "Manutenção";
export type SitPessoal = "d" | "g" | "c";

export interface OperacaoPessoalOut {
   id: number;
   user: UserPublic;
   func: FuncPessoal;
   sit: SitPessoal;
   data_ingresso: string;
   data_regresso: string;
   dias: number;
}

export interface OperacaoCreate {
   nome: string;
   tipo: OperTipo;
   cidade_id: number;
   data_inicio: string;
   data_fim: string;
   status: OperStatus;
   documento_referencia: string | null;
   obs: string | null;
   valor_diarias: number | null;
}

export type OperacaoUpdate = Partial<OperacaoCreate> & {
   redop_referencia?: string;
};

export interface OperacaoPessoalIn {
   user_id: number;
   func: FuncPessoal;
   sit: SitPessoal;
   data_ingresso: string;
   data_regresso: string;
}

export interface PessoalFaltante {
   user_id: number;
   p_g: string;
   nome_guerra: string;
   /** Datas Zulu das etapas. */
   primeiro_voo: string;
   ultimo_voo: string;
}

export interface OperacaoPessoalLote extends Omit<
   OperacaoPessoalIn,
   "user_id"
> {
   user_ids: number[];
}

export interface PessoalLoteResult {
   adicionados: number;
}

export interface AssociarResult {
   associadas: number;
   bloqueadas: number[];
}

export interface GetOperacoesParams {
   status?: OperStatus;
   tipo?: OperTipo;
   date_start?: string;
   date_end?: string;
   q?: string;
}

// --------------------------------------------------------------------------- //
// Leitura
// --------------------------------------------------------------------------- //
export async function getOperacoes(
   params?: GetOperacoesParams,
   signal?: AbortSignal
): Promise<OperacaoListResponse> {
   const queryParams: Record<string, string> = {};
   if (params?.status) queryParams.status = params.status;
   if (params?.tipo) queryParams.tipo = params.tipo;
   if (params?.date_start) queryParams.date_start = params.date_start;
   if (params?.date_end) queryParams.date_end = params.date_end;
   if (params?.q) queryParams.q = params.q;

   const response = await request(
      "GET",
      operacoesRoute,
      null,
      queryParams,
      signal
   );
   const json = await readApiData<ApiResponse<OperacaoListResponse>>(response);
   return json.data ?? { items: [], counts: emptyCounts() };
}

export class OperacaoFetchError extends Error {
   status: number;

   constructor(status: number) {
      super(`Erro ao buscar operação: ${status}`);
      this.status = status;
   }
}

export async function getOperacao(
   id: number,
   signal?: AbortSignal
): Promise<OperacaoDetail> {
   const response = await request(
      "GET",
      `${operacoesRoute}${id}`,
      null,
      null,
      signal
   );
   if (!response.ok) {
      throw new OperacaoFetchError(response.status);
   }
   const json = await readApiData<ApiResponse<OperacaoDetail>>(response);
   return json.data as OperacaoDetail;
}

export async function getOperacaoEtapas(
   id: number,
   signal?: AbortSignal
): Promise<OperacaoEtapaRow[]> {
   const response = await request(
      "GET",
      `${operacoesRoute}${id}/etapas`,
      null,
      null,
      signal
   );
   const json = await readApiData<ApiResponse<OperacaoEtapaRow[]>>(response);
   return json.data ?? [];
}

export async function getCandidatas(
   id: number,
   signal?: AbortSignal
): Promise<EtapaCandidata[]> {
   const response = await request(
      "GET",
      `${operacoesRoute}${id}/candidatas`,
      null,
      null,
      signal
   );
   const json = await readApiData<ApiResponse<EtapaCandidata[]>>(response);
   return json.data ?? [];
}

export async function getPessoal(
   id: number,
   signal?: AbortSignal
): Promise<OperacaoPessoalOut[]> {
   const response = await request(
      "GET",
      `${operacoesRoute}${id}/pessoal`,
      null,
      null,
      signal
   );
   const json = await readApiData<ApiResponse<OperacaoPessoalOut[]>>(response);
   return json.data ?? [];
}

export async function getPessoalFaltantes(
   id: number,
   signal?: AbortSignal
): Promise<PessoalFaltante[]> {
   const response = await request(
      "GET",
      `${operacoesRoute}${id}/pessoal/faltantes`,
      null,
      null,
      signal
   );
   const json = await readApiData<ApiResponse<PessoalFaltante[]>>(response);
   return json.data ?? [];
}

// --------------------------------------------------------------------------- //
// Escrita
// --------------------------------------------------------------------------- //
export async function createOperacao(
   data: OperacaoCreate
): Promise<ApiResult<OperacaoListItem>> {
   return parseApiResponse<OperacaoListItem>(
      await request("POST", operacoesRoute, data)
   );
}

export async function updateOperacao(
   id: number,
   data: OperacaoUpdate
): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request("PUT", `${operacoesRoute}${id}`, data)
   );
}

export async function deleteOperacao(id: number): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request("DELETE", `${operacoesRoute}${id}`)
   );
}

export async function associarEtapas(
   id: number,
   etapa_ids: number[]
): Promise<ApiResult<AssociarResult>> {
   return parseApiResponse<AssociarResult>(
      await request("POST", `${operacoesRoute}${id}/etapas`, { etapa_ids })
   );
}

export async function desassociarEtapa(
   id: number,
   etapaId: number
): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request("DELETE", `${operacoesRoute}${id}/etapas/${etapaId}`)
   );
}

export async function addPessoalLote(
   id: number,
   data: OperacaoPessoalLote
): Promise<ApiResult<PessoalLoteResult>> {
   return parseApiResponse<PessoalLoteResult>(
      await request("POST", `${operacoesRoute}${id}/pessoal/lote`, data)
   );
}

export async function updatePessoal(
   id: number,
   pessoalId: number,
   data: OperacaoPessoalIn
): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request("PUT", `${operacoesRoute}${id}/pessoal/${pessoalId}`, data)
   );
}

export async function removePessoal(
   id: number,
   pessoalId: number
): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request("DELETE", `${operacoesRoute}${id}/pessoal/${pessoalId}`)
   );
}

function emptyCounts(): OperacaoTabCounts {
   return {
      todas: 0,
      andamento: 0,
      encerrada: 0,
      planejada: 0,
      cancelada: 0,
   };
}
