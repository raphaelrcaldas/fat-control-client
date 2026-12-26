import type { ReactNode } from "react";
import Link from "next/link";
import { HiChevronRight } from "react-icons/hi";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

const LINHA = "flex items-center gap-2.5 px-3.5 py-2";
const ALVO =
   "focus-visible:outline-primary-600 outline-none focus-visible:outline-[2px] focus-visible:-outline-offset-2 focus-visible:[outline-style:solid] active:bg-slate-50";

/** Linha de militar no celular: o nome é o primeiro dado e a linha inteira é o
 *  alvo de toque. `children` é o que a tela mostra à direita. */
export function MilitarCard({
   militar,
   href,
   children,
}: {
   militar: {
      posto: { short: string };
      nome_guerra: string;
      nome_completo?: string | null;
   };
   href: string | null;
   children: ReactNode;
}) {
   const content = (
      <>
         <span className="w-8 shrink-0 text-xs font-bold text-slate-600 uppercase">
            {militar.posto.short}
         </span>
         <span className="min-w-0 flex-1">
            <span
               className="block truncate text-sm font-semibold text-slate-800 capitalize"
               title={militar.nome_guerra.toUpperCase()}
            >
               {militar.nome_guerra}
            </span>
            <span
               className="block truncate text-xs leading-5 text-slate-500 capitalize"
               title={militar.nome_completo ?? undefined}
            >
               {militar.nome_completo}
            </span>
         </span>
         {children}
         <HiChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
      </>
   );

   if (!href) return <div className={LINHA}>{content}</div>;
   return (
      <Link href={href} className={`${LINHA} ${ALVO}`}>
         {content}
      </Link>
   );
}

/** Militar com os documentos dele, no celular: nome numa linha, documentos
 *  (`children`) embaixo, e a linha inteira abre a janela. */
export function MilitarDocsCard({
   pg,
   nome,
   lado,
   onOpen,
   children,
}: {
   pg: string;
   nome: string;
   /** À direita do nome. */
   lado?: ReactNode;
   onOpen: () => void;
   children: ReactNode;
}) {
   return (
      <button
         type="button"
         aria-haspopup="dialog"
         onClick={onOpen}
         className={`flex w-full items-center gap-2 px-3.5 py-2 text-left ${ALVO}`}
      >
         <span className="min-w-0 flex-1 space-y-0.5 text-xs">
            <span className="flex items-center gap-1.5">
               <span className="w-6 shrink-0 font-bold text-slate-600 uppercase">
                  {pg}
               </span>
               <span
                  className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800 capitalize"
                  title={nome.toUpperCase()}
               >
                  {nome}
               </span>
               {lado}
            </span>
            {children}
         </span>
         <HiChevronRight
            aria-hidden
            className="size-4 shrink-0 text-slate-400"
         />
      </button>
   );
}

export function MilitarDocsCardSkeleton({ linhas = 3 }: { linhas?: number }) {
   return (
      <div className="flex items-center gap-2 px-3.5 py-2">
         {/* 22 + 16 + 16 de texto e 2 + 2 de espaço, como a linha real. */}
         <div
            className={cn(
               "flex flex-1 flex-col justify-between py-1",
               linhas === 3 ? "h-[58px]" : "h-10"
            )}
         >
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-3 w-56" />
            {linhas === 3 && <Skeleton className="h-3 w-52" />}
         </div>
         <Skeleton className="size-4" />
      </div>
   );
}

export function MilitarCardSkeleton() {
   return (
      <div className={LINHA}>
         <Skeleton className="h-3 w-8 shrink-0" />
         <div className="flex h-10 min-w-0 flex-1 flex-col justify-center gap-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-32" />
         </div>
         <Skeleton className="h-5 w-16 shrink-0" />
         <Skeleton className="size-4 shrink-0" />
      </div>
   );
}
