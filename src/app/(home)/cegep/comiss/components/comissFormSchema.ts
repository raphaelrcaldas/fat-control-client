import { z } from "zod";
import type {
   Comiss,
   ComissRegistro,
   ComissList,
   ComissWithMiss,
} from "services/routes/cegep/comiss";
import type { UserPublic } from "services/routes/users";
import { formatDateFull, isDataIsoValida } from "utils/dateHandler";
import { sanitizeLinha } from "utils/sanitize";

export const QUANTIDADES = [0.5, 1, 1.5, 2];

/** Num fechado que continua fechado só mudam documentos e dependente. */
export const CAMPOS_TRAVAVEIS = [
   "tipo",
   "dias_cumprir",
   "data_ab",
   "qtd_aj_ab",
   "valor_aj_ab",
   "data_fc",
   "qtd_aj_fc",
   "valor_aj_fc",
] as const;

export const estaTravado = (
   original: ComissRegistro | undefined,
   status: string
) => original?.status === "fechado" && status === "fechado";

export function valoresIniciais(
   comiss?: ComissList | ComissWithMiss
): ComissFormData {
   // Fora das opções pede nova escolha; travado, o original segue como veio.
   const quantidade = (valor?: number) =>
      valor !== undefined &&
      (comiss?.status === "fechado" || QUANTIDADES.includes(valor))
         ? String(valor)
         : "";
   const centavos = (valor?: number) =>
      valor === undefined ? null : Math.round(valor * 100);

   return {
      militar: comiss?.user ?? null,
      status: comiss?.status === "fechado" ? "fechado" : "aberto",
      tipo: comiss && !comiss.dias_cumprir ? "comparativo" : "periodo",
      dias_cumprir: comiss?.dias_cumprir ? String(comiss.dias_cumprir) : "",
      dep: comiss?.dep ?? false,
      data_ab: comiss?.data_ab ?? "",
      qtd_aj_ab: quantidade(comiss?.qtd_aj_ab),
      valor_aj_ab: centavos(comiss?.valor_aj_ab),
      data_fc: comiss?.data_fc ?? "",
      qtd_aj_fc: quantidade(comiss?.qtd_aj_fc),
      valor_aj_fc: centavos(comiss?.valor_aj_fc),
      doc_prop: comiss?.doc_prop ?? "",
      doc_aut: comiss?.doc_aut ?? "",
      doc_enc: comiss?.doc_enc ?? "",
   };
}

export function paraPedido(
   form: ComissFormData,
   original?: ComissRegistro
): Comiss {
   return {
      user_id: form.militar?.id,
      status: form.status,
      dep: form.dep,
      doc_prop: sanitizeLinha(form.doc_prop),
      doc_aut: sanitizeLinha(form.doc_aut),
      doc_enc: sanitizeLinha(form.doc_enc) || null,
      // Travado, vai o que veio: qualquer diferença é recusada com 409.
      ...(estaTravado(original, form.status)
         ? {
              data_ab: original.data_ab,
              qtd_aj_ab: original.qtd_aj_ab,
              valor_aj_ab: original.valor_aj_ab,
              data_fc: original.data_fc,
              qtd_aj_fc: original.qtd_aj_fc,
              valor_aj_fc: original.valor_aj_fc,
              dias_cumprir: original.dias_cumprir,
           }
         : {
              data_ab: form.data_ab,
              qtd_aj_ab: Number(form.qtd_aj_ab),
              valor_aj_ab: (form.valor_aj_ab ?? 0) / 100,
              data_fc: form.data_fc,
              qtd_aj_fc: Number(form.qtd_aj_fc),
              valor_aj_fc: (form.valor_aj_fc ?? 0) / 100,
              dias_cumprir:
                 form.tipo === "periodo" ? Number(form.dias_cumprir) : null,
           }),
      ...(original?.id && { id: original.id }),
   };
}

/** `comiss` é o registro atual, com as missões quando é edição. */
export function comissSchema(
   original?: ComissRegistro,
   comiss?: ComissList | ComissWithMiss
) {
   return z
      .object({
         militar: z.custom<UserPublic | null>(),
         status: z.enum(["aberto", "fechado"]),
         tipo: z.enum(["periodo", "comparativo"]),
         dias_cumprir: z.string(),
         dep: z.boolean(),
         data_ab: z.string(),
         qtd_aj_ab: z.string(),
         valor_aj_ab: z.number().nullable(),
         data_fc: z.string(),
         qtd_aj_fc: z.string(),
         valor_aj_fc: z.number().nullable(),
         doc_prop: z.string(),
         doc_aut: z.string(),
         doc_enc: z.string(),
         /** Sem campo próprio: o erro vai no aviso do topo. */
         regras: z.undefined().optional(),
      })
      .superRefine((d, ctx) => {
         // Tudo num refinamento só: os erros aparecem de uma vez.
         const erro = (campo: string, message: string) =>
            ctx.addIssue({ code: "custom", path: [campo], message });

         if (!d.militar) erro("militar", "Selecione o militar");
         if (!sanitizeLinha(d.doc_prop))
            erro("doc_prop", "Informe o documento de proposta");
         if (!sanitizeLinha(d.doc_aut))
            erro("doc_aut", "Informe o documento de autorização");
         if (estaTravado(original, d.status)) return;

         const dias = Number(d.dias_cumprir);
         if (d.tipo === "periodo" && !(Number.isInteger(dias) && dias >= 1))
            erro("dias_cumprir", "Informe um número inteiro de dias");

         for (const lado of ["ab", "fc"] as const) {
            if (!isDataIsoValida(d[`data_${lado}`]))
               erro(`data_${lado}`, "Informe a data");
            if (!QUANTIDADES.map(String).includes(d[`qtd_aj_${lado}`]))
               erro(`qtd_aj_${lado}`, "Selecione a quantidade");
            if (!(d[`valor_aj_${lado}`] > 0))
               erro(`valor_aj_${lado}`, "Informe o valor");
         }
         if (isDataIsoValida(d.data_ab) && d.data_fc < d.data_ab)
            erro("data_fc", "Não pode ser anterior à abertura");

         // Só UX: a API é a guarda. Sem as missões em mãos, ela decide.
         if (d.status !== "fechado" || !comiss || !("missoes" in comiss))
            return;

         const regras: string[] = [];
         if (comiss.completude < 100)
            regras.push(
               `Completude está em ${comiss.completude}%; o fechamento exige 100%.`
            );
         if (comiss.missoes.length === 0)
            regras.push(
               "Não há missões vinculadas para fechar o comissionamento."
            );
         if (regras.length) erro("regras", regras.join("\n"));
         if (comiss.missoes.length === 0) return;

         // O fechamento é no dia do regresso da última missão.
         const ultimo = comiss.missoes
            .map((m) => m.regres)
            .reduce((a, b) => (new Date(b) > new Date(a) ? b : a))
            .split("T")[0];
         if (d.data_fc !== ultimo)
            erro(
               "data_fc",
               `Deve ser ${formatDateFull(ultimo)}, regresso da última missão`
            );
      });
}

export type ComissFormData = z.infer<ReturnType<typeof comissSchema>>;
