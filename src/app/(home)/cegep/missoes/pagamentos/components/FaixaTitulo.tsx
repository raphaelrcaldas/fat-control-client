"use client";

import { useRef } from "react";
import clsx from "clsx";
import { HiX } from "react-icons/hi";
import { Checkbox } from "@/components/ui/checkbox";
import { NativeSelect } from "@/components/ui/native-select";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { realCurrency, umaCasa } from "utils/financeiro";
import { plural } from "utils/plural";
import { ITENS_POR_PAGINA } from "../hooks/usePagamentosFilters";
import { travaDaCaixa } from "./travaDaCaixa";
import type { usePagamentosSelection } from "../hooks/usePagamentosSelection";

type Props = {
   selecao: ReturnType<typeof usePagamentosSelection>;
   total: number;
   /** A lista em tela ainda é a da consulta anterior: não aceita marcação. */
   bloqueado: boolean;
   currentPage: number;
   itemsPerPage: number;
   onItemsPerPageChange: (valor: number) => void;
};

type Totais = {
   quantidade: number;
   valorSoma: number;
   diariasSoma: number;
};

const LINHA_DA_SOMA =
   "flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums sm:gap-x-3 md:gap-y-0";

function Soma({ quantidade, valorSoma, diariasSoma }: Totais) {
   return (
      <>
         <span className="text-slate-700">
            <strong className="font-semibold text-slate-900">
               {quantidade}{" "}
               {plural(quantidade, ["selecionado", "selecionados"])}
            </strong>{" "}
            <span className="max-lg:sr-only">nesta página</span>
         </span>
         <span className="font-bold text-emerald-700">
            {realCurrency(valorSoma)}
         </span>
         <span className="font-medium text-slate-700">
            {umaCasa(diariasSoma)} {plural(diariasSoma, ["diária", "diárias"])}
         </span>
      </>
   );
}

/**
 * Título da lista, com o "todos" e a soma do que está marcado. Gruda no topo da
 * área que rola (o recuo negativo cobre o do `<main>`).
 */
export function FaixaTitulo({
   selecao,
   total,
   bloqueado,
   currentPage,
   itemsPerPage,
   onItemsPerPageChange,
}: Props) {
   const { quantidade, todos, parcial, maximo } = selecao;
   const caixaRef = useRef<HTMLLabelElement>(null);
   // A escolha aparece na hora e acompanha a URL quando ela muda por fora.
   const [porPagina, escolherPorPagina] = useEscolhaDaUrl(
      itemsPerPage,
      onItemsPerPageChange
   );

   const exibindo = `Exibindo ${Math.min((currentPage - 1) * itemsPerPage + 1, total)}–${Math.min(currentPage * itemsPerPage, total)} de ${total}`;
   const marcado = quantidade > 0;

   return (
      // A altura não muda ao marcar ou limpar: abaixo de `md` a segunda linha
      // existe sempre. Fora da ancoragem de rolagem, o que troca aqui dentro
      // não mexe na lista.
      <div
         className={clsx(
            "sticky -top-1 z-20 mt-2 flex items-center justify-between gap-4 border-b border-slate-200 p-3 [overflow-anchor:none] md:-top-2 md:py-2",
            marcado ? "bg-slate-100" : "bg-white"
         )}
      >
         <div className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 md:flex">
            <label
               ref={caixaRef}
               className="flex size-6 cursor-pointer items-center justify-center"
            >
               <Checkbox
                  checked={todos}
                  indeterminate={parcial}
                  // Parcial marca os que faltam.
                  onCheckedChange={() => selecao.marcarTodos(!todos)}
                  {...travaDaCaixa(bloqueado)}
                  aria-label="Selecionar todos os registros desta página"
               />
            </label>
            <h2 className="text-sm font-semibold whitespace-nowrap text-slate-900">
               Registros Encontrados ({total})
            </h2>
            <div className="col-span-2 grid min-w-0">
               {/* Abaixo de `md`, reserva a altura da maior soma da página:
                   com letra grande ela quebra em duas linhas, e a lista não
                   pode descer ao marcar. */}
               <div
                  aria-hidden
                  data-reserva
                  className="invisible flex items-center gap-3 [grid-area:1/1] md:hidden"
               >
                  <div className={LINHA_DA_SOMA}>
                     <Soma {...maximo} />
                  </div>
                  <span className="hidden size-6 shrink-0 sm:block" />
               </div>
               <div className="flex min-h-4 items-center gap-3 [grid-area:1/1]">
                  {!marcado && (
                     <span className="text-xs text-slate-500 tabular-nums md:hidden">
                        {exibindo}
                     </span>
                  )}
                  {/* Sempre montada: região viva criada junto do texto não é
                      anunciada. */}
                  <div aria-live="polite" aria-atomic className={LINHA_DA_SOMA}>
                     {marcado && <Soma {...selecao} />}
                  </div>
                  {marcado && (
                     <button
                        type="button"
                        title="Limpar seleção"
                        aria-label="Limpar seleção"
                        onClick={() => {
                           selecao.limpar();
                           // O botão some: sem isto o foco cairia fora.
                           caixaRef.current?.querySelector("button")?.focus();
                        }}
                        className="focus-visible:outline-primary-600 grid size-6 shrink-0 place-items-center rounded text-slate-500 hover:bg-slate-200 hover:text-slate-800 focus-visible:outline-2 max-sm:absolute max-sm:top-3 max-sm:right-3"
                     >
                        <HiX aria-hidden className="size-4" />
                     </button>
                  )}
               </div>
            </div>
         </div>
         {/* No celular a paginação embaixo já situa. */}
         <div className="hidden items-center gap-3 sm:flex">
            <span
               className={clsx(
                  "hidden text-xs tabular-nums md:inline",
                  // Entre `md` e `xl` o lugar é da soma.
                  marcado ? "text-slate-600 md:max-xl:hidden" : "text-slate-500"
               )}
            >
               {exibindo}
            </span>
            <div className="w-20">
               <NativeSelect
                  aria-label="Registros por página"
                  value={porPagina}
                  onChange={(e) => escolherPorPagina(Number(e.target.value))}
               >
                  {ITENS_POR_PAGINA.map((n) => (
                     <option key={n} value={n}>
                        {n}
                     </option>
                  ))}
               </NativeSelect>
            </div>
         </div>
      </div>
   );
}
