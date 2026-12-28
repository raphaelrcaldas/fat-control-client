"use client";

import { useState } from "react";
import { TbChartLine } from "react-icons/tb";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useEsfAerHistorico } from "@/hooks/queries/useEsfAer";
import { cn } from "@/lib/utils";
import type { EsfAerHistorico } from "services/routes/estatistica/esfAer";
import { Extrato } from "./components/Extrato";
import { Grafico } from "./components/Grafico";
import { HistoricoHeader } from "./components/HistoricoHeader";
import { HistoricoSkeleton } from "./components/HistoricoSkeleton";
import { Lista } from "./components/Lista";
import { useHistoricoFilters } from "./hooks/useHistoricoFilters";
import {
   COR_TOTAL,
   CORES_ESFORCO,
   corDoGrupo,
   datasDoHistorico,
   montarSerie,
} from "./utils";

/** A seleção vive aqui: a `key` pelo ano dos dados a zera na troca de ano. */
function Painel({
   historico,
   bloqueado,
   busca,
   onBusca,
   onLimparBusca,
}: {
   historico: EsfAerHistorico;
   bloqueado: boolean;
   busca: string;
   onBusca: (valor: string) => void;
   onLimparBusca: () => void;
}) {
   const [total, setTotal] = useState(true);
   const [gruposLigados, setGruposLigados] = useState(new Set<string>());
   const [marcados, setMarcados] = useState(new Map<number, string>());

   const { programas, ano_ref } = historico;
   const grupos = [...new Set(programas.map((p) => p.grupo))];
   const escolhidos = programas.filter((p) => marcados.has(p.esfaer_id));
   const datas = datasDoHistorico(historico);

   const series = [
      ...(total
         ? [
              montarSerie(
                 { chave: "total", nome: "Total", cor: COR_TOTAL },
                 [historico.total.timeline],
                 datas
              ),
           ]
         : []),
      ...grupos
         .filter((g) => gruposLigados.has(g))
         .map((g) =>
            montarSerie(
               {
                  chave: g,
                  nome: g,
                  cor: corDoGrupo(g),
                  tracejada: true,
               },
               programas.filter((p) => p.grupo === g).map((p) => p.timeline),
               datas
            )
         ),
      ...escolhidos.map((p) =>
         montarSerie(
            {
               chave: String(p.esfaer_id),
               nome: p.nome,
               cor: marcados.get(p.esfaer_id),
            },
            [p.timeline],
            datas
         )
      ),
   ];

   const marcar = (id: number) =>
      setMarcados((atual) => {
         const novo = new Map(atual);
         if (!novo.delete(id)) {
            // A 1ª cor livre: a de quem já está marcado não muda.
            const usadas = new Set(novo.values());
            novo.set(
               id,
               CORES_ESFORCO.find((cor) => !usadas.has(cor)) ??
                  CORES_ESFORCO[novo.size % CORES_ESFORCO.length]
            );
         }
         return novo;
      });

   const limpar =
      !total || gruposLigados.size || marcados.size
         ? () => {
              setTotal(true);
              setGruposLigados(new Set());
              setMarcados(new Map());
           }
         : undefined;

   return (
      <div className="mx-auto grid max-w-264 gap-2 lg:grid-cols-[minmax(0,1fr)_300px] lg:grid-rows-[auto_1fr] lg:items-start">
         <Grafico
            ano={ano_ref}
            datas={datas}
            series={series}
            total={total}
            onTotal={() => setTotal(!total)}
            grupos={grupos}
            gruposLigados={gruposLigados}
            onGrupo={(grupo) =>
               setGruposLigados((atual) => {
                  const novo = new Set(atual);
                  if (!novo.delete(grupo)) novo.add(grupo);
                  return novo;
               })
            }
            onLimpar={limpar}
         />
         <Lista
            programas={programas}
            grupos={grupos}
            marcados={marcados}
            onMarcar={marcar}
            onLimpar={limpar}
            bloqueada={bloqueado}
            busca={busca}
            onBusca={onBusca}
            onLimparBusca={onLimparBusca}
         />
         <Extrato ano={ano_ref} programas={escolhidos} marcados={marcados} />
      </div>
   );
}

export default function HistoricoEsfAerPage() {
   const { anoRef, query, setAnoRef, setQuery, clearQuery } =
      useHistoricoFilters();
   const {
      data,
      isLoading,
      isFetching,
      isPlaceholderData,
      isError,
      error,
      refetch,
   } = useEsfAerHistorico(anoRef);
   const vazio = !data?.programas.length;

   return (
      <div className="space-y-2">
         <HistoricoHeader anoRef={anoRef} onAnoRefChange={setAnoRef} />

         {/* Vazio de outro ano não diz nada sobre o pedido: ainda carregando. */}
         {isLoading || (isPlaceholderData && vazio) ? (
            <HistoricoSkeleton />
         ) : isError && !data ? (
            <ErrorState
               title={`Não foi possível carregar o histórico de ${anoRef}`}
               error={error}
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : (
            <>
               {isError && (
                  <StaleNotice
                     message="Não foi possível atualizar o histórico"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               )}
               <div
                  aria-busy={isFetching}
                  className={cn(
                     "transition-opacity",
                     isFetching && "opacity-50"
                  )}
               >
                  {vazio ? (
                     <EmptyState
                        icon={TbChartLine}
                        title={`Nenhum histórico de esforço aéreo para ${anoRef}`}
                        description="Nenhum programa teve horas alocadas neste ano de referência."
                     />
                  ) : (
                     <Painel
                        key={data.ano_ref}
                        historico={data}
                        bloqueado={isPlaceholderData}
                        busca={query}
                        onBusca={setQuery}
                        onLimparBusca={clearQuery}
                     />
                  )}
               </div>
            </>
         )}
      </div>
   );
}
