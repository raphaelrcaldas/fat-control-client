import { DetailHeader } from "@/components/header/DetailHeader";
import { Skeleton } from "@/components/ui/Skeleton";

// Espelha o layout do MissionPage (header com ações + cards de seção) para
// zero layout-shift na troca skeleton → formulário. As ações (Editar/Clonar,
// Salvar) moram no header, dentro do MissionActionBar — não há barra de rodapé.

// Alturas aproximadas de cada seção empilhada, em ordem de render: a leitura é
// só rótulo e texto; a edição (missão nova e clone) tem os campos.
const ALTURAS = [
   { leitura: "h-6", edicao: "h-16" }, // Etiquetas
   { leitura: "h-9.5", edicao: "h-24" }, // Documento
   { leitura: "h-5", edicao: "h-20" }, // Descrição
   { leitura: "h-22 md:h-9.5", edicao: "h-28" }, // Classificação
   { leitura: "h-22 md:h-9.5", edicao: "h-32" }, // Período
   { leitura: "h-5", edicao: "h-28" }, // Observações
   "pernoites", // Faixa do período + itens (ver PernoitesSkeleton)
   { leitura: "h-7.5", edicao: "h-24" }, // Militares
] as const;

interface MissionPageSkeletonProps {
   /**
    * Missão gravada aberta para leitura: o cabeçalho traz o gatilho do custo
    * (`CustoMissao`) entre o título e as ações. Missão nova e clone abrem em
    * edição, sem ele.
    */
   comCusto?: boolean;
}

export function MissionPageSkeleton({
   comCusto = false,
}: MissionPageSkeletonProps) {
   return (
      <div className="flex w-full justify-center">
         <div className="flex w-full max-w-7xl flex-col gap-2">
            <DetailHeader
               backHref="/cegep/missoes"
               backLabel="Missões"
               eyebrow="Missões"
            >
               {/* Gatilho do custo: selo + ícone no celular, selo + valor
                   compacto a partir de sm (medido em "R$ 13,4 mil"). */}
               {comCusto && <Skeleton className="h-8 w-15 sm:w-27.5" />}
               <Skeleton className="h-8 w-9 sm:w-24" />
               <Skeleton className="h-8 w-9 sm:w-24" />
            </DetailHeader>

            <span role="status" className="sr-only">
               Carregando missão…
            </span>
            {/* Seções */}
            <div aria-hidden className="space-y-2">
               {ALTURAS.map((h, i) => (
                  <div
                     key={i}
                     className="rounded border border-slate-200 bg-white p-3.5 shadow-sm"
                  >
                     <div className="mb-3 flex items-center gap-2">
                        <div className="h-3.5 w-1 rounded-full bg-slate-200" />
                        <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
                     </div>
                     {h === "pernoites" ? (
                        <PernoitesSkeleton />
                     ) : (
                        <div
                           className={`w-full animate-pulse rounded bg-slate-100 ${comCusto ? h.leitura : h.edicao}`}
                        />
                     )}
                  </div>
               ))}
            </div>
         </div>
      </div>
   );
}

// Faixa do período (cabeçalho, quadrados, linha do dia ativo e
// legenda) e dois itens da lista, nas mesmas alturas do componente real.
function PernoitesSkeleton() {
   return (
      <div className="space-y-2">
         <div className="rounded border border-slate-200 px-3 py-2">
            <div className="flex h-5 items-center justify-between">
               <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
               <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
            </div>
            <div className="mt-2 flex gap-1">
               {Array.from({ length: 6 }, (_, i) => (
                  <div
                     key={i}
                     className="size-7 animate-pulse rounded-sm bg-slate-200"
                  />
               ))}
            </div>
            <div className="mt-1 h-5 w-56 animate-pulse rounded bg-slate-100" />
            <div className="mt-1 h-4 w-40 animate-pulse rounded bg-slate-100" />
         </div>
         {Array.from({ length: 2 }, (_, i) => (
            <div
               key={i}
               className="h-10.5 animate-pulse rounded border border-slate-200 bg-slate-50"
            />
         ))}
      </div>
   );
}
