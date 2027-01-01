"use client";

import { HiOutlineSearch, HiOutlineUserGroup } from "react-icons/hi";

import { ChipFiltro } from "@/components/lista/ChipFiltro";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import {
   corOper,
   getOperSigla,
   TODOS_NIVEIS_OPER,
} from "@/constants/tripulantes/operacionalidade";
import { useFuncoes } from "@/hooks/queries/useFuncoes";
import { cn } from "@/lib/utils";
import type { FuncaoPosicao } from "services/routes/funcs";
import type {
   SeboFuncao,
   SeboFuncaoRow,
   SeboRow,
} from "services/routes/ops/operacoes";
import { minutesToTime } from "utils/dateHandler";
import { contar } from "utils/plural";
import { compareByAntiguidade } from "utils/sortByAntiguidade";
import { RODAPE } from "./operacaoUi";

const ETIQUETA = "inline-block rounded px-2 py-0.5 font-bold";
/** Cada tabela no seu quadro, separadas. */
const QUADRO =
   "min-w-0 overflow-hidden border-slate-200 bg-white max-sm:border-y max-sm:first:border-t-0 max-sm:last:border-b-0 sm:rounded sm:border";
const TITULO = "px-2 py-2 text-xs font-semibold text-slate-900";
const TABELA =
   "table-fixed text-center text-slate-700 tabular-nums [--cell-px:--spacing(2)]";
/** Altura fixa: as linhas das duas tabelas ficam alinhadas. */
const LINHA = "h-9 hover:bg-gray-50 [&>td]:py-0";
/** Colunas de dados, todas da mesma largura. */
const COLUNA = "w-14 sm:w-20 lg:max-xl:w-14";
/** Com cinco posições ou mais, `COLUNA` não deixaria espaço para o nome. */
const COLUNA_ESTREITA = "w-11 sm:w-14 lg:max-2xl:w-11";

const Militar = ({
   militar: m,
}: {
   militar: Pick<SeboRow, "p_g" | "nome_guerra">;
}) => (
   <>
      <TableCell className="text-left font-semibold uppercase">
         {m.p_g}
      </TableCell>
      <TableCell
         className="truncate text-left font-semibold text-slate-900 capitalize"
         title={m.nome_guerra.toUpperCase()}
      >
         {m.nome_guerra}
      </TableCell>
   </>
);

/** `comFuncao`: lista que mistura funções (o recorte do Resumo); a função
 *  entra no lugar da operacionalidade. */
export function SeboTabela({
   rows,
   comFuncao = false,
}: {
   rows: SeboRow[];
   comFuncao?: boolean;
}) {
   const catalogo = useFuncoes();
   const titulos = [comFuncao ? "Func" : "OP", "Etapas", "Horas"];

   return (
      <Table className={TABELA}>
         <TableHeader>
            <TableRow>
               <TableHead className="w-11 text-left">PG</TableHead>
               <TableHead className="text-left">Nome</TableHead>
               {titulos.map((titulo) => (
                  <TableHead key={titulo} className={COLUNA}>
                     {titulo}
                  </TableHead>
               ))}
            </TableRow>
         </TableHeader>
         <TableBody>
            {rows.map((s) => (
               <TableRow key={s.trip_id} className={LINHA}>
                  <Militar militar={s} />
                  {comFuncao ? (
                     <TableCell
                        className={cn(
                           "font-bold uppercase",
                           catalogo.colors(s.func).text
                        )}
                     >
                        {s.func}
                     </TableCell>
                  ) : (
                     <TableCell>
                        <span className={cn(ETIQUETA, corOper(s.oper))}>
                           {getOperSigla(s.oper, s.func === "pil")}
                        </span>
                     </TableCell>
                  )}
                  <TableCell>{s.etapas}</TableCell>
                  <TableCell className="font-bold text-slate-900">
                     {minutesToTime(s.horas)}
                  </TableCell>
               </TableRow>
            ))}
         </TableBody>
      </Table>
   );
}

/** Horas de cada militar por posição a bordo, do mais antigo ao mais moderno. */
function PosicoesTabela({
   rows,
   posicoes,
}: {
   rows: SeboFuncaoRow[];
   posicoes: FuncaoPosicao[];
}) {
   // Só as posições voadas, na ordem do catálogo; a que saiu dele fica no fim.
   const ordem = (cod: string) => {
      const i = posicoes.findIndex((p) => p.cod === cod);
      return i < 0 ? posicoes.length : i;
   };
   const colunas = Array.from(
      new Set(rows.flatMap((s) => Object.keys(s.posicoes)))
   ).sort((a, b) => ordem(a) - ordem(b));

   return (
      <Table className={TABELA}>
         <TableHeader>
            <TableRow>
               <TableHead className="w-11 text-left">PG</TableHead>
               <TableHead className="text-left">Nome</TableHead>
               {colunas.map((cod) => (
                  <TableHead
                     key={cod}
                     className={
                        colunas.length > 4
                           ? cn(COLUNA_ESTREITA, "px-1")
                           : COLUNA
                     }
                     title={posicoes.find((p) => p.cod === cod)?.nome}
                  >
                     {cod}
                  </TableHead>
               ))}
            </TableRow>
         </TableHeader>
         <TableBody>
            {[...rows].sort(compareByAntiguidade).map((s) => (
               <TableRow key={s.trip_id} className={LINHA}>
                  <Militar militar={s} />
                  {colunas.map((cod) => (
                     <TableCell key={cod} className="px-1">
                        {s.posicoes[cod] ? (
                           minutesToTime(s.posicoes[cod])
                        ) : (
                           <span className="text-slate-400">–</span>
                        )}
                     </TableCell>
                  ))}
               </TableRow>
            ))}
         </TableBody>
      </Table>
   );
}

export interface FiltrosSebo {
   /** Vazia: a primeira função da operação. */
   func: string;
   /** Operacionalidades desligadas. */
   opersFora: string[];
}

export function SeboAba({
   sebo,
   filtros,
   onFiltros,
}: {
   sebo: SeboFuncao[];
   filtros: FiltrosSebo;
   onFiltros: (filtros: FiltrosSebo) => void;
}) {
   const catalogo = useFuncoes();

   if (sebo.length === 0)
      return (
         <EmptyState
            embedded
            icon={HiOutlineUserGroup}
            title="Nenhuma tripulação registrada"
            description="O pau de sebo vem das etapas associadas."
         />
      );

   // Sem a ordem do catálogo, a função aberta trocaria quando ele chegasse.
   if (catalogo.isLoading)
      return (
         <div role="status" className="space-y-3 p-3">
            <span className="sr-only">Carregando o pau de sebo…</span>
            <div aria-hidden className="space-y-3">
               <Skeleton className="h-8.5 w-64" />
               <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
                  <Skeleton className="h-90" />
                  <Skeleton className="h-90" />
               </div>
            </div>
         </div>
      );

   // As funções vêm do dado; a ordem, do catálogo da organização.
   const funcoes = sebo
      .map((s) => s.func)
      .sort((a, b) => catalogo.ordem(a) - catalogo.ordem(b));
   // A função pode sumir depois de gravar: sem ela, volta à primeira.
   const func = funcoes.includes(filtros.func) ? filtros.func : funcoes[0];
   const daFuncao = sebo.find((s) => s.func === func).militares;
   const { opersFora } = filtros;
   const rows = daFuncao.filter((s) => !opersFora.includes(s.oper));
   const opers = TODOS_NIVEIS_OPER.filter((oper) =>
      daFuncao.some((s) => s.oper === oper)
   );

   return (
      <>
         <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 px-3 py-2.5">
            {/* Escolha única: radios com a cara dos botões ao lado. */}
            <fieldset className="flex min-w-0 flex-wrap gap-1">
               <legend className="sr-only">Função</legend>
               {funcoes.map((f) => (
                  <label
                     key={f}
                     title={catalogo.label(f)}
                     className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "has-[:focus-visible]:outline-primary-600 h-[34px] min-w-9 cursor-pointer px-2 font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2",
                        f === func ? catalogo.colors(f).chip : "text-slate-600"
                     )}
                  >
                     <input
                        type="radio"
                        name="sebo-funcao"
                        className="sr-only"
                        checked={f === func}
                        onChange={() => onFiltros({ ...filtros, func: f })}
                     />
                     {f.toUpperCase()}
                  </label>
               ))}
            </fieldset>
            <div
               role="group"
               aria-label="Operacionalidade"
               className="flex flex-wrap gap-1"
            >
               {opers.map((oper) => {
                  const ativo = !opersFora.includes(oper);
                  return (
                     <ChipFiltro
                        key={oper}
                        ativo={ativo}
                        cor={corOper(oper)}
                        onClick={() =>
                           onFiltros({
                              ...filtros,
                              opersFora: ativo
                                 ? [...opersFora, oper]
                                 : opersFora.filter((o) => o !== oper),
                           })
                        }
                     >
                        {getOperSigla(oper, func === "pil")}
                     </ChipFiltro>
                  );
               })}
            </div>
         </div>
         {rows.length === 0 ? (
            <EmptyState
               embedded
               icon={HiOutlineSearch}
               title="Nenhuma operacionalidade selecionada"
               description="Marque ao menos uma para listar os tripulantes."
            />
         ) : (
            // No celular, sem margem lateral: uma faixa separa as duas.
            <div className="grid items-start gap-3 bg-slate-100 sm:bg-white sm:p-3 lg:grid-cols-2 lg:gap-4">
               <section className={QUADRO} aria-labelledby="sebo-horas">
                  <h3 id="sebo-horas" className={TITULO}>
                     Por horas voadas
                  </h3>
                  <SeboTabela rows={rows.map((s) => ({ ...s, func }))} />
                  <div className={RODAPE}>
                     <span>
                        {contar(rows.length, ["tripulante", "tripulantes"])}
                     </span>
                     <span>
                        Total{" "}
                        <b className="text-slate-900">
                           {minutesToTime(
                              rows.reduce((soma, s) => soma + s.horas, 0)
                           )}
                        </b>
                     </span>
                  </div>
               </section>
               <section className={QUADRO} aria-labelledby="sebo-posicoes">
                  <h3 id="sebo-posicoes" className={TITULO}>
                     Por função a bordo
                  </h3>
                  <PosicoesTabela
                     rows={rows}
                     posicoes={catalogo.posicoes(func)}
                  />
               </section>
            </div>
         )}
      </>
   );
}
