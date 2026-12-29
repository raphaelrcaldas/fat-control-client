import clsx from "clsx";

interface SectionWrapperProps {
   title: string;
   /** Ação discreta no canto superior direito (ex: link "+ Adicionar"). */
   action?: React.ReactNode;
   /** Conteúdo de borda a borda (listas e tabelas). */
   semRecuo?: boolean;
   children: React.ReactNode;
}

export function SectionWrapper({
   title,
   action,
   semRecuo = false,
   children,
}: SectionWrapperProps) {
   return (
      <div
         className={clsx(
            "rounded border border-slate-200 bg-white shadow-sm",
            semRecuo ? "overflow-hidden" : "p-3.5"
         )}
      >
         <div
            className={clsx(
               "mb-3 flex items-center justify-between gap-2",
               semRecuo && "px-3 pt-3 md:px-3.5 md:pt-3.5"
            )}
         >
            <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-700 uppercase">
               <div className="bg-primary-600 h-3.5 w-1 rounded-full"></div>
               {title}
            </h3>
            {action}
         </div>
         {children}
      </div>
   );
}
