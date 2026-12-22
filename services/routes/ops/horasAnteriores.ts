import { z } from "zod";
import request, { readApiData } from "../../Api";
import type { ApiMutation, ApiResponse } from "@/types/api";

// Espelha schemas/estatistica/horas_anteriores.py. Tempos em minutos.
export const projetoRefSchema = z.object({
   projeto: z.string(),
   modelo: z.string(),
   is_sim: z.boolean(),
});

export const horasAntLinhaSchema = projetoRefSchema.extend({
   min_total: z.number().int(),
   min_ano: z.number().int(),
   ultimo_voo: z.iso.date().nullable(),
});

export const horasAnterioresSchema = z.object({
   /** `null` = pessoa sem cadastro. */
   data_cadastro: z.iso.date().nullable(),
   obs: z.string().nullable(),
   linhas: z.array(horasAntLinhaSchema),
   /**
    * Só na resposta do `PUT`: projetos com voo anterior à data, na organização
    * ativa, que ficaram sem linha.
    */
   avisos: z.array(projetoRefSchema),
   /** Todos os projetos do sistema, na ordem do seletor. */
   catalogo: z.array(projetoRefSchema),
});

export type ProjetoRef = z.infer<typeof projetoRefSchema>;
export type HorasAntLinha = z.infer<typeof horasAntLinhaSchema>;
export type HorasAnteriores = z.infer<typeof horasAnterioresSchema>;

export interface HorasAntLinhaIn {
   projeto: string;
   min_total: number;
   min_ano: number;
   ultimo_voo: string | null;
}

/** O cadastro inteiro: cada gravação substitui a anterior. */
export interface HorasAnterioresIn {
   data_cadastro: string;
   obs: string | null;
   linhas: HorasAntLinhaIn[];
}

const rota = (tripId: number) => `ops/trips/${tripId}/horas-anteriores`;

export async function getHorasAnteriores(
   tripId: number,
   signal?: AbortSignal
): Promise<HorasAnteriores> {
   const response = await request("GET", rota(tripId), null, null, signal);
   const json = await readApiData<ApiResponse<HorasAnteriores>>(response);
   return horasAnterioresSchema.parse(json.data);
}

export async function putHorasAnteriores(
   tripId: number,
   data: HorasAnterioresIn
): Promise<ApiMutation<HorasAnteriores>> {
   const response = await request("PUT", rota(tripId), data);
   const json = await readApiData<ApiResponse<HorasAnteriores>>(response);
   return {
      data: horasAnterioresSchema.parse(json.data),
      message: json.message,
   };
}

export async function deleteHorasAnteriores(
   tripId: number
): Promise<ApiMutation> {
   const response = await request("DELETE", rota(tripId));
   const json = await readApiData<ApiResponse<null>>(response);
   return { data: null, message: json.message };
}
