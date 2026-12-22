import { getRoleTheme } from "@/constants/admin/roles";
import { roleLabel } from "../helpers/access";

interface RoleBadgeProps {
   roleName: string;
}

/** Chip de perfil com a cor do tema do role. */
export function RoleBadge({ roleName }: RoleBadgeProps) {
   const colors = getRoleTheme(roleName);
   const label = roleLabel(roleName);
   return (
      <span
         title={label}
         className={`inline-block max-w-[96px] truncate rounded px-1.5 py-1 align-middle text-xs font-medium sm:max-w-[176px] sm:px-2.5 sm:text-sm ${colors.bg} ${colors.text}`}
      >
         {label}
      </span>
   );
}
