import { FaShieldHalved } from "react-icons/fa6";
import { useAuth } from "@/app/context/auth";
import { brasaoUrl } from "@/lib/orgBrasao";

/** Brasão da org ativa e nome do sistema. No escopo Sistema entra um escudo;
 *  org sem brasão registrado fica só com o nome. */
export function Marca() {
   const { activeOrg } = useAuth();
   const brasao = brasaoUrl(activeOrg);

   return (
      <span className="flex min-w-0 items-center gap-1.5 lg:gap-2">
         {brasao ? (
            <img
               src={brasao}
               alt={`Brasão ${activeOrg?.toUpperCase() ?? ""}`.trim()}
               className="h-8.5 w-auto shrink-0"
            />
         ) : (
            activeOrg === null && (
               <span
                  role="img"
                  aria-label="Escopo de sistema — sem unidade"
                  title="Escopo de sistema — sem unidade"
                  className="grid size-8.5 shrink-0 place-items-center rounded bg-slate-100 text-slate-600"
               >
                  <FaShieldHalved className="h-5 w-5" />
               </span>
            )
         )}
         {/* No celular, `text-base`: cabe inteiro ao lado dos botões. */}
         <span
            title="FATCONTROL"
            className="block truncate text-base font-bold text-slate-800 sm:text-lg"
         >
            FAT<span className="text-primary-600">CONTROL</span>
         </span>
      </span>
   );
}
