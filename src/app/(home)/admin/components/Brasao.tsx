import { FaImage } from "react-icons/fa6";
import { brasaoUrl } from "@/lib/orgBrasao";

/** Brasão da organização na lista. Sem ele, a exportação da OM fica bloqueada. */
export function Brasao({ sigla }: { sigla: string }) {
   const url = brasaoUrl(sigla);
   return (
      <span
         title={url ? undefined : "Sem brasão cadastrado"}
         className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded border border-slate-200 bg-slate-50"
      >
         {url ? (
            <img src={url} alt="" className="size-full object-contain" />
         ) : (
            <FaImage aria-hidden className="size-3.5 text-slate-400" />
         )}
      </span>
   );
}
