import type { ComponentType, ReactNode } from "react";
import type { IconType } from "react-icons";
import type { UseQueryResult } from "@tanstack/react-query";
import { PageHeader } from "@/components/header/PageHeader";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { cn } from "@/lib/utils";
import { contar } from "utils/plural";
import { FiltrosMilitares } from "./FiltrosMilitares";
import {
   listarValidades,
   type ConfigLista,
   type Opcoes,
} from "./listaValidades";
import { MilitarDocsCardSkeleton } from "./MilitarCard";
import {
   MilitaresTable,
   type Coluna,
   type SelecaoLista,
} from "./MilitaresTable";
import { OffPageNotice } from "./MilitarRow";
import { ResumoValidade } from "./ResumoValidade";
import type { FiltrosMilitaresApi } from "./useFiltrosMilitares";

/**
 * O que a tela mostra da consulta. `pronto` segura o esqueleto por algo além
 * dela: o aviso de órfãos entra acima do resumo e, se chegasse depois,
 * empurraria a lista já na tela.
 */
export function verLista<T, D extends string, O extends Opcoes>(
   config: ConfigLista<T, D, O>,
   consulta: UseQueryResult<T[]>,
   { busca, escolhas, ordem }: FiltrosMilitaresApi<D, O>,
   { pronto, filtro }: { pronto: boolean; filtro?: (item: T) => boolean }
) {
   const { data, isLoading, isPlaceholderData } = consulta;
   const abrindo = isLoading || !pronto;
   // Vazio da consulta anterior não responde à nova: segue como carregando.
   const semContagem = abrindo || (isPlaceholderData && data?.length === 0);
   const { lista, contagens } = listarValidades(
      semContagem ? undefined : data,
      { busca, validade: escolhas.validade, ordem },
      config,
      filtro
   );
   return {
      consulta,
      abrindo,
      semContagem,
      carregando: semContagem || (isPlaceholderData && lista.length === 0),
      lista,
      contagens,
   };
}

/**
 * Página de uma lista de militares: total no cabeçalho, resumo por validade (se
 * houver documentos que vencem), filtros e a lista, em linhas no celular e em
 * tabela a partir de `md`. Referência: `aeromedica/cartoes-saude`.
 */
export function ListaMilitares<T, D extends string, O extends Opcoes>({
   config,
   icon,
   section,
   title,
   nome,
   termo = ["militar", "militares"],
   postos,
   vista: { consulta, abrindo, semContagem, carregando, lista, contagens },
   filtros,
   detalhe,
   colunas,
   Card,
   linhasDoCard,
   selecao,
   onOpen,
   acao,
   aviso,
   className,
   children,
}: {
   config: ConfigLista<T, D, O>;
   icon: IconType;
   section: string;
   title: string;
   /** Do que é a lista, com artigo: "os passaportes". */
   nome: string;
   termo?: [string, string];
   /** Postos oferecidos no filtro; sem ela, todos. */
   postos?: string[];
   vista: ReturnType<typeof verLista<T, D, O>>;
   filtros: FiltrosMilitaresApi<D, O>;
   /** Texto do resumo para quantos militares têm a data. */
   detalhe?: (comData: number) => string;
   colunas: Coluna<T, D>[];
   /** Linha no celular. */
   Card: ComponentType<{ item: T; onOpen: () => void }>;
   linhasDoCard?: number;
   selecao?: SelecaoLista<T>;
   onOpen: (item: T) => void;
   /** Botão do cabeçalho; no celular, toma o lugar do total. */
   acao?: ReactNode;
   /** Acima do resumo. */
   aviso?: ReactNode;
   className?: string;
   children: ReactNode;
}) {
   const { data, isFetching, isError, error, refetch } = consulta;
   // Lista vazia carregada também é dado; sem dado não há o que contar.
   const semDados = isError && !data;
   const tabela = (linhas?: T[]) => (
      <MilitaresTable
         lista={linhas}
         colunas={colunas}
         militar={config.militar}
         selecao={selecao}
         ordem={filtros.ordem}
         onSort={filtros.ordenar}
         onOpen={onOpen}
      />
   );

   return (
      <div className={cn("flex flex-col gap-2", className)}>
         <PageHeader icon={icon} section={section} title={title}>
            {!semContagem && data && (
               <span
                  className={cn(
                     "text-right text-xs text-slate-600 max-sm:max-w-20",
                     acao && "max-sm:hidden"
                  )}
               >
                  {lista.length < data.length && `${lista.length} de `}
                  {contar(data.length, termo)}
               </span>
            )}
            {acao}
         </PageHeader>

         {!abrindo && aviso}

         {!semDados && config.docs.length > 0 && (
            <div
               className={cn(
                  "transition-opacity",
                  !semContagem && isFetching && "opacity-50"
               )}
            >
               <ResumoValidade
                  docs={config.docs}
                  contagens={contagens}
                  detalhe={detalhe}
                  recorte={filtros.escolhas.validade}
                  onChange={(validade) => filtros.escolher({ validade })}
               />
            </div>
         )}

         <div className="relative overflow-clip rounded border border-slate-200 bg-white shadow-sm">
            {/* Sempre montado: região criada já com texto não é anunciada. */}
            <p role="status" className="sr-only">
               {filtros.filtrado &&
                  !carregando &&
                  !isFetching &&
                  data &&
                  `Exibindo ${lista.length} de ${contar(data.length, termo)}`}
            </p>
            <FiltrosMilitares
               docs={config.docs}
               opcoes={config.opcoes}
               funcao={config.funcao}
               busca={config.busca}
               postos={postos}
               filtros={filtros}
               resultado={
                  isError || isFetching
                     ? `Ver ${termo[1]}`
                     : `Ver ${contar(lista.length, termo)}`
               }
            />

            {selecao && (
               <OffPageNotice
                  quantidade={carregando ? 0 : selecao.foraDaPagina}
                  fora="do filtro atual"
                  className="hidden md:block"
               />
            )}

            {carregando ? (
               <div role="status">
                  <span className="sr-only">Carregando {nome}…</span>
                  <div inert>
                     <ul className="divide-y divide-slate-100 md:hidden">
                        {Array.from({ length: 10 }, (_, i) => (
                           <li key={i}>
                              <MilitarDocsCardSkeleton linhas={linhasDoCard} />
                           </li>
                        ))}
                     </ul>
                     <div className="hidden md:block">{tabela()}</div>
                  </div>
               </div>
            ) : semDados ? (
               <ErrorState
                  embedded
                  title={`Não foi possível carregar ${nome}`}
                  error={error}
                  onRetry={refetch}
                  retrying={isFetching}
               />
            ) : (
               <>
                  {isError && (
                     <StaleNotice
                        className="m-2"
                        onRetry={refetch}
                        retrying={isFetching}
                     />
                  )}
                  <div
                     className={cn(
                        "transition-opacity",
                        isFetching && "pointer-events-none opacity-50"
                     )}
                  >
                     {lista.length === 0 ? (
                        <EmptyState
                           embedded
                           icon={icon}
                           titleAs="h2"
                           title="Nenhum militar encontrado"
                           description={
                              filtros.filtrado || filtros.filtradoNaUrl
                                 ? "Nenhum resultado com os filtros aplicados."
                                 : undefined
                           }
                           action={
                              filtros.filtrado && (
                                 <Button
                                    variant="outline"
                                    size="xs"
                                    onClick={filtros.limpar}
                                 >
                                    Limpar filtros
                                 </Button>
                              )
                           }
                        />
                     ) : (
                        <>
                           <ul className="divide-y divide-slate-100 md:hidden">
                              {lista.map((item) => (
                                 <li key={config.militar(item).id}>
                                    <Card
                                       item={item}
                                       onOpen={() => onOpen(item)}
                                    />
                                 </li>
                              ))}
                           </ul>
                           <div className="hidden md:block">
                              {tabela(lista)}
                           </div>
                        </>
                     )}
                  </div>
               </>
            )}
         </div>

         {children}
      </div>
   );
}
