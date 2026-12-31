"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
   useIsFetching,
   useQueryClient,
   type UseQueryResult,
} from "@tanstack/react-query";
import Link from "next/link";
import { HiChevronLeft, HiChevronRight, HiOutlinePencil } from "react-icons/hi";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { etapaKeys } from "@/hooks/queries/useEtapas";
import { cn } from "@/lib/utils";
import {
   formatTime,
   isoDateToString,
   minutesToTime,
} from "@/../utils/dateHandler";
import type { MissaoComEtapas } from "services/routes/estatistica/etapas";
import { EtapaDetalhe } from "./EtapaDetalhe";
import { pendencias, porDia } from "./etapaVisual";
import { isNotFoundError } from "utils/apiErrors";
import { nomeMissao } from "./itemLabel";

const ITEM =
   "focus-visible:outline-primary-600 aria-current:border-l-primary-600 aria-current:bg-primary-100 block w-full border-b border-l-3 border-b-slate-100 border-l-transparent px-3 py-1.5 text-left text-xs tabular-nums hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2";

export function EtapaDialog({
   missao,
   completa,
   consulta,
   etapaId,
   podeEditar,
   onTrocar,
   onClose,
}: {
   missao: MissaoComEtapas;
   /** `false`: `missao` ainda é o recorte da lista, sem as demais etapas. */
   completa: boolean;
   consulta: UseQueryResult<MissaoComEtapas>;
   etapaId: number;
   podeEditar: boolean;
   onTrocar: (id: number) => void;
   onClose: () => void;
}) {
   const queryClient = useQueryClient();
   const atualizandoLista = useIsFetching({ queryKey: etapaKeys.lists() }) > 0;
   const [pediuLista, setPediuLista] = useState(false);
   const atualRef = useRef<HTMLButtonElement>(null);
   const areaRef = useRef<HTMLDivElement>(null);
   const { etapas } = missao;
   // Quem abre garante que a etapa está na missão.
   const i = etapas.findIndex((e) => e.id === etapaId);
   const etapa = etapas[i];
   const anterior = etapas[i - 1];
   const proxima = etapas[i + 1];
   const dias = porDia(etapas);
   // Sem dado, a nova tentativa zera `isError`: o aviso fica até ela terminar.
   const excluida = isNotFoundError(consulta.error);
   const falhou =
      (consulta.isError && !excluida) ||
      (!consulta.data && !excluida && consulta.errorUpdateCount > 0);
   const carregando = !completa && consulta.isFetching && !falhou && !excluida;
   // A missão chegou sem a etapa aberta: a lista é que está atrasada.
   const ausente = !completa && consulta.isSuccess && !consulta.isFetching;

   useEffect(() => {
      atualRef.current?.scrollIntoView?.({ block: "nearest" });
   }, [etapaId, completa]);

   // Cada etapa começa do topo. Sem remontar a área: ela pode ter o foco.
   useEffect(() => {
      if (areaRef.current) areaRef.current.scrollTop = 0;
   }, [etapaId]);

   // O botão "Tentar novamente" some ao dar certo: sem isto, o foco iria para
   // fora da janela e as setas parariam.
   useEffect(() => {
      if (completa && document.activeElement === document.body)
         areaRef.current?.focus({ preventScroll: true });
   }, [completa]);

   const teclar = (e: KeyboardEvent) => {
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      e.preventDefault();
      const alvo = e.key === "ArrowUp" ? anterior : proxima;
      if (alvo) onTrocar(alvo.id);
   };

   const nav = (
      rotulo: string,
      alvo: typeof anterior,
      Icone: typeof HiChevronLeft
   ) => (
      <Button
         variant="outline"
         size="xs"
         className="w-8 px-0 data-disabled:opacity-40"
         disabled={!alvo}
         // Desabilitado mantém o foco: as setas seguem valendo.
         focusableWhenDisabled
         onClick={() => alvo && onTrocar(alvo.id)}
         aria-label={rotulo}
      >
         <Icone aria-hidden />
      </Button>
   );

   return (
      <Dialog open onOpenChange={onClose}>
         <DialogContent
            size="3xl"
            className="h-[90dvh] md:h-[min(--spacing(170),90dvh)] md:max-w-5xl"
            onKeyDown={teclar}
         >
            <DialogHeader
               className="items-center px-3 py-2"
               actions={
                  <div className="flex shrink-0 items-center gap-1">
                     {nav("Etapa anterior", anterior, HiChevronLeft)}
                     {nav("Próxima etapa", proxima, HiChevronRight)}
                     {podeEditar && !excluida && (
                        <Link
                           href={`/estatistica/etapas/missao/${missao.id}?etapa=${etapa.id}`}
                           prefetch={false}
                           title="Editar etapa"
                           className={buttonVariants({
                              variant: "outline",
                              size: "xs",
                              className: "max-sm:w-8 max-sm:px-0",
                           })}
                        >
                           <HiOutlinePencil aria-hidden />
                           <span className="max-sm:sr-only">Editar</span>
                        </Link>
                     )}
                  </div>
               }
            >
               <div className="flex min-h-8 flex-col justify-center sm:flex-row sm:items-center sm:justify-start sm:gap-3">
                  <DialogTitle
                     title={nomeMissao(missao.id, missao.titulo)}
                     className="truncate text-sm sm:text-base"
                  >
                     {nomeMissao(missao.id, missao.titulo)}
                  </DialogTitle>
                  {/* Sem a missão inteira, a posição seria a do filtro. */}
                  {(completa || carregando) && (
                     <p className="text-xs whitespace-nowrap text-slate-600">
                        {!completa ? (
                           <span role="status">
                              <span className="sr-only">
                                 Carregando a missão…
                              </span>
                              <span
                                 aria-hidden
                                 className="block h-4 w-20 animate-pulse rounded bg-slate-200"
                              />
                           </span>
                        ) : (
                           `Etapa ${i + 1} de ${etapas.length}`
                        )}
                     </p>
                  )}
               </div>
            </DialogHeader>

            {(ausente || excluida || falhou) && (
               <div className="border-b border-slate-200 px-3 py-2">
                  {(ausente || excluida) && (
                     <Alert tone="warning" className="p-2">
                        {excluida
                           ? "Esta missão não existe mais."
                           : "Esta etapa não está mais na missão."}{" "}
                        {/* A lista atualizada fecha a janela: seguir aqui é falha. */}
                        {pediuLista &&
                           !atualizandoLista &&
                           "Não foi possível atualizar a lista. "}
                        <button
                           type="button"
                           // `aria-disabled` mantém o foco no botão.
                           aria-disabled={atualizandoLista}
                           onClick={() => {
                              if (atualizandoLista) return;
                              setPediuLista(true);
                              queryClient.invalidateQueries({
                                 queryKey: etapaKeys.lists(),
                              });
                           }}
                           className="min-h-6 font-semibold underline underline-offset-2 aria-disabled:opacity-60"
                        >
                           {atualizandoLista
                              ? "Atualizando…"
                              : "Atualizar a lista"}
                        </button>
                     </Alert>
                  )}
                  {falhou && (
                     <StaleNotice
                        message={
                           completa
                              ? "Não foi possível atualizar a missão"
                              : "Não foi possível carregar todas as etapas da missão"
                        }
                        role={completa ? "status" : "alert"}
                        onRetry={consulta.refetch}
                        retrying={consulta.isFetching}
                     />
                  )}
               </div>
            )}

            <DialogBody className="flex overflow-hidden p-0">
               <nav
                  aria-label="Etapas da missão"
                  className="hidden w-52 shrink-0 overflow-y-auto border-r border-slate-200 md:block"
               >
                  {dias.map(([dia, doDia]) => (
                     <section key={dia}>
                        <h3 className="border-primary-100 bg-primary-50 text-primary-800 border-b px-3 py-1 text-xs font-bold tabular-nums">
                           {isoDateToString(dia)}
                        </h3>
                        <ul>
                           {doDia.map((e) => {
                              const faltas = pendencias(e);
                              const falta = `Falta ${faltas.join(" e ")}`;
                              return (
                                 <li key={e.id}>
                                    <button
                                       ref={e.id === etapaId ? atualRef : null}
                                       type="button"
                                       aria-current={
                                          e.id === etapaId || undefined
                                       }
                                       onClick={() => onTrocar(e.id)}
                                       className={ITEM}
                                    >
                                       <span className="flex items-center gap-1.5 font-semibold text-slate-900">
                                          <span className="uppercase">
                                             {e.origem} → {e.destino}
                                          </span>
                                          {faltas.length > 0 && (
                                             <span
                                                title={falta}
                                                className="ml-auto"
                                             >
                                                {/* As cores da lista. */}
                                                <span
                                                   aria-hidden
                                                   className={cn(
                                                      "block size-2 rounded-full",
                                                      e.sagem
                                                         ? "bg-emerald-600"
                                                         : "bg-amber-500"
                                                   )}
                                                />
                                                <span className="sr-only">
                                                   {falta}{" "}
                                                </span>{" "}
                                             </span>
                                          )}{" "}
                                       </span>
                                       <span className="block text-slate-600">
                                          {formatTime(e.dep)}–
                                          {formatTime(e.arr)}Z ·{" "}
                                          {minutesToTime(e.tvoo)}
                                       </span>
                                    </button>
                                 </li>
                              );
                           })}
                        </ul>
                     </section>
                  ))}
               </nav>

               <div
                  ref={areaRef}
                  tabIndex={0}
                  role="region"
                  aria-label="Detalhes da etapa"
                  className="focus-visible:outline-primary-600 min-w-0 flex-1 space-y-4 overflow-y-auto p-3.5 text-xs text-slate-700 tabular-nums focus-visible:outline-2 focus-visible:-outline-offset-2"
               >
                  <EtapaDetalhe etapa={etapa} />
               </div>
            </DialogBody>
         </DialogContent>
      </Dialog>
   );
}
