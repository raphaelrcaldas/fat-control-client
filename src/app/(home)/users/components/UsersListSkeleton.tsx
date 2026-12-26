import { MilitarCardSkeleton } from "@/components/lista/MilitarCard";
import { UserTableSkeleton } from "./UserTable";

export function UsersListSkeleton({ rows }: { rows: number }) {
   return (
      <div role="status">
         <span className="sr-only">Carregando usuários…</span>
         <div aria-hidden>
            <UserTableSkeleton rows={rows} />
            <ul className="divide-y divide-slate-100 lg:hidden">
               {Array.from({ length: rows }, (_, i) => (
                  <li key={i}>
                     <MilitarCardSkeleton />
                  </li>
               ))}
            </ul>
         </div>
      </div>
   );
}
