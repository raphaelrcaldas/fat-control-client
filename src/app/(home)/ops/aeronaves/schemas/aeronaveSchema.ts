import { z } from "zod";

/** Situações da aeronave, com os rótulos e as cores de toda a tela. */
export const SITUACOES = [
   {
      value: "DI",
      label: "Disponível",
      plural: "Disponíveis",
      curto: "Disp.",
      badge: "bg-emerald-100 text-emerald-800",
      ponto: "bg-emerald-500",
      borda: "border-emerald-600",
   },
   {
      value: "DO",
      label: "Disponível c/ restrição",
      plural: "C/ restrição",
      curto: "Restr.",
      badge: "bg-orange-100 text-orange-800",
      ponto: "bg-orange-500",
      borda: "border-orange-600",
   },
   {
      value: "IN",
      label: "Indisponível",
      plural: "Indisponíveis",
      curto: "Indisp.",
      badge: "bg-red-100 text-red-800",
      ponto: "bg-red-500",
      borda: "border-red-600",
   },
   {
      value: "IS",
      label: "Inspeção",
      plural: "Em inspeção",
      curto: "Insp.",
      badge: "bg-slate-100 text-slate-700",
      ponto: "bg-slate-400",
      borda: "border-slate-500",
   },
] as const;

export type SituacaoValue = (typeof SITUACOES)[number]["value"];

export const aeronaveFormSchema = z.object({
   matricula: z.string().regex(/^\d{4}$/, "Use 4 dígitos"),
   projeto: z.string().min(1, "Selecione o projeto"),
   sit: z.enum(
      SITUACOES.map((s) => s.value),
      "Selecione a situação"
   ),
   obs: z.string(),
   active: z.boolean(),
});

export type AeronaveFormData = z.infer<typeof aeronaveFormSchema>;
