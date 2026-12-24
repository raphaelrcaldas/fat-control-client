import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import clsx from "clsx";

interface PageHeaderProps {
   icon: IconType;
   /** Linha pequena acima do título: a área do sistema. */
   section: string;
   title: string;
   /** Linha de apoio abaixo do título. */
   note?: ReactNode;
   /** `system`: telas de Administração de Sistema, sem a cor da organização. */
   tone?: "brand" | "system";
   /** Ações e controles, à direita. */
   children?: ReactNode;
}

/**
 * Cabeçalho das telas que abrem pelo menu. Tela que abre de dentro de outra
 * usa `DetailHeader`, que tem o voltar.
 */
export function PageHeader({
   icon: Icon,
   section,
   title,
   note,
   tone = "brand",
   children,
}: PageHeaderProps) {
   const brand = tone === "brand";

   return (
      <header className="relative flex items-center justify-between gap-3 rounded border border-slate-200 bg-white px-5 py-4 shadow-sm sm:gap-4">
         <span
            aria-hidden
            className={clsx(
               "absolute top-0 left-0 h-full w-1 rounded-l-[3px]",
               brand ? "bg-primary-600" : "bg-slate-600"
            )}
         />
         <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <div
               className={clsx(
                  "grid size-12 shrink-0 place-items-center rounded-md ring-1 ring-inset",
                  brand
                     ? "bg-primary-50 text-primary-600 ring-primary-100"
                     : "bg-slate-100 text-slate-600 ring-slate-200"
               )}
            >
               <Icon aria-hidden className="size-6" />
            </div>
            <div className="min-w-0">
               <span
                  className={clsx(
                     "block truncate font-mono text-[10px] font-bold tracking-[0.3em] uppercase",
                     brand ? "text-primary-600" : "text-slate-600"
                  )}
               >
                  {section}
               </span>
               {/* pb/-mb: o corte do `truncate` comia a perna de g, ç e p */}
               <h1
                  title={title}
                  className="-mb-1 truncate pb-1 text-xl leading-none font-extrabold tracking-tight text-slate-900 sm:text-[28px]"
               >
                  {title}
               </h1>
               {note && (
                  <div className="mt-0.5 truncate text-xs text-slate-500">
                     {note}
                  </div>
               )}
            </div>
         </div>
         {children && (
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
               {children}
            </div>
         )}
      </header>
   );
}
