import { z } from "zod";

const obrigatorio = (mensagem: string) => z.string().trim().min(1, mensagem);
/** Em centavos. */
const valor = z.number().nullable();

export const dadosBancariosSchema = z
   .object({
      codigo_banco: z.string().min(1, "Selecione o banco"),
      agencia: obrigatorio("Informe a agência"),
      conta: obrigatorio("Informe a conta"),
      mes: z.string(),
      ano: z.string(),
      remuneracao: valor,
      aux_transp: valor,
   })
   .superRefine(({ mes, ano }, ctx) => {
      if (!mes === !ano) return;
      ctx.addIssue({
         code: "custom",
         path: [mes ? "ano" : "mes"],
         message: mes ? "Informe o ano" : "Informe o mês",
      });
   });

export type DadosBancariosForm = z.infer<typeof dadosBancariosSchema>;
