import { DetailHeader } from "@/components/header/DetailHeader";
import { Skeleton } from "@/components/ui/Skeleton";

const Bar = ({ className = "" }: { className?: string }) => (
   <div className={`animate-pulse rounded bg-slate-200 ${className}`} />
);

const FaintBar = ({ className = "" }: { className?: string }) => (
   <div className={`animate-pulse rounded bg-slate-100 ${className}`} />
);

/** Bloco "valor + rótulo" centralizado, repetido nas grades de métricas. */
function StatCell() {
   return (
      <div className="flex flex-col items-center gap-1">
         <Bar className="h-5 w-16" />
         <FaintBar className="h-3 w-12" />
      </div>
   );
}

/** Célula "valor + rótulo" em fundo suave, usada em Documentos e Classificação. */
function FieldCell() {
   return (
      <div className="flex h-14 flex-col items-center justify-center gap-1.5 rounded bg-slate-50 px-1">
         <Bar className="h-5 w-24 max-w-full" />
         <FaintBar className="h-3 w-16 max-w-full" />
      </div>
   );
}

/** Casca de uma seção (`SectionWrapper`): espinha + título e conteúdo. */
function Section({
   semRecuo = false,
   children,
}: {
   semRecuo?: boolean;
   children: React.ReactNode;
}) {
   return (
      <div
         className={`rounded border border-slate-200 bg-white shadow-sm ${semRecuo ? "" : "p-3.5"}`}
      >
         <div
            className={`mb-3 flex items-center gap-2 ${semRecuo ? "px-3 pt-3 md:px-3.5 md:pt-3.5" : ""}`}
         >
            <div className="my-px h-3.5 w-1 rounded-full bg-slate-200" />
            <Bar className="h-3.5 w-44" />
         </div>
         {children}
      </div>
   );
}

/**
 * Skeleton fiel à casca do `ComissPage`: mesma coluna centralizada
 * (`max-w-7xl`), mesmas seções (`SectionWrapper`) e dimensões, para zero
 * layout-shift quando o detalhe do comissionamento carrega.
 */
export function ComissPageSkeleton() {
   return (
      <div className="flex w-full justify-center">
         <div className="flex w-full max-w-7xl flex-col gap-2">
            <DetailHeader backHref="/cegep/comiss" backLabel="Comissionamentos">
               <Skeleton className="h-8 w-9 sm:w-24" />
               <Skeleton className="h-8 w-9 sm:w-24" />
               <Skeleton className="h-8 w-9 sm:w-20" />
            </DetailHeader>

            <span role="status" className="sr-only">
               Carregando comissionamento…
            </span>
            <div aria-hidden className="flex flex-col gap-2">
               {/* Identidade do militar — insígnia, nome e chips */}
               <div className="flex items-center justify-between gap-3 rounded border border-l-4 border-slate-200 border-l-slate-200 bg-white px-3.5 py-2.5 shadow-sm">
                  <Bar className="h-7 w-10 shrink-0 sm:w-11" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                     <Bar className="h-5 w-48 max-w-full" />
                     <FaintBar className="h-3.5 w-20 max-w-full sm:w-64" />
                  </div>
                  <div className="flex shrink-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
                     <Bar className="h-5 w-22" />
                     <Bar className="h-4 w-11 max-sm:mx-auto" />
                  </div>
               </div>

               {/* Documentos de Referência */}
               <Section>
                  <div className="grid grid-cols-2 gap-2 min-[22.5rem]:grid-cols-3 sm:gap-3">
                     <FieldCell />
                     <FieldCell />
                     <FieldCell />
                  </div>
               </Section>

               {/* Datas e Valores */}
               <Section>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                     {Array.from({ length: 2 }).map((_, i) => (
                        <div key={i} className="rounded bg-slate-50 p-3">
                           <Bar className="mb-3 h-4 w-24" />
                           <div className="grid grid-cols-[1fr_1fr_auto] gap-2 sm:grid-cols-3 sm:gap-4">
                              <StatCell />
                              <StatCell />
                              <StatCell />
                           </div>
                        </div>
                     ))}
                  </div>
               </Section>

               {/* Classificação */}
               <Section>
                  <div className="grid grid-cols-2 gap-2 min-[22.5rem]:grid-cols-3 sm:gap-3">
                     <FieldCell />
                     <FieldCell />
                     <FieldCell />
                  </div>
               </Section>

               {/* Métricas */}
               <Section>
                  <div className="space-y-3">
                     <div className="grid grid-cols-3 gap-2 sm:gap-4">
                        <StatCell />
                        <StatCell />
                        <StatCell />
                     </div>
                     <div className="space-y-2">
                        <div className="flex justify-between">
                           <FaintBar className="h-4 w-20" />
                           <Bar className="h-4 w-10" />
                        </div>
                        <Bar className="h-4 w-full" />
                     </div>
                  </div>
               </Section>

               {/* Missões Relacionadas */}
               <Section semRecuo>
                  <div className="divide-y divide-slate-200 border-t border-slate-200">
                     <div className="hidden h-8 bg-gray-50 md:block" />
                     {Array.from({ length: 3 }).map((_, i) => (
                        <div
                           key={i}
                           className="flex flex-col gap-1 px-3 py-2.5 md:flex-row md:items-center md:gap-4 md:px-3.5"
                        >
                           <Bar className="h-4 w-16 shrink-0" />
                           <FaintBar className="h-4 w-full md:flex-1" />
                           <Bar className="hidden h-4 w-40 md:block" />
                           <Bar className="hidden h-4 w-20 md:block" />
                        </div>
                     ))}
                  </div>
               </Section>
            </div>
         </div>
      </div>
   );
}
