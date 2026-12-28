import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";
import { Resumo } from "./Resumo";
import { SecaoCard } from "./SecaoCard";

/** A altura é a do conteúdo real: a tela não salta quando ele chega. */
const Linhas = ({ n, className }: { n: number; className: string }) => (
   <div
      className={cn(
         "grid content-between gap-x-7 px-3.5 py-3 md:px-4",
         className
      )}
   >
      {Array.from({ length: n }, (_, i) => (
         <Skeleton key={i} className="h-4" />
      ))}
   </div>
);

/** Espelha o painel enquanto os dados não chegam. */
export function Esqueleto() {
   return (
      <div role="status">
         <span className="sr-only">Carregando indicadores…</span>
         <div aria-hidden className="space-y-2">
            <Resumo />
            <SecaoCard titulo="Mês a mês">
               <Linhas n={12} className="h-79.5 md:h-106.75" />
            </SecaoCard>
            <div className="grid gap-2 xl:grid-cols-[3fr_7fr]">
               <SecaoCard titulo="Regime de voo">
                  <Linhas n={3} className="h-24" />
               </SecaoCard>
               <SecaoCard titulo="Tipo de missão">
                  <Linhas n={6} className="h-45 md:h-24 md:grid-cols-2" />
               </SecaoCard>
            </div>
            <SecaoCard titulo="Produção por aeronave">
               <Linhas n={4} className="h-50.5 md:h-40.75" />
            </SecaoCard>
         </div>
      </div>
   );
}
