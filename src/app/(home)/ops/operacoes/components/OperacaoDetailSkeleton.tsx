import { DetailSection, DataList } from "@/components/detalhe/DetailSection";
import { DetailHeader } from "@/components/header/DetailHeader";
import { Skeleton } from "@/components/ui/Skeleton";

/** Espelha o cabeçalho, as abas e o começo do Resumo. */
export function OperacaoDetailSkeleton() {
   return (
      <div role="status" className="space-y-2">
         <span className="sr-only">Carregando operação…</span>
         <DetailHeader
            backHref="/ops/operacoes"
            backLabel="Operações"
            subtitle={null}
         />
         <div
            aria-hidden
            className="overflow-clip rounded border border-slate-200 bg-white shadow-sm"
         >
            <div className="flex gap-6 border-b border-slate-200 px-4 py-3">
               {Array.from({ length: 4 }, (_, i) => (
                  <Skeleton key={i} className="h-4 w-14" />
               ))}
            </div>
            <DetailSection title="Dados">
               <DataList
                  loading
                  items={[
                     "Período",
                     "Cidade-sede",
                     "Documento",
                     "Aberta em",
                  ].map((label) => ({ label, value: null }))}
               />
            </DetailSection>
            <DetailSection title="Indicadores">
               <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                  {Array.from({ length: 8 }, (_, i) => (
                     <Skeleton key={i} className="h-14" />
                  ))}
               </div>
            </DetailSection>
         </div>
      </div>
   );
}
