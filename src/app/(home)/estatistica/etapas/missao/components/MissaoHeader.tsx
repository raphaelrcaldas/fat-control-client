"use client";

import type { ReactNode } from "react";
import clsx from "clsx";
import {
   HiCheck,
   HiChevronLeft,
   HiChevronRight,
   HiMenuAlt2,
   HiReply,
   HiTrash,
} from "react-icons/hi";
import { MdSave } from "react-icons/md";

import { BackButton } from "@/components/header/BackButton";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Tooltip } from "@/components/ui/tooltip";
import { ETAPA_LABEL, type ItemLabel } from "../../components/itemLabel";
import { EDITOR_TOP_H } from "./MissaoEditorLayout";

type Props = {
   title: string;
   /** Contexto acima do título (ex.: "Missão 120"), no estilo eyebrow. */
   eyebrow?: string;
   /** Versão do eyebrow para abaixo de `sm` (o completo segue no `title`). */
   eyebrowCurto?: string;
   /** Termo da unidade nos nomes das ações ("etapa" por padrão). */
   itemLabel?: ItemLabel;
   /** Destino do voltar para quem chegou por link direto. */
   voltarPara?: { href: string; label: string };
   /** Complemento discreto do título (ex.: "/05" = total de etapas). */
   titleSuffix?: string;
   /** Selo ao lado do título (status da etapa). */
   titleBadge?: ReactNode;
   onBack?: () => void;
   onSave: () => void;
   onRevert?: () => void;
   onDeleteEtapa?: () => void;
   /** Etapa anterior e próxima; na ponta, o lado vem sem função. Ausente
    *  quando há uma etapa só. */
   navegacao?: { anterior?: () => void; proxima?: () => void };
   // Abre a sidebar de etapas em painel nas telas < lg
   onOpenSidebar?: () => void;
   saveLabel?: string;
   isSaving?: boolean;
   dirty?: boolean;
   /** Nada a salvar: o botão dá lugar ao estado "Salvo". */
   saveDisabled?: boolean;
   /** Há o que salvar, mas ainda não dá (ex.: catálogos carregando). */
   saveBloqueado?: boolean;
};

export function MissaoHeader({
   title,
   eyebrow,
   eyebrowCurto,
   itemLabel = ETAPA_LABEL,
   voltarPara = { href: "/estatistica/etapas", label: "Etapas" },
   titleSuffix,
   titleBadge,
   onBack,
   onSave,
   onRevert,
   onDeleteEtapa,
   navegacao,
   onOpenSidebar,
   saveLabel = "Salvar",
   isSaving = false,
   dirty = false,
   saveDisabled = false,
   saveBloqueado = false,
}: Props) {
   const { singular, plural } = itemLabel;
   const Singular = singular[0].toUpperCase() + singular.slice(1);
   const Plural = plural[0].toUpperCase() + plural.slice(1);

   return (
      // div, não <header>: banner duplicado com o navbar do shell reprova
      // landmark-unique no axe
      <div
         className={clsx(
            "@container relative flex w-full shrink-0 items-center border-b border-gray-200 bg-white px-3 py-2 sm:px-5 sm:py-2.5 lg:py-0",
            EDITOR_TOP_H
         )}
      >
         {/* Abaixo de lg a sidebar vira painel e este passa a ser o canto
             superior esquerdo da página: a espinha do masthead vem para cá */}
         <span
            aria-hidden
            className="bg-primary-600 absolute top-0 left-0 h-full w-1 lg:hidden"
         />
         {/* Grid de 3 colunas em vez de flex-wrap: o título encolhe (truncate)
             para as ações caberem na MESMA linha, em vez de empurrá-las para
             uma faixa própria */}
         <div className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-1 sm:gap-x-3">
            <div className="flex items-center gap-0.5 empty:hidden sm:gap-1">
               {onBack && (
                  // `-my-0.5`: o botão do sistema é 4px mais alto que os
                  // vizinhos e não pode aumentar a grade do cabeçalho
                  <span className="-my-0.5 flex">
                     <BackButton {...voltarPara} onBack={onBack} />
                  </span>
               )}
               {onOpenSidebar && (
                  <button
                     type="button"
                     onClick={onOpenSidebar}
                     aria-label={`Abrir painel de ${plural}`}
                     title={`${Plural} da missão`}
                     className="focus-visible:outline-primary-500 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-2 lg:hidden"
                  >
                     <HiMenuAlt2 className="h-5 w-5" />
                  </button>
               )}
            </div>

            <div className="min-w-0">
               {eyebrow && (
                  // no desktop a missão já está no masthead da sidebar, ao lado
                  <div className="flex min-w-0 flex-wrap items-center gap-x-1 sm:gap-x-2 lg:hidden">
                     <p
                        title={eyebrow}
                        className="text-primary-600 truncate font-mono text-[11px] font-bold tracking-wider uppercase sm:tracking-[0.3em]"
                     >
                        {eyebrowCurto ? (
                           <>
                              <span className="sm:hidden">{eyebrowCurto}</span>
                              <span className="hidden sm:inline">
                                 {eyebrow}
                              </span>
                           </>
                        ) : (
                           eyebrow
                        )}
                     </p>
                     {/* abaixo de sm o selo sobe para cá (e só desce se não couber,
                         sem cortar a missão): ao lado do título,
                         este virava "Eta…" */}
                     {titleBadge && (
                        <span className="shrink-0 sm:hidden">{titleBadge}</span>
                     )}
                  </div>
               )}
               {/* a partir de sm os selos descem em vez de cortar o título */}
               <div className="flex min-w-0 items-center gap-2 sm:flex-wrap sm:gap-y-1">
                  <h1
                     title={titleSuffix ? `${title}${titleSuffix}` : title}
                     className="truncate text-base leading-tight font-extrabold tracking-tight text-slate-900 sm:shrink-0 sm:text-xl"
                  >
                     {title}
                     {titleSuffix && (
                        // some no mobile: ali cada px do título conta
                        <span className="hidden font-medium text-gray-500 sm:inline">
                           {titleSuffix}
                        </span>
                     )}
                  </h1>
                  {titleBadge && (
                     <span className="hidden shrink-0 sm:block">
                        {titleBadge}
                     </span>
                  )}
                  {dirty && (
                     <>
                        {/* No mobile o pill "Não salvo" rouba a largura do título;
                         o mesmo sinal cabe num ponto, com o texto no title/SR */}
                        <span
                           role="status"
                           aria-label="Alterações não salvas"
                           title="Existem alterações que ainda não foram salvas"
                           className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-amber-500 sm:hidden"
                        />
                        <span
                           className="hidden shrink-0 items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 ring-1 ring-amber-200/80 sm:inline-flex"
                           title="Existem alterações que ainda não foram salvas"
                        >
                           <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
                           Não salvo
                        </span>
                     </>
                  )}
               </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
               {navegacao && (
                  <div className="hidden sm:flex">
                     {(
                        [
                           [
                              `${Singular} anterior`,
                              HiChevronLeft,
                              navegacao.anterior,
                              "rounded-r-none",
                           ],
                           [
                              `Próxima ${singular}`,
                              HiChevronRight,
                              navegacao.proxima,
                              "-ml-px rounded-l-none",
                           ],
                        ] as const
                     ).map(([nome, Icone, ir, canto]) => (
                        <Tooltip key={nome} content={nome}>
                           <Button
                              variant="outline"
                              size="xs"
                              aria-label={nome}
                              onClick={ir}
                              disabled={!ir}
                              // na ponta o botão não pode derrubar o foco
                              focusableWhenDisabled
                              className={clsx(
                                 "data-disabled:hover:bg-background w-8 px-0 data-disabled:cursor-default data-disabled:text-slate-300",
                                 canto
                              )}
                           >
                              <Icone aria-hidden />
                           </Button>
                        </Tooltip>
                     ))}
                  </div>
               )}
               {/* Abaixo de sm as ações secundárias vão para um menu: em
                   linha, os botões estouravam a largura de 360px */}
               <span className="flex empty:hidden sm:hidden">
                  <ActionMenu
                     label={`Mais ações da ${singular}`}
                     disabled={isSaving}
                     actions={[
                        ...(dirty && onRevert
                           ? [
                                {
                                   label: "Desfazer alterações",
                                   icon: HiReply,
                                   onSelect: onRevert,
                                },
                             ]
                           : []),
                        ...(onDeleteEtapa
                           ? [
                                {
                                   label: `Excluir ${singular}`,
                                   icon: HiTrash,
                                   onSelect: onDeleteEtapa,
                                   danger: true,
                                },
                             ]
                           : []),
                     ]}
                  />
               </span>
               {onDeleteEtapa && (
                  <Tooltip content={`Excluir ${singular}`}>
                     <Button
                        variant="outline"
                        size="icon"
                        aria-label={`Excluir ${singular}`}
                        onClick={onDeleteEtapa}
                        disabled={isSaving}
                        className="hidden size-8 text-red-600 sm:inline-flex"
                     >
                        <HiTrash aria-hidden />
                     </Button>
                  </Tooltip>
               )}
               {dirty && onRevert && (
                  <Tooltip content="Desfazer todas as alterações desde a última carga">
                     <Button
                        variant="outline"
                        size="icon"
                        aria-label="Desfazer alterações"
                        onClick={onRevert}
                        disabled={isSaving}
                        className="hidden size-8 sm:inline-flex"
                     >
                        <HiReply aria-hidden />
                     </Button>
                  </Tooltip>
               )}
               {saveDisabled && !isSaving ? (
                  // Nada a salvar: estado, não botão desbotado. Mesma largura
                  // do Salvar para a troca não mexer nas vizinhas. Com o
                  // cabeçalho estreito, os dois ficam só com o ícone
                  <span
                     role="status"
                     title="Nenhuma alteração para salvar"
                     className="inline-flex w-8 items-center justify-center gap-1.5 text-xs font-medium text-gray-500 @xl:w-24"
                  >
                     <HiCheck aria-hidden className="h-4 w-4 text-green-600" />
                     <span className="sr-only @xl:not-sr-only">Salvo</span>
                  </span>
               ) : (
                  <Button
                     size="xs"
                     className="w-8 px-0 @xl:w-24"
                     onClick={onSave}
                     disabled={isSaving || saveBloqueado}
                     aria-busy={isSaving}
                     title={`${saveLabel} (Ctrl+S)`}
                  >
                     {isSaving ? (
                        <Spinner />
                     ) : (
                        <MdSave aria-hidden className="@xl:hidden" />
                     )}
                     <span className="sr-only @xl:not-sr-only">
                        {isSaving ? "Salvando..." : saveLabel}
                     </span>
                  </Button>
               )}
            </div>
         </div>
      </div>
   );
}
