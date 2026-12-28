import { z } from "zod";
import {
   addDays,
   dateToIso,
   daysInclusive,
   isDataIsoValida,
   isoStrToDate,
} from "utils/dateHandler";

/** Ano digitado errado não pode virar milhares de quadrinhos. */
const MAXIMO = 366;

const obrigatorio = (nome: string) =>
   z.string().trim().min(1, `Informe ${nome}`);

/** Uma data ISO por dia, contando o início e o fim. Período inválido, ou longo
 *  demais, dá lista vazia. */
export function datasDoPeriodo(inicio: string, fim: string): string[] {
   if (!isDataIsoValida(inicio) || !isDataIsoValida(fim)) return [];
   const dias = daysInclusive(inicio, fim) ?? 0;
   if (dias > MAXIMO) return [];
   const primeiro = isoStrToDate(inicio);
   return Array.from({ length: dias }, (_, i) =>
      dateToIso(addDays(primeiro, i))
   );
}

export const quadFormSchema = z
   .object({
      tipo: z.enum(["data", "lastro"]),
      inicio: z.string(),
      fim: z.string(),
      quantidade: z.string(),
      description: z.string(),
   })
   .superRefine(({ tipo, inicio, fim, quantidade }, ctx) => {
      const erro = (campo: string, message: string) =>
         ctx.addIssue({ code: "custom", path: [campo], message });
      if (tipo === "lastro") {
         const n = Number(quantidade);
         if (!Number.isInteger(n) || n < 1 || n > MAXIMO)
            erro("quantidade", `Informe de 1 a ${MAXIMO}`);
         return;
      }
      // Ano com dois dígitos chega como "0026".
      const inicioValido = isDataIsoValida(inicio);
      if (!inicio) erro("inicio", "Informe a data");
      else if (!inicioValido) erro("inicio", "Confira o ano");
      if (!fim) erro("fim", "Informe a data final");
      else if (!isDataIsoValida(fim)) erro("fim", "Confira o ano");
      else if (fim < inicio) erro("fim", "O fim é antes do início");
      else if (inicioValido && datasDoPeriodo(inicio, fim).length === 0)
         erro("fim", `No máximo ${MAXIMO} dias`);
   });

export type QuadFormData = z.infer<typeof quadFormSchema>;

export const grupoFormSchema = z.object({
   short: obrigatorio("a sigla").max(50, "No máximo 50 letras"),
   long: obrigatorio("o nome").max(150, "No máximo 150 letras"),
});

export type GrupoFormData = z.infer<typeof grupoFormSchema>;

export const quadrinhoFormSchema = grupoFormSchema.extend({
   funcs: z.array(z.string()),
});

export type QuadrinhoFormData = z.infer<typeof quadrinhoFormSchema>;
