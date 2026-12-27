import { DetailHeader } from "@/components/header/DetailHeader";
import { Skeleton } from "@/components/ui/Skeleton";

const CARTAO = "rounded border border-slate-200 bg-white p-3.5 shadow-sm";

/** Espelha o `MissaoEditor`: resumo, descrição, trechos e militares. */
export function MissaoEditorSkeleton() {
   return (
      <div role="status" className="space-y-2">
         <span className="sr-only">Carregando missão…</span>
         <DetailHeader
            backHref="/cegep/gle?tab=missoes"
            backLabel="Missões"
            eyebrow="Missões"
         >
            <Skeleton className="h-8 w-9 sm:w-24" />
            <Skeleton className="h-8 w-9 sm:w-24" />
         </DetailHeader>
         <div aria-hidden className="space-y-2">
            <div className={CARTAO}>
               <Skeleton className="h-10 w-72 max-w-full" />
            </div>
            <div className={CARTAO}>
               <Skeleton className="mb-2 h-3 w-20" />
               <Skeleton className="h-[34px]" />
            </div>
            <div className={CARTAO}>
               <Skeleton className="mb-4 h-4 w-16" />
               <div className="grid gap-2.5 lg:grid-cols-[2fr_1fr_1fr]">
                  <Skeleton className="h-[50px]" />
                  <Skeleton className="h-[50px]" />
                  <Skeleton className="h-[50px]" />
               </div>
            </div>
            <div className={CARTAO}>
               <Skeleton className="mb-4 h-4 w-20" />
               <Skeleton className="h-24" />
            </div>
         </div>
      </div>
   );
}
