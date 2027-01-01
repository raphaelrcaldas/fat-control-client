import request, { readApiData } from "../../Api";
import type { ApiResponse } from "@/types/api";

/** Data (YYYY-MM-DD) e hora (HH:MM) de referência, em Zulu. */
export interface RedopReferencia {
   data: string;
   hora: string;
}

export interface RedopTotais {
   /** Minutos. */
   horas: number;
   voos: number;
   etapas: number;
   pax: number;
   carga: number;
   comb: number;
   lub: number;
   pqd: number;
   cargas_lancadas: number;
   peso_lancado: number;
   comb_transf: number;
   /** Voos sem combustível informado. */
   sem_comb: number;
}

/** Voo de aeródromo a aeródromo, com os trechos em ROTA já emendados. */
export interface RedopVoo {
   id: number;
   anv: string;
   origem: string;
   destino: string;
   /** Datas e horas em Zulu, sem fuso no texto. */
   inicio: string;
   fim: string;
   etapas: number;
   tvoo: number;
   comb: number | null;
   lub: number | null;
}

export interface Redop {
   referencia: string;
   inicio_dia: string;
   dia: RedopTotais;
   acumulado: RedopTotais;
   voos_dia: RedopVoo[];
   em_andamento: RedopVoo[];
   incompletos: RedopVoo[];
}

export async function getRedop(
   opId: number,
   { data, hora }: RedopReferencia,
   signal?: AbortSignal
): Promise<Redop> {
   const response = await request(
      "GET",
      `ops/operacoes/${opId}/redop`,
      null,
      { data, hora },
      signal
   );
   const json = await readApiData<ApiResponse<Redop>>(response);
   return json.data as Redop;
}
