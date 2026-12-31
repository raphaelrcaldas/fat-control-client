"use client";

import { useId, useRef } from "react";
import { HiChevronDown, HiChevronLeft, HiChevronRight } from "react-icons/hi";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useScrollAnchor } from "@/hooks/useScrollAnchor";
import { cn } from "@/lib/utils";
import { NativeSelect } from "./native-select";

/** Acima disto o salto do celular vira só texto: milhares de `<option>`
 *  congelariam a barra. */
const MAX_OPCOES_SALTO = 200;

const FOCO =
   "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary";
/** 34px, a altura dos campos. */
const CASA = `flex h-8.5 min-w-8.5 items-center justify-center border border-input bg-background px-2 text-xs text-slate-600 tabular-nums ${FOCO}`;
const BOTAO = `${CASA} hover:bg-slate-100 hover:text-slate-900 aria-disabled:pointer-events-none aria-disabled:text-slate-300`;
const ATUAL = `${CASA} relative border-primary-300 bg-primary-50 font-semibold text-primary-700`;
const COMPACTO = `grid w-14 shrink-0 place-items-center border-slate-200 text-slate-600 active:bg-slate-100 aria-disabled:text-slate-300 aria-disabled:active:bg-transparent ${FOCO}`;

/** Primeira, última e as vizinhas da atual; `null` é o intervalo oculto. */
function casas(atual: number, total: number): (number | null)[] {
   if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
   const inicio = Math.max(2, atual - 1);
   const fim = Math.min(total - 1, atual + 1);
   const meio = Array.from({ length: fim - inicio + 1 }, (_, i) => inicio + i);
   return [
      1,
      ...(inicio > 2 ? [null] : []),
      ...meio,
      ...(fim < total - 1 ? [null] : []),
      total,
   ];
}

interface PaginationProps {
   currentPage: number;
   totalPages: number;
   onPageChange: (page: number) => void;
   /** "Mostrando 1-25 de 104". São os números da RESPOSTA, e não os da URL,
    *  para o intervalo bater com as linhas em tela até a página nova chegar. */
   contagem?: { page: number; per_page: number; total: number };
   /** Seletor "Por página"; some no celular. `value` é o EXIBIDO: com ele na
    *  URL, vem de `useEscolhaDaUrl` na tela, para o "Limpar" poder zerá-lo. */
   porPagina?: {
      value: number;
      options: number[];
      onChange: (value: number) => void;
   };
   /** Buscando a página nova: apaga a barra e ignora cliques. */
   atualizando?: boolean;
   className?: string;
}

/** Rodapé de lista paginada. Com uma página só e sem contagem, não aparece. */
export function Pagination({
   currentPage,
   totalPages,
   onPageChange,
   contagem,
   porPagina,
   atualizando = false,
   className,
}: PaginationProps) {
   const variasPaginas = totalPages > 1;
   if (!variasPaginas && !contagem && !porPagina) return null;

   return (
      <nav
         aria-label="Navegação da tabela"
         aria-busy={atualizando}
         className={cn(
            "flex flex-wrap items-center justify-between gap-3 transition-opacity",
            // Uma página só: no celular não sobra nada para mostrar.
            !variasPaginas && "max-sm:hidden",
            atualizando && "pointer-events-none opacity-50",
            className
         )}
      >
         {/* No celular o próprio paginador já diz "Página 2 de 5". */}
         {(contagem || porPagina) && (
            <div className="hidden items-center gap-4 text-xs text-slate-500 sm:flex">
               {contagem && (
                  <p role="status">
                     Mostrando{" "}
                     <strong className="font-semibold text-slate-900 tabular-nums">
                        {(contagem.page - 1) * contagem.per_page + 1}–
                        {Math.min(
                           contagem.page * contagem.per_page,
                           contagem.total
                        )}
                     </strong>{" "}
                     de{" "}
                     <strong className="font-semibold text-slate-900 tabular-nums">
                        {contagem.total}
                     </strong>
                  </p>
               )}
               {porPagina && <PorPagina {...porPagina} />}
            </div>
         )}
         {variasPaginas && (
            <Paginas
               currentPage={currentPage}
               totalPages={totalPages}
               onPageChange={onPageChange}
            />
         )}
      </nav>
   );
}

function PorPagina({
   value,
   options,
   onChange,
}: NonNullable<PaginationProps["porPagina"]>) {
   const id = useId();
   return (
      <div className="flex items-center gap-2 whitespace-nowrap">
         <label htmlFor={id}>Por página:</label>
         <NativeSelect
            id={id}
            className="w-18"
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
         >
            {options.map((option) => (
               <option key={option} value={option}>
                  {option}
               </option>
            ))}
         </NativeSelect>
      </div>
   );
}

function Paginas({
   currentPage,
   totalPages,
   onPageChange,
}: Pick<PaginationProps, "currentPage" | "totalPages" | "onPageChange">) {
   // Exibida na hora, enquanto o pai grava na URL: dois cliques em "próxima"
   // antes do commit andam duas páginas.
   const [atual, escolher] = useEscolhaDaUrl(currentPage, onPageChange);

   // Duas variantes, uma visível por vez: a que está em `display:none` não tem
   // `getClientRects()`.
   const compactoRef = useRef<HTMLDivElement>(null);
   const numeradoRef = useRef<HTMLUListElement>(null);
   const visivel = () =>
      [compactoRef.current, numeradoRef.current].find(
         (el) => el && el.getClientRects().length > 0
      ) ?? null;

   // Segue a página da PROP, não a exibida: a correção da rolagem dura 1,5 s e
   // terminaria antes de a página nova chegar.
   const ancorar = useScrollAnchor(currentPage, visivel);

   // Nas pontas a seta fica `aria-disabled`, e não `disabled`: chegar à última
   // página pelo teclado não pode derrubar o foco.
   const irPara = (destino: number) => {
      if (destino === atual || destino < 1 || destino > totalPages) return;
      ancorar();
      escolher(destino);
   };

   const podeSaltar = totalPages <= MAX_OPCOES_SALTO;

   return (
      <>
         {/* Celular: os números não cabem em 360px. O centro é um `<select>`
             transparente sobre o texto, que abre o seletor do aparelho. */}
         <div
            ref={compactoRef}
            className="relative flex min-h-9 w-full items-stretch overflow-hidden rounded border border-slate-200 bg-white shadow-sm sm:hidden"
         >
            <button
               type="button"
               aria-label="Página anterior"
               onClick={() => irPara(atual - 1)}
               aria-disabled={atual === 1}
               className={`${COMPACTO} border-r`}
            >
               <HiChevronLeft aria-hidden className="size-5" />
            </button>

            {/* O foco é desenhado aqui: o `<select>` é invisível. */}
            <div className="has-[select:focus-visible]:ring-primary relative min-w-0 flex-1 has-[select:focus-visible]:ring-2 has-[select:focus-visible]:ring-inset">
               <span
                  aria-hidden={podeSaltar}
                  role={podeSaltar ? undefined : "status"}
                  className="flex h-full items-center justify-center gap-1 px-2 text-xs whitespace-nowrap text-slate-500"
               >
                  Página{" "}
                  <strong className="font-semibold text-slate-900 tabular-nums">
                     {atual}
                  </strong>{" "}
                  de{" "}
                  <strong className="font-semibold text-slate-900 tabular-nums">
                     {totalPages}
                  </strong>
                  {podeSaltar && (
                     <HiChevronDown className="size-3.5 shrink-0 text-slate-400" />
                  )}
               </span>
               {podeSaltar && (
                  <select
                     aria-label="Ir para a página"
                     value={atual}
                     onChange={(e) => irPara(Number(e.target.value))}
                     className="absolute inset-0 size-full cursor-pointer appearance-none text-base opacity-0"
                  >
                     {Array.from({ length: totalPages }, (_, i) => (
                        <option key={i + 1} value={i + 1}>
                           Página {i + 1} de {totalPages}
                        </option>
                     ))}
                  </select>
               )}
            </div>

            <button
               type="button"
               aria-label="Próxima página"
               onClick={() => irPara(atual + 1)}
               aria-disabled={atual === totalPages}
               className={`${COMPACTO} border-l`}
            >
               <HiChevronRight aria-hidden className="size-5" />
            </button>

            <span
               aria-hidden
               className="absolute inset-x-0 bottom-0 h-0.5 bg-slate-100"
            >
               <span
                  className="bg-primary-500 block h-full transition-[width] duration-300 ease-out"
                  style={{ width: `${(atual / totalPages) * 100}%` }}
               />
            </span>
         </div>

         <ul ref={numeradoRef} className="ml-auto hidden -space-x-px sm:flex">
            <li>
               <button
                  type="button"
                  title="Página anterior"
                  aria-label="Página anterior"
                  onClick={() => irPara(atual - 1)}
                  aria-disabled={atual === 1}
                  className={`${BOTAO} rounded-l`}
               >
                  <HiChevronLeft aria-hidden className="size-5" />
               </button>
            </li>
            {casas(atual, totalPages).map((pagina, i) => (
               <li key={pagina ?? `intervalo-${i}`}>
                  {pagina === null ? (
                     <span className={CASA}>…</span>
                  ) : (
                     <button
                        type="button"
                        onClick={() => irPara(pagina)}
                        aria-current={pagina === atual ? "page" : undefined}
                        className={pagina === atual ? ATUAL : BOTAO}
                     >
                        {pagina}
                     </button>
                  )}
               </li>
            ))}
            <li>
               <button
                  type="button"
                  title="Próxima página"
                  aria-label="Próxima página"
                  onClick={() => irPara(atual + 1)}
                  aria-disabled={atual === totalPages}
                  className={`${BOTAO} rounded-r`}
               >
                  <HiChevronRight aria-hidden className="size-5" />
               </button>
            </li>
         </ul>
      </>
   );
}
