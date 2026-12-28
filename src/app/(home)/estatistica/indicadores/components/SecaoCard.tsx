import type { ReactNode } from "react";

/** Moldura das seções do painel: título, controle à direita e conteúdo. */
export function SecaoCard({
   titulo,
   controle,
   children,
}: {
   titulo: string;
   controle?: ReactNode;
   children: ReactNode;
}) {
   return (
      <section className="min-w-0 rounded border border-slate-200 bg-white shadow-sm">
         <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-3.5 py-2.5 md:px-4">
            <h2 className="text-sm font-semibold text-slate-900">{titulo}</h2>
            {controle}
         </header>
         {children}
      </section>
   );
}
