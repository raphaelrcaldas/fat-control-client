import { HiChevronRight } from "react-icons/hi";
import type { TripPassaporteOut } from "services/routes/inteligencia/passaportes";
import { Skeleton } from "@/components/ui/Skeleton";
import { DOC_LABEL } from "../types";
import { Numero, Situacao, Validade } from "./celulas";

const LINHA = "flex w-full items-center gap-2 px-3.5 py-2 text-left";

/** Militar no celular: a linha inteira abre a janela. */
export function PassaporteCard({
   item,
   onOpen,
}: {
   item: TripPassaporteOut;
   onOpen: () => void;
}) {
   const doc = item.passaporte;
   return (
      <button
         type="button"
         aria-haspopup="dialog"
         onClick={onOpen}
         className={`${LINHA} focus-visible:outline-primary-600 outline-none focus-visible:outline-[2px] focus-visible:-outline-offset-2 focus-visible:[outline-style:solid] active:bg-slate-50`}
      >
         <span className="min-w-0 flex-1 space-y-0.5 text-xs">
            <span className="flex items-center gap-1.5">
               <span className="w-6 shrink-0 font-bold text-slate-600 uppercase">
                  {item.p_g}
               </span>
               <span
                  className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800 capitalize"
                  title={item.nome_guerra.toUpperCase()}
               >
                  {item.nome_guerra}
               </span>
               {doc && <Situacao status={doc.status_passaporte} />}
            </span>
            {doc ? (
               (["passaporte", "visa"] as const).map((tipo) => (
                  <span
                     key={tipo}
                     className="grid grid-cols-[4rem_6rem_1fr] gap-x-2"
                  >
                     <span className="text-slate-500">{DOC_LABEL[tipo]}</span>
                     <Numero numero={doc[tipo]} url={doc[`${tipo}_url`]} />
                     <Validade data={doc[`validade_${tipo}`]} />
                  </span>
               ))
            ) : (
               <span className="block text-slate-500">
                  Sem passaporte cadastrado
               </span>
            )}
         </span>
         <HiChevronRight
            aria-hidden
            className="size-4 shrink-0 text-slate-400"
         />
      </button>
   );
}

export function PassaporteCardSkeleton() {
   return (
      <div className={LINHA}>
         {/* 22 + 16 + 16 de texto e 2 + 2 de espaço, como a linha real. */}
         <div className="flex h-[58px] flex-1 flex-col justify-between py-1">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-3 w-56" />
            <Skeleton className="h-3 w-52" />
         </div>
         <Skeleton className="size-4" />
      </div>
   );
}
