import request, { parseApiResponse, ApiError, readApiData } from "../../Api";
import type { ApiResponse } from "@/types/api";
import { aeromedicaRoute } from ".";

// Caminho relativo (sem baseUrl) para o helper `request`, que já prefixa a
// baseUrl e injeta auth/tratamento de 401 — inclusive nos multipart
// (extrair/upload), que passam o `FormData` como corpo.
const atasPath = aeromedicaRoute + "atas/";

// === Types ===

export interface DadosExtraidos {
   nome_completo: string | null;
   letra_finalidade: string | null;
   data_realizacao: string | null;
   validade_inspsau: string | null;
}

export interface AtaInspecaoPublic {
   id: number;
   user_id: number;
   file_path: string;
   file_name: string;
   file_size: number;
   letra_finalidade: string | null;
   data_realizacao: string | null;
   validade_inspsau: string | null;
   created_at: string;
}

export interface AtaInspecaoWithUrl extends AtaInspecaoPublic {
   url: string;
}

export interface AtaUploadResponse {
   ata: AtaInspecaoPublic;
   dados_extraidos: DadosExtraidos;
   cemal_atualizado: boolean;
   extracao_vazia: boolean;
}

export interface AtaExtrairResponse {
   dados_extraidos: DadosExtraidos;
   extracao_vazia: boolean;
}

export interface NomeConflito {
   nomeAta: string;
   nomeSistema: string;
}

export interface ExtrairAtaResult {
   data: AtaExtrairResponse;
   nomeConflito: NomeConflito | null;
}

// === API Functions ===

export async function extrairAta(
   userId: number,
   file: File
): Promise<ExtrairAtaResult> {
   const formData = new FormData();
   formData.append("file", file);

   const response = await request("POST", `${atasPath}extrair`, formData, {
      user_id: userId,
   });
   const json = await readApiData<ApiResponse<AtaExtrairResponse>>(
      response,
      (m) => m || "Erro ao extrair dados da ata"
   );
   if (!json.data) throw new Error("Resposta inválida do servidor");

   const errors = json.errors as {
      nome_ata: string;
      nome_sistema: string;
   } | null;
   const nomeConflito: NomeConflito | null =
      json.message === "nome_divergente" && errors
         ? { nomeAta: errors.nome_ata, nomeSistema: errors.nome_sistema }
         : null;

   return { data: json.data, nomeConflito };
}

export interface DadosConfirmados {
   letra_finalidade: string;
   data_realizacao: string;
   validade_inspsau: string;
}

export async function uploadAta(
   userId: number,
   file: File,
   dados: DadosConfirmados
): Promise<AtaUploadResponse> {
   const formData = new FormData();
   formData.append("file", file);

   // `request` descarta parâmetro vazio, como o `if` de cada campo fazia.
   const response = await request("POST", atasPath, formData, {
      user_id: userId,
      dados_confirmados: "true",
      conf_letra: dados.letra_finalidade,
      conf_realizacao: dados.data_realizacao,
      conf_validade: dados.validade_inspsau,
   });
   const json = await readApiData<ApiResponse<AtaUploadResponse>>(
      response,
      (m) => m || "Erro ao enviar ata"
   );
   if (!json.data) throw new Error("Resposta inválida do servidor");
   return json.data;
}

export async function getAtasByUser(
   userId: number,
   signal?: AbortSignal
): Promise<AtaInspecaoWithUrl[]> {
   const response = await request(
      "GET",
      `${atasPath}user/${userId}`,
      null,
      null,
      signal
   );
   const parsed = await readApiData<ApiResponse<AtaInspecaoWithUrl[]>>(
      response,
      (message) => message || "Erro ao carregar atas"
   );

   return parsed.data ?? [];
}

export async function deleteAta(ataId: number): Promise<void> {
   const parsed = await parseApiResponse<null>(
      await request("DELETE", `${atasPath}${ataId}`)
   );
   if (!parsed.ok) {
      throw new ApiError(
         parsed.message || "Erro ao deletar ata",
         parsed.errors
      );
   }
}
