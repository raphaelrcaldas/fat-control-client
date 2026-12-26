import { getRoleTheme } from "@/constants/admin/roles";
import { roleLabel } from "../helpers/access";

/** Etiqueta do perfil, na cor dele. */
export function RoleBadge({ roleName }: { roleName: string }) {
   const { bg, text } = getRoleTheme(roleName);
   const label = roleLabel(roleName);
   return (
      <span
         title={label}
         className={`inline-block max-w-full truncate rounded px-2 py-0.5 align-middle text-xs font-semibold ${bg} ${text}`}
      >
         {label}
      </span>
   );
}
