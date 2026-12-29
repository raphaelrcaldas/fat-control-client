import clsx from "clsx";
import { formatSaram } from "@/constants";
import { PostoInsignia } from "@/components/posto/PostoInsignia";
import { ComissWithMiss } from "services/routes/cegep/comiss";
import { spineColor } from "../../comissDerivacoes";
import { StatusComissChip, TipoComissChip } from "../comissChips";

/**
 * Identidade do militar do comissionamento — card independente, exibido logo
 * abaixo da barra de comando do detalhe.
 *
 * Carrega a espinha e os chips da listagem: quem chega aqui vindo da lista
 * reencontra a mesma marca de estado, e situação e tipo passam a ser legíveis
 * no topo, sem descer até a seção de Classificação.
 */
export function ComissMilitarCard({ comiss }: { comiss: ComissWithMiss }) {
   const { user } = comiss;

   return (
      <div
         className={clsx(
            "flex items-center justify-between gap-3 rounded border border-l-4 border-slate-200 bg-white px-3.5 py-2.5 shadow-sm",
            spineColor(comiss)
         )}
      >
         <PostoInsignia
            posto={user.posto.short}
            decorativo
            className="w-10 sm:w-11"
         />
         <div className="min-w-0 flex-1">
            <h2
               className="truncate text-sm font-bold tracking-wide text-slate-900 uppercase sm:text-base"
               title={`${user.posto.mid} ${user.nome_guerra}`.toUpperCase()}
            >
               <span className="sm:hidden">{user.posto.short}</span>
               <span className="hidden sm:inline">{user.posto.mid}</span>{" "}
               {user.nome_guerra}
            </h2>
            <p
               className="truncate text-xs text-slate-600 capitalize"
               title={user.nome_completo}
            >
               <span className="sm:hidden">{formatSaram(user.saram)}</span>
               <span className="hidden sm:inline">
                  {user.nome_completo} ({formatSaram(user.saram)})
               </span>
            </p>
         </div>

         <div className="flex shrink-0 flex-col items-stretch gap-1 sm:flex-row sm:items-center sm:gap-2">
            <TipoComissChip periodo={!!comiss.dias_cumprir} />
            <StatusComissChip
               status={comiss.status}
               className="max-sm:w-full"
            />
         </div>
      </div>
   );
}
