import { z } from "zod";
import {
   CODIGO_SUBPROGRAMA_RE,
   TIPOS_SUBPROGRAMA,
} from "services/routes/instrucao/subprogramas";

/** `funcoes`: códigos que a unidade opera. Vazio (catálogo ainda não lido), só
 *  exige uma escolha e a API confere. */
export const subprogramaSchema = (funcoes: string[]) =>
   z.object({
      codigo: z
         .string()
         .trim()
         .toUpperCase()
         .regex(CODIGO_SUBPROGRAMA_RE, "Use 4 letras, hífen e 2 dígitos"),
      descricao: z
         .string()
         .trim()
         .min(3, "Informe ao menos 3 caracteres")
         .max(120, "Use no máximo 120 caracteres"),
      tipo: z.enum(TIPOS_SUBPROGRAMA),
      func: z
         .string()
         .refine(
            (f) => !!f && (!funcoes.length || funcoes.includes(f)),
            "Selecione a função"
         ),
      observacoes: z.string(),
   });

export type SubprogramaFormData = z.infer<ReturnType<typeof subprogramaSchema>>;
