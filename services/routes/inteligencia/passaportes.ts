import request, { ApiError, parseApiResponse, readApiData } from "../../Api";
import type { ApiResponse, ApiResult } from "@/types/api";
import { inteligenciaRoute } from ".";

const passaportesRoute = inteligenciaRoute + "passaportes/";

/**
 * Situação do passaporte físico (espelha StatusPassaporteEnum no backend):
 * arquivado na seção e pronto para uso, em poder do militar na rotina, fora
 * com o militar a serviço, ou fora para renovação/expedição.
 */
export type StatusPassaporte =
   "disponivel" | "militar" | "missao" | "renovacao";

export interface PassaportePublic {
   id: number;
   user_id: number;
   passaporte: string | null;
   data_expedicao_passaporte: string | null;
   validade_passaporte: string | null;
   visa: string | null;
   data_expedicao_visa: string | null;
   validade_visa: string | null;
   /** Coluna NOT NULL no backend — sempre vem preenchida. */
   status_passaporte: StatusPassaporte;
   passaporte_url: string | null;
   visa_url: string | null;
}

export interface TripPassaporteOut {
   trip_id: number;
   user_id: number;
   p_g: string;
   /** Antiguidade do posto (menor = mais antigo). */
   posto_ant: number;
   ult_promo: string | null;
   ant_rel: number | null;
   /** Posição por antiguidade, calculada pela API. Só para ordenar. */
   antiguidade: number;
   quadro: string | null;
   esp: string | null;
   nome_guerra: string;
   nome_completo: string | null;
   nasc: string | null;
   saram: string | null;
   telefone: string | null;
   passaporte: PassaportePublic | null;
}

export interface PassaporteUpsert {
   passaporte?: string | null;
   data_expedicao_passaporte?: string | null;
   validade_passaporte?: string | null;
   visa?: string | null;
   data_expedicao_visa?: string | null;
   validade_visa?: string | null;
   status_passaporte?: StatusPassaporte;
}

export interface GetPassaportesParams {
   p_g?: string;
   funcao?: string;
}

export async function getPassaportes(
   params?: GetPassaportesParams,
   signal?: AbortSignal
): Promise<TripPassaporteOut[]> {
   const queryParams: Record<string, string> = {};
   if (params?.p_g) queryParams.p_g = params.p_g;
   if (params?.funcao) queryParams.funcao = params.funcao;

   const response = await request(
      "GET",
      passaportesRoute,
      null,
      Object.keys(queryParams).length > 0 ? queryParams : null,
      signal
   );
   const json = await readApiData<ApiResponse<TripPassaporteOut[]>>(response);
   return json.data ?? [];
}

export async function upsertPassaporte(
   trip_id: number,
   data: PassaporteUpsert
): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request("PUT", `${passaportesRoute}${trip_id}`, data)
   );
}

export async function deletePassaporte(
   trip_id: number
): Promise<ApiResult<null>> {
   return parseApiResponse<null>(
      await request("DELETE", `${passaportesRoute}${trip_id}`)
   );
}

export async function uploadPassaporteImagem(
   trip_id: number,
   tipo: "passaporte" | "visa",
   file: File
): Promise<PassaportePublic> {
   const formData = new FormData();
   formData.append("file", file);

   const response = await request(
      "POST",
      `${passaportesRoute}${trip_id}/imagem/${tipo}`,
      formData
   );
   const json = await readApiData<ApiResponse<PassaportePublic>>(
      response,
      (m) => m || "Erro ao enviar imagem"
   );
   if (!json.data) throw new Error("Resposta inválida do servidor");
   return json.data;
}

export interface PassaporteOrfao {
   user_id: number;
   p_g: string;
   nome_guerra: string;
   nome_completo: string | null;
   tem_passaporte: boolean;
   tem_visa: boolean;
}

export interface PassaportesOrfaosResumo {
   total_registros: number;
   total_imagens: number;
   itens: PassaporteOrfao[];
}

export interface PassaportesOrfaosDeleteResponse {
   registros: number;
   imagens: number;
}

export async function getPassaportesOrfaos(
   signal?: AbortSignal
): Promise<PassaportesOrfaosResumo> {
   const response = await request(
      "GET",
      `${passaportesRoute}orfaos`,
      null,
      null,
      signal
   );
   const json =
      await readApiData<ApiResponse<PassaportesOrfaosResumo>>(response);
   if (!json.data) throw new Error("Resposta inválida do servidor");
   return json.data;
}

export async function deletePassaportesOrfaos(
   user_ids: number[]
): Promise<PassaportesOrfaosDeleteResponse> {
   const result = await parseApiResponse<PassaportesOrfaosDeleteResponse>(
      await request("DELETE", `${passaportesRoute}orfaos`, { user_ids })
   );
   if (!result.ok || !result.data) {
      throw new ApiError(
         result.message || "Erro ao limpar passaportes órfãos",
         result.errors
      );
   }
   return result.data;
}

export async function deletePassaporteImagem(
   trip_id: number,
   tipo: "passaporte" | "visa"
): Promise<PassaportePublic> {
   const response = await request(
      "DELETE",
      `${passaportesRoute}${trip_id}/imagem/${tipo}`
   );
   const json = await readApiData<ApiResponse<PassaportePublic>>(
      response,
      (m) => m || "Erro ao remover imagem"
   );
   if (!json.data) throw new Error("Resposta inválida do servidor");
   return json.data;
}
