import request, { parseApiResponse, readApiData } from "../Api";
import type { ApiResponse, ApiResult } from "@/types/api";
import { CrewMember } from "./trips";
import { UserPublic } from "./users";

const quadsRoute = "ops/quads/";

export interface QuadParams {
   funcao: string;
   tipo_quad: number;
   proj?: string;
   [key: string]: string | number | undefined;
}

export interface QuadTypeGroup {
   id: number;
   short: string;
   long: string;
   types: QuadType[];
}

export interface QuadType {
   id: number;
   short: string;
   long: string;
   funcs_list: string[];
}

export interface Quad {
   id?: number;
   value: string | null;
   type_id: number;
   trip_id: number;
   description: string | null;
}

export interface CrewQuadRes {
   trip: CrewMember;
   quads: Quad[];
   quads_len: number;
}

export async function addQuad(quads: Quad[]): Promise<ApiResult<null>> {
   return parseApiResponse<null>(await request("POST", quadsRoute, quads));
}

export async function getQuads(params: QuadParams): Promise<CrewQuadRes[]> {
   const res = await request("GET", quadsRoute, null, params);
   const json = await readApiData<ApiResponse<CrewQuadRes[]>>(res);
   return json.data || [];
}

export async function getQuadById(
   tripId: number,
   quadId: number
): Promise<Quad[]> {
   const res = await request("GET", `${quadsRoute}trip/${tripId}`, null, {
      type_id: quadId,
   });
   const json = await readApiData<ApiResponse<Quad[]>>(res);
   return json.data || [];
}

export async function updateQuad(quad: Quad): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request("PUT", `${quadsRoute}${quad.id}`, quad)
   );
}

export async function deleteQuad(ids: number[]): Promise<ApiResult<null>> {
   return parseApiResponse<null>(await request("DELETE", quadsRoute, { ids }));
}

// ===========================================================================
// Quadrinhos órfãos (de tripulantes desativados da org ativa)
// ===========================================================================

// Espelha QuadOrfaoTripInfo do backend: id é sempre presente na resposta
// de órfãos (diferente de CrewMember.id, que é opcional) e não há campos
// de função.
export interface QuadOrfaoTrip {
   id: number;
   trig: string;
   user: UserPublic;
}

export interface QuadsOrfaoEntry {
   trip: QuadOrfaoTrip;
   quads_count: number;
}

export interface QuadsOrfaosDeleteResponse {
   deleted: number;
   trips: number;
}

export async function getQuadsOrfaos(
   params: QuadParams,
   signal?: AbortSignal
): Promise<QuadsOrfaoEntry[]> {
   const res = await request(
      "GET",
      `${quadsRoute}orfaos`,
      null,
      params,
      signal
   );
   const json = await readApiData<ApiResponse<QuadsOrfaoEntry[]>>(res);
   return json.data || [];
}

/** Só os quadrinhos daquele tipo. */
export async function deleteQuadsOrfaos(
   tipo_quad: number,
   trip_ids: number[]
): Promise<ApiResult<QuadsOrfaosDeleteResponse>> {
   return parseApiResponse<QuadsOrfaosDeleteResponse>(
      await request("DELETE", `${quadsRoute}orfaos`, { tipo_quad, trip_ids })
   );
}

// ===========================================================================
// Equalização: a sobra em comum, a mesma quantidade de cada tripulante
// ===========================================================================

export interface QuadsEqualizacao {
   /** 0: nada a sugerir. */
   por_tripulante: number;
   ids: number[];
   itens: {
      trip: CrewMember;
      total: number;
      lastros: number;
      datas: number;
      /** Última data que sai. */
      ate: string | null;
   }[];
}

export async function getEqualizacao(
   params: QuadParams,
   signal?: AbortSignal
): Promise<QuadsEqualizacao> {
   const res = await request(
      "GET",
      `${quadsRoute}equalizacao`,
      null,
      params,
      signal
   );
   const json = await readApiData<ApiResponse<QuadsEqualizacao>>(res);
   return json.data!;
}

/** `ids` é o que a pessoa conferiu: se já não for o que sairia, a API recusa. */
export async function equalizarQuads(
   params: QuadParams,
   ids: number[]
): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request("DELETE", `${quadsRoute}equalizacao`, { ...params, ids })
   );
}

export async function getQuadsType(): Promise<QuadTypeGroup[]> {
   // Erro precisa lançar: devolvido como `[]`, um 403/500 virava o estado
   // vazio ("Nenhum grupo cadastrado") em vez do bloco de erro.
   const response = await request("GET", quadsRoute + "types");
   const result = await readApiData<ApiResponse<QuadTypeGroup[]>>(
      response,
      (message) => message || "Erro ao carregar quadrinhos"
   );

   return result.data ?? [];
}

// ===========================================================================
// Gerenciamento da estrutura de quadrinhos (Grupo -> Tipo -> Função)
// ===========================================================================

export interface QuadGroupPayload {
   short: string;
   long: string;
}

export interface QuadTypePayload {
   short: string;
   long: string;
   /** Funções que concorrem; substitui o conjunto inteiro. */
   funcs: string[];
}

export interface QuadGroupOut {
   id: number;
   short: string;
   long: string;
}

export interface QuadTypeOut {
   id: number;
   group_id: number;
   short: string;
   long: string;
   funcs_list: string[];
}

export async function createQuadsGroup(
   data: QuadGroupPayload
): Promise<ApiResult<QuadGroupOut>> {
   return parseApiResponse<QuadGroupOut>(
      await request("POST", `${quadsRoute}groups`, data)
   );
}

export async function updateQuadsGroup(
   groupId: number,
   data: Partial<QuadGroupPayload>
): Promise<ApiResult<QuadGroupOut>> {
   return parseApiResponse<QuadGroupOut>(
      await request("PUT", `${quadsRoute}groups/${groupId}`, data)
   );
}

export async function deleteQuadsGroup(
   groupId: number
): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request("DELETE", `${quadsRoute}groups/${groupId}`)
   );
}

export async function createQuadsType(
   groupId: number,
   data: QuadTypePayload
): Promise<ApiResult<QuadTypeOut>> {
   return parseApiResponse<QuadTypeOut>(
      await request("POST", `${quadsRoute}groups/${groupId}/types`, data)
   );
}

export async function updateQuadsType(
   typeId: number,
   data: Partial<QuadTypePayload>
): Promise<ApiResult<QuadTypeOut>> {
   return parseApiResponse<QuadTypeOut>(
      await request("PUT", `${quadsRoute}types/${typeId}`, data)
   );
}

export async function deleteQuadsType(
   typeId: number
): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request("DELETE", `${quadsRoute}types/${typeId}`)
   );
}
