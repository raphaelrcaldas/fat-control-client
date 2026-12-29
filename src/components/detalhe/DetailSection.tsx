import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

/** Bloco da página de detalhe: título, ações à direita e conteúdo. Um embaixo
 *  do outro, separam-se por uma linha. */
export function DetailSection({
   title,
   description,
   actions,
   children,
}: {
   title: string;
   description?: ReactNode;
   actions?: ReactNode;
   children?: ReactNode;
}) {
   return (
      <section className="border-border space-y-3 px-3.5 py-4 sm:px-4.5 [section+&]:border-t">
         <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
               <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
               {description && (
                  <p className="text-xs text-slate-500">{description}</p>
               )}
            </div>
            {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
         </div>
         {children}
      </section>
   );
}

export interface DataItem {
   label: string;
   /** Vazio aparece como "Não informado". */
   value: ReactNode;
   /** Ocupa duas colunas (nome completo, e-mail). */
   wide?: boolean;
   /** Largura própria na grade de quem usa. */
   className?: string;
}

/** Dados de um registro em colunas, só leitura. Com `loading`, os rótulos já
 *  aparecem e só os valores esperam. */
export function DataList({
   items,
   loading = false,
   className,
}: {
   items: DataItem[];
   loading?: boolean;
   className?: string;
}) {
   return (
      <dl
         aria-busy={loading}
         className={cn(
            "grid grid-cols-2 gap-x-4 gap-y-3.5 text-xs md:grid-cols-4",
            className
         )}
      >
         {items.map(({ label, value, wide, className }) => (
            <div
               key={label}
               className={cn("min-w-0", wide && "col-span-2", className)}
            >
               <dt className="text-slate-500">{label}</dt>
               <dd className="mt-0.5 font-semibold wrap-anywhere text-slate-900">
                  {loading ? (
                     <Skeleton className="h-4 w-24 max-w-full" />
                  ) : (
                     value || (
                        <span className="font-medium text-amber-700">
                           Não informado
                        </span>
                     )
                  )}
               </dd>
            </div>
         ))}
      </dl>
   );
}
