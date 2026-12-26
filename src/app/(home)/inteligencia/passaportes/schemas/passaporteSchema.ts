import { z } from "zod";

/** Espelha `PassaporteUpsert` da API; campo vazio é `""`. */
export const passaporteFormSchema = z
   .object({
      passaporte: z.string(),
      data_expedicao_passaporte: z.string(),
      validade_passaporte: z.string(),
      visa: z.string(),
      data_expedicao_visa: z.string(),
      validade_visa: z.string(),
      status_passaporte: z.enum([
         "disponivel",
         "militar",
         "missao",
         "renovacao",
      ]),
   })
   .superRefine((dados, ctx) => {
      for (const doc of ["passaporte", "visa"] as const) {
         const expedicao = dados[`data_expedicao_${doc}`];
         const validade = dados[`validade_${doc}`];
         if (expedicao && validade && expedicao > validade)
            ctx.addIssue({
               code: "custom",
               path: [`data_expedicao_${doc}`],
               message: "Não pode ser depois da validade",
            });
      }
   });

export type PassaporteForm = z.infer<typeof passaporteFormSchema>;
