import type { CartoesPublic } from "services/routes/instrucao/cartoes";
import { getCardValidity } from "utils/cardValidity";
import { daysUntil } from "utils/dateHandler";
import { contar } from "utils/plural";
import type { DateStatus } from "@/utils/dateStatus";

/** Provas, na ordem de leitura. */
export const PROVAS = [
   { key: "ptai", label: "PTAI", data: "ptai_validade" },
   { key: "tai_s", label: "TAI S", data: "tai_s_validade" },
   { key: "tai_s1", label: "TAI S1", data: "tai_s1_validade" },
   { key: "cvi", label: "CVI", data: "cvi_validade" },
] as const;

/** Idiomas: além da validade, têm nível. */
export const IDIOMAS = [
   {
      key: "esp",
      label: "ESP",
      nome: "Espanhol",
      nivel: "hab_espanhol",
      data: "val_espanhol",
   },
   {
      key: "ing",
      label: "ING",
      nome: "Inglês",
      nivel: "hab_ingles",
      data: "val_ingles",
   },
] as const;

export const NIVEIS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

export type Prova = (typeof PROVAS)[number];
export type Idioma = (typeof IDIOMAS)[number];
export type Documento = (Prova | Idioma)["key"];

/** Tudo o que tem validade, na ordem das colunas. */
export const DOCS: readonly (Prova | Idioma)[] = [...PROVAS, ...IDIOMAS];

export const validadeDe = (cartao: CartoesPublic | null, doc: Documento) =>
   cartao?.[DOCS.find((d) => d.key === doc)!.data];

const SITUACAO = {
   danger: "expired",
   warn: "due",
   ok: "valid",
   empty: "empty",
} as const;

/** Regra dos cartões: um aviso só, nos 60 dias antes de vencer. */
export const situacaoDe = (data: string | null | undefined): DateStatus =>
   SITUACAO[getCardValidity(data)];

/** Prazo por extenso do que pede atenção. */
export function prazo(data: string | null | undefined) {
   const situacao = situacaoDe(data);
   if (!data || situacao === "valid") return undefined;
   const dias = daysUntil(data);
   if (dias === 0) return "Vence hoje";
   const quantos = contar(Math.abs(dias), ["dia", "dias"]);
   return dias < 0 ? `Vencida há ${quantos}` : `Vence em ${quantos}`;
}
