import type { RecorteValidade } from "@/components/lista/ResumoValidade";

/** Documentos com validade, na ordem em que aparecem na tela inteira. */
export const DOCS = ["cemal", "tovn", "imae"] as const;
export type Documento = (typeof DOCS)[number];

export type ValidadeFilter = RecorteValidade<Documento>;
export type SortField = "militar" | Documento;

/** `""` é o padrão da tela: só tripulantes. */
export type Vinculo = "" | "naoTrip" | "todos";
export type AtaFilter = "" | "com" | "sem";
