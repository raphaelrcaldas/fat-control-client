import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Os campos que mudaram num evento, em duas colunas: nome e mudança. */
export function AuditChanges({ children }: { children: ReactNode }) {
   return (
      <dl className="mt-1 grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 gap-y-0.5 sm:grid-cols-[9.5rem_minmax(0,1fr)]">
         {children}
      </dl>
   );
}

/** Uma linha de `AuditChanges`; o conteúdo costuma ser `AuditValueDelta` ou
 *  `AuditListDelta`. */
export function AuditChange({
   label,
   wide = false,
   children,
}: {
   label: string;
   /** Conteúdo extenso: no celular ocupa a linha toda, abaixo do nome. */
   wide?: boolean;
   children: ReactNode;
}) {
   return (
      <>
         <dt className={cn("text-slate-500", wide && "max-sm:col-span-2")}>
            {label}
         </dt>
         <dd
            className={cn(
               "wrap-anywhere text-slate-600",
               wide && "max-sm:col-span-2 max-sm:pl-3"
            )}
         >
            {children}
         </dd>
      </>
   );
}

/** Itens que entraram e saíram de uma lista (militares, etapas, etiquetas). */
export function AuditListDelta({
   added,
   removed,
}: {
   added: string[];
   removed: string[];
}) {
   return (
      <ul className="space-y-0.5">
         {removed.map((item, i) => (
            <li key={`saiu-${i}`} className="text-slate-500">
               <span aria-hidden>− </span>
               <span className="sr-only">Removido: </span>
               <span className="line-through">{item}</span>
            </li>
         ))}
         {added.map((item, i) => (
            <li key={`entrou-${i}`} className="font-medium text-slate-900">
               <span aria-hidden>+ </span>
               <span className="sr-only">Adicionado: </span>
               {item}
            </li>
         ))}
      </ul>
   );
}
