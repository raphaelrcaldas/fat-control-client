import { DetailHeader } from "@/components/header/DetailHeader";
import { Skeleton } from "@/components/ui/Skeleton";

/** Espelha o `MissaoEditor`: cabeçalho com ações e as três seções. */
function SecaoSkeleton({ children }: { children: React.ReactNode }) {
   return (
      <div
         aria-hidden
         className="rounded border border-slate-200 bg-white p-3.5 shadow-sm"
      >
         <div className="mb-3 flex items-center gap-2">
            {/* A espinha não pulsa: é moldura da seção, não conteúdo. */}
            <div className="h-4 w-1 rounded-full bg-slate-200" />
            <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
         </div>
         {children}
      </div>
   );
}

export function MissaoEditorSkeleton() {
   return (
      <div className="space-y-2">
         <DetailHeader
            backHref="/cegep/gle?tab=missoes"
            backLabel="Missões"
            eyebrow="Missões"
         >
            <Skeleton className="h-8 w-9 sm:w-24" />
            <Skeleton className="h-8 w-9 sm:w-24" />
         </DetailHeader>
         <span role="status" className="sr-only">
            Carregando missão…
         </span>

         <SecaoSkeleton>
            <div className="h-[34px] animate-pulse rounded bg-slate-100" />
         </SecaoSkeleton>

         <SecaoSkeleton>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]">
               {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i}>
                     <div className="mb-1 h-3 w-20 animate-pulse rounded bg-slate-100" />
                     <div className="h-[34px] animate-pulse rounded bg-slate-100" />
                  </div>
               ))}
               <div className="flex items-end">
                  <div className="h-[34px] w-[34px] animate-pulse rounded bg-slate-100" />
               </div>
            </div>
         </SecaoSkeleton>

         <SecaoSkeleton>
            <div className="h-[34px] animate-pulse rounded bg-slate-100" />
         </SecaoSkeleton>
      </div>
   );
}
