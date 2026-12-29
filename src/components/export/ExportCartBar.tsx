"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { HiDownload, HiOutlineViewList } from "react-icons/hi";
import { Button } from "@/components/ui/button";
import type { ExportCart } from "./useExportCart";
import { ClearCartButton } from "./ClearCartButton";
import { usePortalTarget } from "./usePortalTarget";

const MAX_CHIPS = 3;

interface ExportCartBarProps<T> {
   cart: ExportCart<T>;
   /** Rotulo curto do item no chip, ex.: "1S SILVA". Omita para nao resumir itens. */
   getLabel?: (item: T) => string;
   /** Identificador usado nos chips; necessario somente junto de `getLabel`. */
   getId?: (item: T) => number;
   /** Abre a revisao da selecao quando a tela oferece esse passo. */
   onReview?: () => void;
   onExport: () => void;
   /** Substantivo do dominio, para o contador nao dizer "itens". */
   noun?: { one: string; many: string };
   /** Resumo especifico do dominio, exibido junto do contador. */
   details?: ReactNode;
   /** Acoes contextuais posicionadas antes de limpar/exportar. */
   extraActions?: ReactNode;
   /** Abaixo de `lg`, as `extraActions` ganham uma segunda linha. */
   extraAbaixo?: boolean;
   /**
    * Listagens que trocam a tabela por cards sem checkbox mantem a barra so
    * no desktop. Telas com selecao em todos os breakpoints podem desativar.
    */
   desktopOnly?: boolean;
   /** Aumenta a barra quando o dominio acrescenta resumo e acoes proprias. */
   wide?: boolean;
   /** Faz a largura acompanhar o conteudo, preservando apenas o recuo da tela. */
   compact?: boolean;
   /**
    * Some enquanto a gaveta ou o modal estao abertos. Os dois ja trazem as
    * proprias acoes, e a barra ficaria sob o overlay — escurecida e
    * parcialmente encoberta, parecendo defeito.
    */
   hidden?: boolean;
}

/**
 * Barra contextual do carrinho de exportacao.
 *
 * Nasce no primeiro item selecionado e acompanha a rolagem. E o que sustenta
 * a confianca na selecao que atravessa paginas: sem um contador sempre
 * visivel, o usuario nao sabe se ainda tem 40 itens ou se perdeu tudo ao
 * trocar de pagina.
 */
export function ExportCartBar<T>({
   cart,
   getLabel,
   getId,
   onReview,
   onExport,
   noun = { one: "selecionado", many: "selecionados" },
   details,
   extraActions,
   extraAbaixo = false,
   desktopOnly = true,
   wide = false,
   compact = false,
   hidden = false,
}: ExportCartBarProps<T>) {
   const target = usePortalTarget();

   if (!target || cart.isEmpty) return null;

   const chips = cart.items.slice(0, MAX_CHIPS);
   const overflow = cart.count - chips.length;

   return createPortal(
      // Sem `-translate-x-1/2` para centralizar: translate no proprio no
      // criaria bloco conteiner para qualquer fixed descendente.
      //
      // Escondida, a barra continua MONTADA (opacidade + `inert`, nunca
      // `return null`): quem abriu a gaveta clicou num botao daqui, e
      // desmontar a barra apaga justamente o elemento para onde o foco tem
      // que voltar quando ela fecha — o foco cairia no `<body>`.
      <div
         inert={hidden}
         className={clsx(
            "pointer-events-none fixed inset-x-0 bottom-4 z-40 justify-center px-3 transition-opacity",
            // Listagens como /users trocam a tabela por cards sem checkbox
            // ate `lg`; etapas conserva selecao no mobile e deixa a barra
            // disponivel em todos os breakpoints.
            desktopOnly ? "hidden lg:flex" : "flex",
            hidden && "opacity-0"
         )}
      >
         <div
            className={clsx(
               "animate-enter pointer-events-auto flex flex-wrap items-center gap-x-2 gap-y-2 rounded border border-slate-200 bg-white px-3 py-2.5 shadow-lg sm:gap-x-4 sm:px-3.5",
               compact
                  ? "w-fit max-w-[calc(100vw-(--spacing(6)))]"
                  : wide
                    ? "w-full max-w-5xl"
                    : "w-full max-w-3xl"
            )}
         >
            <div
               className={clsx(
                  "flex min-w-0 items-center gap-2 sm:gap-3",
                  compact ? "flex-none" : "flex-1"
               )}
            >
               {/* role=status: a mudanca do contador precisa ser anunciada a
                   quem usa leitor de tela, nao so vista. */}
               <p
                  role="status"
                  className="shrink-0 text-xs font-semibold text-slate-900"
               >
                  <span className="text-primary-600 text-base">
                     {cart.count}
                  </span>{" "}
                  {cart.count === 1 ? noun.one : noun.many}
               </p>

               {details}

               {getLabel && getId && (
                  <ul className="hidden min-w-0 flex-wrap items-center gap-1 sm:flex">
                     {chips.map((item) => (
                        <li
                           key={getId(item)}
                           className="max-w-40 truncate rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600 uppercase"
                        >
                           {getLabel(item)}
                        </li>
                     ))}
                     {overflow > 0 && (
                        <li className="text-xs font-medium text-slate-500">
                           +{overflow}
                        </li>
                     )}
                  </ul>
               )}
            </div>

            {extraAbaixo && (
               <div className="order-last flex w-full items-center gap-2 lg:order-none lg:w-auto">
                  {extraActions}
               </div>
            )}

            <div
               className={clsx(
                  "flex shrink-0 items-center gap-2",
                  extraAbaixo && "ml-auto"
               )}
            >
               {!extraAbaixo && extraActions}
               <ClearCartButton
                  count={cart.count}
                  onConfirm={cart.clear}
                  label="Limpar"
                  noun={noun}
                  withIcon
               />
               {onReview && (
                  <Button variant="outline" size="xs" onClick={onReview}>
                     <HiOutlineViewList aria-hidden />
                     Revisar
                  </Button>
               )}
               <Button size="xs" onClick={onExport}>
                  <HiDownload aria-hidden />
                  Exportar
               </Button>
            </div>
         </div>
      </div>,
      target
   );
}
