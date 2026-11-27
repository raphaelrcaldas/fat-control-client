"use client";
import clsx from "clsx";
import Link from "next/link";
import { Button } from "flowbite-react";
import { FaSliders } from "react-icons/fa6";
import { HiOutlineClipboardList } from "react-icons/hi";
import { PermBased } from "@/app/(home)/hooks/usePermBased";
import { CrewQuadRes } from "services/routes/quads";
import { DragScrollProps } from "../hooks/useDragScroll";
import { CrewRow } from "./CrewRow";
import { QuadsBoardSkeleton } from "./QuadsBoardSkeleton";

interface QuadsBoardProps {
   quads: CrewQuadRes[];
   groupName: string;
   typeName: string;
   isLoading: boolean;
   isFetching: boolean;
   isError: boolean;
   /** O catálogo de tipos falhou: sem ele o quadro não sabe o que mostrar. */
   typesError: boolean;
   onRetry: () => void;
   loadingTypes: boolean;
   dragProps: DragScrollProps;
}

export function QuadsBoard({
   quads,
   groupName,
   typeName,
   isLoading,
   isFetching,
   isError,
   typesError,
   onRetry,
   loadingTypes,
   dragProps,
}: QuadsBoardProps) {
   // Erro só troca o quadro quando não há nada em tela; um refetch falho com
   // linhas já carregadas as mantém e avisa (banner abaixo).
   const erroSemDado = (isError && quads.length === 0) || typesError;
   const mostrandoLinhas =
      !isLoading && !loadingTypes && !erroSemDado && quads.length > 0;
   const totalQuads = quads.reduce((soma, item) => soma + item.quads_len, 0);

   return (
      <div
         className={clsx(
            "overflow-hidden rounded border border-slate-200 bg-white shadow transition-opacity duration-200",
            isFetching && !isLoading && "opacity-50"
         )}
      >
         {/* Subheader — identifica o grupo/tipo do quadro */}
         {/* `flex-wrap`: no celular o contador (tripulantes · quadrinhos ·
             média) não cabe ao lado do grupo/tipo e espremia os dois até
             "SO… P…". Quebrando, o contador desce para uma linha só dele e o
             nome do quadro volta a ser lido inteiro. */}
         <div className="relative flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-slate-200 bg-slate-50 py-2.5 pr-4 pl-5">
            {/* Espinha de marca — ecoa a espinha dos cards e do masthead */}
            <span
               aria-hidden
               className="bg-primary-600 absolute top-0 left-0 h-full w-1"
            />

            {loadingTypes ? (
               <div className="flex items-center gap-2">
                  <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
                  <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
               </div>
            ) : !groupName ? (
               <span aria-hidden className="text-sm font-bold text-slate-500">
                  —
               </span>
            ) : (
               <div className="flex min-w-0 items-baseline gap-2">
                  <span className="truncate text-sm font-bold tracking-wide text-slate-900 uppercase">
                     {groupName}
                  </span>
                  {typeName && (
                     <span className="truncate text-xs font-semibold tracking-wide text-slate-500 uppercase">
                        {typeName}
                     </span>
                  )}
               </div>
            )}

            {/* Quantos tripulantes a grade está comparando — o mesmo contador
                do portal. Só aparece quando há linhas: durante a carga, no erro
                e no vazio ele contaria zero e diria uma coisa falsa sobre a
                função. `ml-auto` para encostar na direita, onde o olho termina
                a varredura do cabeçalho. */}
            {/* Total e média vêm de `quads_len`, não de `quads.length`: a API
                fatia a lista de cada linha (corta o que todos já têm em comum),
                então o array em tela não é a contagem real do tripulante. */}
            {mostrandoLinhas && (
               <span className="ml-auto shrink-0 text-xs text-slate-500 tabular-nums">
                  {quads.length}{" "}
                  {quads.length === 1 ? "tripulante" : "tripulantes"}
                  <span aria-hidden className="mx-1.5 text-slate-300">
                     ·
                  </span>
                  {totalQuads} {totalQuads === 1 ? "quadrinho" : "quadrinhos"}
                  <span aria-hidden className="mx-1.5 text-slate-300">
                     ·
                  </span>
                  média{" "}
                  {(totalQuads / quads.length).toLocaleString("pt-BR", {
                     maximumFractionDigits: 1,
                  })}
               </span>
            )}
         </div>

         {/* Refetch falho com linhas em tela: fora da área rolável, para o
             aviso não sair de cena com a rolagem horizontal. */}
         {isError && !erroSemDado && !isLoading && (
            <div
               role="status"
               className="flex flex-wrap items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900"
            >
               A atualização falhou — mostrando os últimos dados.
               <button
                  type="button"
                  onClick={onRetry}
                  disabled={isFetching}
                  className="font-semibold underline underline-offset-2 disabled:opacity-50"
               >
                  Tentar novamente
               </button>
            </div>
         )}

         {/* Área rolável / arrastável dos quadrinhos (setas rolam com o foco no container) */}
         <div
            id="quad_table"
            role="region"
            aria-label="Grade de quadrinhos"
            tabIndex={0}
            className="relative flex max-h-[80%] cursor-grab flex-col gap-1 overflow-x-auto overflow-y-auto py-3 whitespace-nowrap select-none"
            {...dragProps}
         >
            {isLoading || loadingTypes ? (
               <QuadsBoardSkeleton />
            ) : erroSemDado ? (
               <ErrorBoard onRetry={onRetry} isFetching={isFetching} />
            ) : quads.length === 0 ? (
               <EmptyBoard hasTypes={Boolean(groupName)} />
            ) : (
               /* `w-max min-w-full`: dá a TODAS as linhas a largura da maior
                  delas. Sem isso, quem tem 6 quadrinhos monta uma linha de
                  ~500px, e ao rolar além disso a linha inteira sai de cena —
                  levando junto o trigrama grudado à esquerda, que existe
                  justamente para não sair. O `min-w-full` cobre o contrário:
                  com poucas colunas, a grade ainda ocupa a largura do quadro
                  em vez de encolher para um bloco estreito à esquerda. */
               <div className="flex w-max min-w-full flex-col gap-1">
                  {quads.map((item, index) => (
                     <CrewRow
                        key={item.trip.id}
                        tripQuadRes={item}
                        index={index}
                        groupName={groupName}
                        typeName={typeName}
                     />
                  ))}
               </div>
            )}
         </div>
      </div>
   );
}

function ErrorBoard({
   onRetry,
   isFetching,
}: {
   onRetry: () => void;
   isFetching: boolean;
}) {
   return (
      <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 whitespace-normal">
         <p className="text-sm font-semibold text-slate-700">
            Erro ao carregar os quadrinhos
         </p>
         <p className="text-center text-sm text-slate-500">
            Não foi possível buscar os dados. Verifique a conexão.
         </p>
         <Button
            color="light"
            size="sm"
            className="mt-1"
            onClick={onRetry}
            disabled={isFetching}
         >
            Tentar novamente
         </Button>
      </div>
   );
}

function EmptyBoard({ hasTypes }: { hasTypes: boolean }) {
   return (
      <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 whitespace-normal">
         <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
            <HiOutlineClipboardList className="h-8 w-8 text-slate-400" />
         </div>
         <p className="text-sm font-semibold text-slate-700">
            {hasTypes
               ? "Nenhum quadrinho encontrado"
               : "Nenhum quadrinho configurado"}
         </p>
         <p className="text-center text-sm text-slate-500">
            {hasTypes
               ? "Não há registros para a função e o quadrinho selecionados."
               : "Esta organização ainda não tem tipos de quadrinho para esta função."}
         </p>
         {!hasTypes && (
            <PermBased resource="ops.quadrinhos" requiredPerm="create">
               <Button
                  as={Link}
                  href="/ops/quads/gerenciar"
                  color="light"
                  size="sm"
                  className="mt-1 font-semibold"
               >
                  <FaSliders className="mr-2 h-4 w-4" />
                  Gerenciar quadrinhos
               </Button>
            </PermBased>
         )}
      </div>
   );
}
