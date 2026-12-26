import { z } from "zod";
import { IDIOMAS, NIVEIS } from "../documentos";

/** Ano pela metade ("0026") seria gravado como está; com cinco dígitos, a API
 *  recusa. */
export const dataIncompleta = (iso: string) =>
   !!iso && (iso.length > 10 || iso < "1900-01-01");

const data = z
   .string()
   .refine((v) => !dataIncompleta(v), "Informe o ano com 4 dígitos.");
const nivel = z.enum(["", ...NIVEIS]);

export const cartaoFormSchema = z
   .object({
      ptai_validade: data,
      tai_s_validade: data,
      tai_s1_validade: data,
      cvi_validade: data,
      hab_espanhol: nivel,
      val_espanhol: data,
      hab_ingles: nivel,
      val_ingles: data,
   })
   // A API recusa validade de idioma sem o nível.
   .superRefine((form, ctx) => {
      for (const { nivel, data } of IDIOMAS)
         if (form[data] && !form[nivel])
            ctx.addIssue({
               code: "custom",
               path: [nivel],
               message: "Informe o nível.",
            });
   });

export type CartaoForm = z.infer<typeof cartaoFormSchema>;
