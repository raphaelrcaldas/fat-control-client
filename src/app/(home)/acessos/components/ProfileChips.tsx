"use client";

import { useState } from "react";
import clsx from "clsx";
import type { Role } from "services/routes/security/roles";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import { roleLabel } from "../helpers/access";
import { RoleBadge } from "./RoleBadge";

/**
 * Perfis da linha em uma linha só; o excedente vira "+N", que abre a lista
 * completa na própria célula (um popover seria cortado pela rolagem da tabela).
 */
export function ProfileChips({
   roles,
   userName,
}: {
   roles: Role[];
   userName: string;
}) {
   const mobile = useAbaixoDe("sm");
   const [expanded, setExpanded] = useState(false);
   const max = mobile ? 1 : 2;
   const hidden = roles.length - max;
   const visible = expanded || hidden <= 0 ? roles : roles.slice(0, max);

   return (
      <div
         className={clsx(
            "flex gap-1",
            expanded && hidden > 0 ? "flex-col items-start" : "items-center"
         )}
      >
         {visible.map((role) => (
            <RoleBadge key={role.id} roleName={role.name} />
         ))}
         {hidden > 0 && (
            <button
               type="button"
               aria-expanded={expanded}
               aria-label={
                  expanded
                     ? `Recolher perfis de ${userName}`
                     : `Ver todos os perfis de ${userName}`
               }
               title={roles.map((r) => roleLabel(r.name)).join(", ")}
               onClick={() => setExpanded((v) => !v)}
               className="min-h-[24px] min-w-[24px] shrink-0 rounded border border-slate-200 px-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
               {expanded ? "menos" : `+${hidden}`}
            </button>
         )}
      </div>
   );
}
