import type { EtapaItem } from "services/routes/estatistica/etapas";

export const MAX_PILOTOS = 1;
export const SIM_ANV = "2850";

export interface DuplaPilot {
   ant?: number;
   ult_promo?: string | null;
   ant_rel?: number | null;
   trip_id: number;
   trig: string;
   nome_guerra: string;
   p_g: string;
   func: string;
   func_bordo: string;
}

/** Resultado de busca de tripulante (vindo da API de trips) já normalizado. */
export interface CrewSearchResult {
   ant?: number;
   ult_promo?: string | null;
   ant_rel?: number | null;
   id: number;
   trig: string;
   nome_guerra: string;
   p_g: string;
}

export interface Dupla {
   key: string;
   pilots: DuplaPilot[];
   etapas: EtapaItem[];
   missaoId: number;
   obs: string | null;
}
