import type { IconType } from "react-icons";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

export interface Total {
   icon: IconType;
   label: string;
   /** Ausente enquanto a carga não chega. */
   valor?: string;
   unidade?: string;
}

/** Totais do ano; o primeiro é o destaque. Até quatro cabem numa linha no
 *  computador; mais que isso, o destaque ocupa duas linhas em telas largas. */
export function Resumo({ itens }: { itens: Total[] }) {
   const umaLinha = itens.length <= 4;
   return (
      <ul
         className={cn(
            "grid grid-cols-2 gap-x-4 gap-y-3 rounded border border-slate-200 bg-white p-3.5 shadow-sm md:gap-x-5 md:p-4",
            umaLinha
               ? "md:grid-cols-[minmax(max-content,1.15fr)_repeat(3,minmax(0,1fr))]"
               : "md:grid-cols-4 xl:grid-cols-[1.15fr_repeat(4,1fr)]"
         )}
      >
         {itens.map(({ icon: Icon, label, unidade, valor }, i) => (
            <li
               key={label}
               className={cn(
                  "flex min-w-0 items-center gap-2 md:gap-2.5",
                  i === 0 && "col-span-full border-b border-slate-200 pb-3",
                  i === 0 &&
                     (umaLinha
                        ? "md:col-span-1 md:border-r md:border-b-0 md:pr-2 md:pb-0"
                        : "xl:col-span-1 xl:row-span-2 xl:border-r xl:border-b-0 xl:pb-0")
               )}
            >
               <span
                  aria-hidden
                  className={cn(
                     "bg-primary-50 text-primary-600 ring-primary-100 grid shrink-0 place-items-center rounded-md ring-1 ring-inset max-[359px]:hidden",
                     i === 0 ? "size-11.5" : "size-8.5"
                  )}
               >
                  <Icon className={i === 0 ? "size-6" : "size-4.5"} />
               </span>
               <span className="min-w-0 text-xs text-slate-600">
                  <span className="block">{label}</span>
                  <span
                     className={cn(
                        "block font-bold tracking-tight whitespace-nowrap text-slate-900 tabular-nums",
                        i === 0 ? "text-[34px]/[40px]" : "text-lg/6"
                     )}
                  >
                     {valor !== undefined ? (
                        <>
                           {valor}{" "}
                           {unidade && (
                              <span className="text-xs font-medium tracking-normal text-slate-600">
                                 {unidade}
                              </span>
                           )}
                        </>
                     ) : (
                        <Skeleton
                           className={i === 0 ? "h-10 w-32" : "h-6 w-20"}
                        />
                     )}
                  </span>
               </span>
            </li>
         ))}
      </ul>
   );
}
