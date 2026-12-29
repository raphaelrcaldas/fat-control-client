"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { HiLockClosed, HiOutlineTrash } from "react-icons/hi";
import { formatNaiveDate } from "utils/dateHandler";
import {
   ComissWithMiss,
   DeletePreview,
   DeletePreviewMission,
} from "services/routes/cegep/comiss";
import { plural } from "utils/plural";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";

const MAX_LINKS_BLOQUEIO = 3;
const GUARDA_MS = 600;

interface DeleteComissModalProps {
   show: boolean;
   comiss: ComissWithMiss;
   deletePreview: DeletePreview | null;
   isDeleting: boolean;
   /** Hora (HH:mm) da última revalidação que seguiu recusada. */
   verifiedAt?: string | null;
   onConfirm: () => void;
   onRecheck: () => void;
   onCancel: () => void;
}

export function DeleteComissModal({
   show,
   comiss,
   deletePreview,
   isDeleting,
   verifiedAt = null,
   onConfirm,
   onRecheck,
   onCancel,
}: DeleteComissModalProps) {
   const bloqueadas =
      deletePreview?.missoes.filter((m) => m.bloqueada_por.length > 0) ?? [];
   const recusada = bloqueadas.length > 0;
   const idsBloqueio = [
      ...new Set(bloqueadas.flatMap((m) => m.bloqueada_por)),
   ].sort((a, b) => a - b);
   // Poucos bloqueadores viram links; muitos (a missão chega a 22, o
   // comissionamento a 39) viram só a contagem.
   const listaIds = idsBloqueio.length <= MAX_LINKS_BLOQUEIO;
   const nBloqueadas = bloqueadas.length;
   const nMissoes = deletePreview?.missoes_count ?? 0;

   // Bloqueadas primeiro: são as que pedem ação.
   const missoes: DeletePreviewMission[] = deletePreview
      ? [
           ...bloqueadas,
           ...deletePreview.missoes.filter((m) => m.bloqueada_por.length === 0),
        ]
      : [];

   // Guarda contra confirmação acidental: sempre que, com o modal aberto, a
   // fase muda para uma em que o botão destrutivo está ativo, ele troca de
   // rótulo/consequência sob o cursor ("Sim, excluir" → "Confirmar exclusão"
   // na 1ª prévia; "Verificar novamente" → excluir após revalidar). Um duplo
   // clique ou Enter repetido cairia nele. Por ~600 ms ele fica desabilitado
   // e o foco vai para "Cancelar", exigindo um gesto novo. Ajustado durante a
   // renderização (comparando com a fase anterior).
   const fase = !deletePreview ? "inicial" : recusada ? "recusada" : "liberada";
   const [faseAnterior, setFaseAnterior] = useState(fase);
   const [guarda, setGuarda] = useState(false);
   const cancelarRef = useRef<HTMLButtonElement>(null);
   if (fase !== faseAnterior) {
      setFaseAnterior(fase);
      if (show && fase !== "recusada") setGuarda(true);
   }
   if (!show && guarda) setGuarda(false);

   useEffect(() => {
      if (!guarda) return;
      cancelarRef.current?.focus();
      const timer = setTimeout(() => setGuarda(false), GUARDA_MS);
      return () => clearTimeout(timer);
   }, [guarda]);

   const militar = `${comiss.user.posto.mid} ${comiss.user.esp} ${comiss.user.nome_guerra}`;

   return (
      <Dialog
         open={show}
         onOpenChange={(aberto) => !aberto && onCancel()}
         dismissible={!isDeleting}
      >
         {/* Foco em Cancelar: Enter logo após abrir não pode excluir. */}
         <DialogContent size="2xl" initialFocus={cancelarRef}>
            <DialogHeader className="items-center p-3.5 sm:px-5">
               {/* Título numa linha a 360px: abaixo de `sm` a caixa de ícone
                   sai, porque ela e o X juntos empurram o título para duas. */}
               <DialogTitle className="flex items-center gap-3 whitespace-nowrap">
                  <span
                     aria-hidden="true"
                     className="hidden h-9 w-9 shrink-0 place-items-center rounded-md bg-red-50 text-red-600 ring-1 ring-red-100 ring-inset sm:grid"
                  >
                     <HiOutlineTrash className="h-5 w-5" />
                  </span>
                  Excluir comissionamento
               </DialogTitle>
            </DialogHeader>

            <DialogBody className="space-y-3 p-3.5 sm:p-5">
               {/* Quem e qual período: duas linhas, como as missões, para o
                nome não disputar espaço com o período no celular. */}
               <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                     <span
                        className="truncate text-xs font-semibold text-slate-900 uppercase"
                        title={militar}
                     >
                        {militar}
                     </span>
                     <span className="shrink-0 text-xs text-slate-500 capitalize">
                        {comiss.status}
                     </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                     <span
                        className="truncate text-xs text-slate-500 capitalize"
                        title={comiss.user.nome_completo}
                     >
                        {comiss.user.nome_completo}
                     </span>
                     <span className="shrink-0 font-mono text-xs tracking-tighter whitespace-nowrap text-slate-600 sm:tracking-normal">
                        {formatNaiveDate(comiss.data_ab)} –{" "}
                        {formatNaiveDate(comiss.data_fc)}
                     </span>
                  </div>
               </div>

               {/* Situação */}
               {!deletePreview && (
                  <p className="text-xs text-slate-600">
                     O comissionamento será excluído. Se houver missões
                     vinculadas, elas serão listadas para você conferir antes de
                     confirmar.{" "}
                     <span className="font-medium text-red-600">
                        Esta ação não pode ser desfeita.
                     </span>
                  </p>
               )}

               {deletePreview &&
                  (recusada ? (
                     <Alert tone="danger">
                        <p className="font-semibold">Exclusão bloqueada</p>
                        <p>
                           {nBloqueadas}{" "}
                           {plural(nBloqueadas, [
                              "missão está",
                              "missões estão",
                           ])}{" "}
                           {plural(nBloqueadas, ["congelada", "congeladas"])}{" "}
                           por{" "}
                           {listaIds ? (
                              <>
                                 {plural(idsBloqueio.length, [
                                    "comissionamento fechado",
                                    "comissionamentos fechados",
                                 ])}
                                 . Reabra{" "}
                                 {idsBloqueio.map((id, i) => (
                                    <Fragment key={id}>
                                       {i > 0 && ", "}
                                       <Link
                                          href={`/cegep/comiss/${id}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          aria-label={`Comissionamento nº ${id} (abre em nova aba)`}
                                          className="inline-flex min-h-[24px] items-center font-medium underline"
                                       >
                                          nº {id}
                                       </Link>
                                    </Fragment>
                                 ))}{" "}
                                 e verifique novamente.
                              </>
                           ) : (
                              <>
                                 {idsBloqueio.length} comissionamentos fechados.
                                 Reabra-os e verifique novamente.
                              </>
                           )}
                        </p>
                     </Alert>
                  ) : (
                     <Alert tone="warning">
                        O militar será desvinculado de{" "}
                        <strong>
                           {nMissoes} {plural(nMissoes, ["missão", "missões"])}
                        </strong>
                        ; as que ficarem sem participantes serão removidas.{" "}
                        <span className="font-medium">
                           Esta ação não pode ser desfeita.
                        </span>
                     </Alert>
                  ))}

               {/* Missões vinculadas */}
               {deletePreview && missoes.length > 0 && (
                  <section aria-label="Missões vinculadas">
                     <p className="mb-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                        Missões vinculadas ({nMissoes})
                     </p>
                     <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded border border-slate-200">
                        {missoes.map((m) => {
                           const nBloq = m.bloqueada_por.length;
                           return (
                              <li
                                 key={m.id}
                                 className={clsx(
                                    "border-l-2 px-3 py-2",
                                    nBloq > 0
                                       ? "border-l-red-500 bg-red-50/40"
                                       : "border-l-transparent"
                                 )}
                              >
                                 <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium whitespace-nowrap text-slate-900 uppercase">
                                       {m.tipo_doc} {m.n_doc}
                                    </span>
                                    <span className="font-mono text-xs tracking-tighter whitespace-nowrap text-slate-500 sm:tracking-normal">
                                       {formatNaiveDate(m.afast)} –{" "}
                                       {formatNaiveDate(m.regres)}
                                    </span>
                                 </div>
                                 <div className="mt-0.5 flex min-h-[24px] items-center justify-between gap-2">
                                    <span
                                       className="truncate text-xs text-slate-600 uppercase"
                                       title={m.desc}
                                    >
                                       {m.desc}
                                    </span>
                                    {nBloq > 0 && (
                                       <Badge
                                          className="shrink-0 bg-red-100 whitespace-nowrap text-red-800"
                                          title={`Congelada ${plural(nBloq, ["pelo comissionamento fechado", "pelos comissionamentos fechados"])} nº ${m.bloqueada_por.join(", ")}`}
                                       >
                                          <HiLockClosed
                                             aria-hidden
                                             className="size-3"
                                          />
                                          Congelada ({nBloq})
                                       </Badge>
                                    )}
                                 </div>
                              </li>
                           );
                        })}
                     </ul>
                     {/* Sempre montada com a prévia, para o leitor de tela
                      anunciar o texto quando ele surge. Fica dentro da
                      seção: vazia e solta no corpo, somaria o espaçamento
                      do `space-y` abaixo da lista. */}
                     <p
                        aria-live="polite"
                        className="mt-1.5 text-xs text-slate-500 empty:hidden"
                     >
                        {recusada && verifiedAt
                           ? `Verificado às ${verifiedAt} — ainda bloqueada.`
                           : null}
                     </p>
                  </section>
               )}
            </DialogBody>

            <DialogFooter className="gap-2">
               <Button
                  ref={cancelarRef}
                  variant="outline"
                  size="sm"
                  onClick={onCancel}
                  disabled={isDeleting}
               >
                  Cancelar
               </Button>
               {recusada ? (
                  <Button
                     key="recheck"
                     variant="outline"
                     size="sm"
                     onClick={onRecheck}
                     disabled={isDeleting}
                     aria-busy={isDeleting}
                  >
                     {isDeleting ? (
                        <>
                           <Spinner />
                           Verificando…
                        </>
                     ) : (
                        "Verificar novamente"
                     )}
                  </Button>
               ) : (
                  <Button
                     key={`confirmar-${fase}`}
                     variant="destructive-solid"
                     size="sm"
                     onClick={onConfirm}
                     disabled={isDeleting || guarda}
                     aria-busy={isDeleting}
                  >
                     {isDeleting ? (
                        <>
                           <Spinner />
                           Excluindo…
                        </>
                     ) : deletePreview ? (
                        "Confirmar exclusão"
                     ) : (
                        "Sim, excluir"
                     )}
                  </Button>
               )}
            </DialogFooter>
         </DialogContent>
      </Dialog>
   );
}
