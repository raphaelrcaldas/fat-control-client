import { MilitarCard } from "@/components/lista/MilitarCard";
import type { UserPublic } from "services/routes/users";

/** Linha da lista abaixo de `lg`. Sem caixa de seleção: exportar planilha é
 *  fluxo de desktop (ver `ExportCartBar`). */
export function UserCard({
   user,
   unidade,
}: {
   user: UserPublic;
   unidade: string;
}) {
   return (
      <MilitarCard militar={user} href={`/users/${user.id}`}>
         <span className="max-w-2/5 shrink-0 text-right text-xs leading-5 text-slate-500 uppercase">
            <span className="block truncate font-medium text-slate-700">
               {[user.quadro, user.esp].filter(Boolean).join(" · ") || "—"}
            </span>
            <span className="block truncate" title={unidade}>
               {unidade}
            </span>
         </span>
      </MilitarCard>
   );
}
