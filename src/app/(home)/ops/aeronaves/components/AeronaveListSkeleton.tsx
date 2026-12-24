"use client";

import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeadCell,
   TableRow,
} from "flowbite-react";
import { SITUACOES } from "../schemas/aeronaveSchema";

// Larguras da barra de "Observação" variam por linha para não parecer um
// bloco maciço — padrão fixo (nunca Math.random, que causa flicker/mismatch
// de hidratação).
const OBS_WIDTHS = ["w-40", "w-52", "w-28", "w-48", "w-36", "w-56"] as const;

// Nem toda linha tem observação na tabela real; padrão fixo alternando
// presença/ausência para aproximar a variação real sem ser aleatório.
const SHOW_OBS = [true, false, true, false, true, false] as const;

interface AeronaveListSkeletonProps {
   rows?: number;
}

export function AeronaveListSkeleton({ rows = 6 }: AeronaveListSkeletonProps) {
   return (
      <div role="status">
         <span className="sr-only">Carregando aeronaves…</span>
         <div aria-hidden className="space-y-2">
            {/*
            Resumo por situação — mesma anatomia do SituacaoSummary: o card
            "Ativas" (sem espinha) + um por situação, com a espinha colorida
            (SITUACOES.accent) e o recuo `pl-1` do conteúdo. A altura das linhas é a do
            texto real:
            rótulo `text-[11px]` com line-height 1,5 = 16,5px e número
            `text-xl` = 28px (`h-7`).
         */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
               <SummaryCardSkeleton />
               {SITUACOES.map((situacao) => (
                  <SummaryCardSkeleton
                     key={situacao.value}
                     accent={situacao.accent}
                  />
               ))}
            </div>

            {/*
            Tabela desktop — skeleton montado com os MESMOS componentes
            (Table/TableHead/TableHeadCell/TableBody/TableRow/TableCell) e o
            mesmo theme override do cabeçalho que AeronaveTable.tsx usa. Isso
            acopla o skeleton à lib, mas garante padding idêntico (px-5 py-2
            em cabeçalho e corpo — vem do tema global do projeto, em
            src/app/context/theme.tsx) e deixa o
            navegador calcular a largura de cada coluna pelo auto-layout do
            <table>, igual à tabela real: uma trilha de grid com frações
            chutadas sempre ia divergir da largura que o conteúdo real impõe.

            As classes de coluna são as da tabela real: só Observação é
            elástica (`w-full max-w-0`); as demais ficam na largura do
            conteúdo (`w-px whitespace-nowrap`). Por isso cada barra tem a
            largura do conteúdo real da coluna (a maior entre o texto do
            cabeçalho e o das células) — sem elas as colunas não teriam o que
            medir e a tabela estouraria o contêiner (a tabela é mais larga que o card).
            Alturas: cabeçalho `h-4` (line-height de 16px) e a linha é ditada
            pelo chip de Situação (`h-8`), como na real.
         */}
            <div className="hidden overflow-x-auto rounded border border-slate-200 bg-white shadow-sm md:block">
               <Table
                  className="text-center"
                  theme={{
                     root: { base: "text-xs" },
                     head: {
                        cell: {
                           base: "bg-white border-b border-slate-200 px-5",
                        },
                     },
                     body: { cell: { base: "px-5" } },
                  }}
               >
                  <TableHead>
                     <TableRow>
                        <TableHeadCell>
                           <div className="mx-auto h-4 w-16.5 animate-pulse rounded bg-slate-200" />
                        </TableHeadCell>
                        <TableHeadCell>
                           <div className="mx-auto h-4 w-13 animate-pulse rounded bg-slate-200" />
                        </TableHeadCell>
                        <TableHeadCell>
                           <div className="mx-auto h-4 w-7 animate-pulse rounded bg-slate-200" />
                        </TableHeadCell>
                        <TableHeadCell>
                           <div className="mx-auto h-4 w-14.5 animate-pulse rounded bg-slate-200" />
                        </TableHeadCell>
                        <TableHeadCell className="text-left">
                           <div className="h-4 w-19 animate-pulse rounded bg-slate-200" />
                        </TableHeadCell>
                        <TableHeadCell>
                           <div className="mx-auto h-4 w-11 animate-pulse rounded bg-slate-200" />
                        </TableHeadCell>
                        <TableHeadCell>
                           <div className="mx-auto h-4 w-9.5 animate-pulse rounded bg-slate-200" />
                        </TableHeadCell>
                     </TableRow>
                  </TableHead>
                  <TableBody className="divide-y">
                     {Array.from({ length: rows }).map((_, i) => (
                        <TableRow key={i} className="bg-white">
                           {/* Matrícula — text-sm font-bold */}
                           <TableCell className="w-px whitespace-nowrap">
                              <div className="mx-auto h-4 w-9 animate-pulse rounded bg-slate-200" />
                           </TableCell>
                           {/* Projeto — modelo (semibold) + id_projeto (xs) empilhados */}
                           <TableCell className="w-px whitespace-nowrap">
                              <div className="mx-auto flex w-fit flex-col items-center gap-1">
                                 <div className="h-3.5 w-18.5 animate-pulse rounded bg-slate-200" />
                                 <div className="h-2.5 w-12 animate-pulse rounded bg-slate-100" />
                              </div>
                           </TableCell>
                           {/* Tipo — pill Aeronave/Simulador */}
                           <TableCell className="w-px whitespace-nowrap">
                              <div className="mx-auto h-5 w-18.5 animate-pulse rounded-full bg-slate-100" />
                           </TableCell>
                           {/* Situação — chip w-9; h-8 dita a altura da linha */}
                           <TableCell className="w-px whitespace-nowrap">
                              <div className="mx-auto h-8 w-9 animate-pulse rounded bg-slate-200" />
                           </TableCell>
                           {/* Observação — única coluna elástica; a barra não
                               passa da largura da célula (max-w-full) */}
                           <TableCell className="w-full max-w-0 text-left">
                              {SHOW_OBS[i % SHOW_OBS.length] ? (
                                 <div
                                    className={`h-3.5 max-w-full animate-pulse rounded bg-slate-100 ${OBS_WIDTHS[i % OBS_WIDTHS.length]}`}
                                 />
                              ) : (
                                 <div className="h-3.5 w-3 animate-pulse rounded bg-slate-100" />
                              )}
                           </TableCell>
                           {/* Status — pill Ativa/Inativa */}
                           <TableCell className="w-px whitespace-nowrap">
                              <div className="mx-auto h-5 w-14 animate-pulse rounded-full bg-slate-100" />
                           </TableCell>
                           {/* Ações — botão de editar */}
                           <TableCell className="w-px whitespace-nowrap">
                              <div className="mx-auto h-7 w-7 animate-pulse rounded bg-slate-100" />
                           </TableCell>
                        </TableRow>
                     ))}
                  </TableBody>
               </Table>
            </div>

            {/*
            Cards mobile — mesma anatomia e contagem do AeronaveCard real.
            Sem o bloco de observação: o skeleton espelha o card sem observação
            (só as duas linhas), que é o caso-base; cards com observação crescem conforme
            o dado.
         */}
            <div className="space-y-2.5 md:hidden">
               {Array.from({ length: rows }).map((_, i) => (
                  <div
                     key={i}
                     className="rounded border border-slate-200 bg-white shadow-sm"
                  >
                     <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                        <div className="flex min-w-0 items-center gap-3">
                           {/* Chip de situação — w-11, mesma largura do real */}
                           <div className="h-6 w-11 shrink-0 animate-pulse rounded bg-slate-200" />
                           <div className="min-w-0">
                              {/* Matrícula — font-mono text-base (line-height 24px) */}
                              <div className="h-6 w-24 animate-pulse rounded bg-slate-200" />
                              {/* Linha de projeto — text-xs (line-height 16px) */}
                              <div className="mt-0.5 h-4 w-32 animate-pulse rounded bg-slate-100" />
                           </div>
                        </div>
                        {/* Botão de editar */}
                        <div className="h-7 w-7 shrink-0 animate-pulse rounded bg-slate-100" />
                     </div>
                  </div>
               ))}
            </div>
         </div>
      </div>
   );
}

// Card de resumo: rótulo (16,5px) + `mt-0.5` + número (28px) = 46,5px de
// conteúdo, como o SituacaoSummary. Com `accent`, ganha a espinha colorida
// e o recuo `pl-1` do conteúdo; sem ele é o card "Ativas".
function SummaryCardSkeleton({ accent }: { accent?: string }) {
   return (
      <div className="relative flex items-center justify-between overflow-hidden rounded border border-slate-200 bg-white px-2.5 py-2 shadow-sm">
         {accent && (
            <span className={`absolute top-0 bottom-0 left-0 w-1 ${accent}`} />
         )}
         <div className={accent ? "min-w-0 pl-1" : "min-w-0"}>
            <div className="h-[16.5px] w-16 animate-pulse rounded bg-slate-100" />
            <div className="mt-0.5 h-7 w-10 animate-pulse rounded bg-slate-200" />
         </div>
         <div className="h-5 w-5 shrink-0 animate-pulse rounded bg-slate-100" />
      </div>
   );
}
