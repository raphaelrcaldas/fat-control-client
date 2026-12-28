"use client";

import { Suspense, useMemo } from "react";
import { MdEventAvailable } from "react-icons/md";
import { PageHeader } from "@/components/header/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useEscala } from "@/hooks/queries/useEscala";
import { cn } from "@/lib/utils";
import { EscalaFilters } from "./components/EscalaFilters";
import { EsqueletoFuncao, FuncaoEscala } from "./components/FuncaoEscala";
import { useEscalaFilters } from "./hooks/useEscalaFilters";
import { montarEscala } from "./utils/buildEscala";

const GRADE =
   "grid grid-cols-[repeat(auto-fill,minmax(min(15.5rem,100%),1fr))] items-start gap-2";

function EscalaView() {
   const escala = useEscalaFilters();
   const { tipo_quad_id, funcs, ...resto } = escala.filtros;
   const completo = tipo_quad_id !== null && funcs.length > 0;

   const { data, isFetching, error, refetch } = useEscala(
      completo && escala.pronto ? { ...resto, tipo_quad_id, funcs } : undefined
   );
   const secoes = useMemo(() => data && montarEscala(data), [data]);

   const resultado = () => {
      if (!completo) {
         return (
            <EmptyState
               icon={MdEventAvailable}
               title="Escolha o quadrinho e as funções"
               description="A lista mostra quem está disponível no período, na ordem de prioridade."
            />
         );
      }
      if (!secoes) {
         return error ? (
            <ErrorState
               title="Não foi possível gerar a escala"
               error={error}
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : (
            <div role="status">
               <span className="sr-only">Carregando escala</span>
               <div aria-hidden className={GRADE}>
                  {funcs.map((func) => (
                     <EsqueletoFuncao key={func} func={func} />
                  ))}
               </div>
            </div>
         );
      }
      return (
         <>
            {error && (
               <StaleNotice
                  message="Não foi possível atualizar a escala"
                  onRetry={refetch}
                  retrying={isFetching}
               />
            )}
            <div
               className={cn(
                  GRADE,
                  "transition-opacity",
                  isFetching && "opacity-50"
               )}
            >
               {secoes.map((secao) => (
                  <FuncaoEscala
                     key={secao.func}
                     secao={secao}
                     sort={data.sort}
                     ano={data.date_end.slice(0, 4)}
                  />
               ))}
            </div>
         </>
      );
   };

   return (
      <div className="space-y-2">
         <PageHeader
            icon={MdEventAvailable}
            section="Gestão Operacional"
            title="Escala"
         />
         <EscalaFilters {...escala} />
         {resultado()}
      </div>
   );
}

export default function EscalaPage() {
   return (
      <Suspense fallback={null}>
         <EscalaView />
      </Suspense>
   );
}
