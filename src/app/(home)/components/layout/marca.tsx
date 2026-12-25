import { FaShieldHalved } from "react-icons/fa6";
import { useAuth } from "@/app/context/auth";
import { brasaoUrl } from "@/lib/orgBrasao";

/** Brasão da org ativa e nome do sistema. No escopo Sistema entra um escudo;
 *  org sem brasão registrado fica só com o nome. */
export function Marca() {
   const { activeOrg } = useAuth();
   const brasao = brasaoUrl(activeOrg);

   return (
      <span className="flex min-w-0 items-center gap-1.5 sm:gap-2">
         {brasao ? (
            <img
               src={brasao}
               alt={`Brasão ${activeOrg?.toUpperCase() ?? ""}`.trim()}
               className="h-9 w-9 shrink-0 object-contain drop-shadow-sm sm:h-10 sm:w-10"
            />
         ) : (
            activeOrg === null && (
               <span
                  role="img"
                  aria-label="Escopo de sistema — sem unidade"
                  title="Escopo de sistema — sem unidade"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-600 shadow ring-1 ring-slate-200 ring-inset sm:h-10 sm:w-10"
               >
                  <FaShieldHalved className="h-5 w-5" />
               </span>
            )
         )}
         {/* No celular, `text-base`: cabe inteiro ao lado dos botões. */}
         <span
            title="FATCONTROL"
            className="block truncate text-base font-bold text-gray-800 sm:text-xl"
         >
            FAT<span className="text-primary-600">CONTROL</span>
         </span>
      </span>
   );
}
