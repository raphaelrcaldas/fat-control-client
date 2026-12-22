import { z } from "zod";

export const roleFormSchema = z.object({
   name: z
      .string()
      .trim()
      .min(1, "Informe o nome do perfil")
      .max(50, "Use no máximo 50 caracteres")
      // O seletor de organização lista os perfis separados por vírgula
      .refine((name) => !name.includes(","), "O nome não pode ter vírgula"),
   description: z.string().trim(),
   permission_ids: z.array(z.number()),
});

export type RoleFormData = z.infer<typeof roleFormSchema>;
