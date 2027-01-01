"use client";

import { useRef, useState } from "react";

import { useToast } from "@/app/context/toast";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { ErrorState } from "@/components/ui/ErrorState";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/spinner";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { useAssociarEtapas, useCandidatas } from "@/hooks/queries/useOperacoes";
import type {
   EtapaCandidata,
   OperacaoDetail,
} from "services/routes/ops/operacoes";
import { formatTime, isoDateToShort, minutesToTime } from "utils/dateHandler";
import { contar } from "utils/plural";

const COLUNAS = ["Data", "Origem", "Destino", "Dep", "Pso", "T. voo", "Anv"];

const nomeDaEtapa = (e: EtapaCandidata) =>
   `Selecionar etapa ${isoDateToShort(e.data)} ${e.origem} ${e.destino} ${formatTime(e.dep)}`;

const Bloqueada = () => (
   <span className="rounded bg-red-50 px-1.5 py-0.5 font-semibold whitespace-nowrap text-red-700">
      Outra operação
   </span>
);

export function AssociarEtapasModal({
   op,
   onClose,
}: {
   op: OperacaoDetail;
   onClose: () => void;
}) {
   const { push } = useToast();
   const { data, isError, isFetching, error, refetch } = useCandidatas(op.id);
   const associar = useAssociarEtapas(op.id);
   const [marcadas, setMarcadas] = useState<Set<number>>(new Set());
   const [filtroAnv, setFiltroAnv] = useState("");
   const [descartando, setDescartando] = useState(false);
   // `isPending` só trava depois do render; dois cliques juntos passariam.
   const enviando = useRef(false);

   const candidatas = data ?? [];
   const anvs = Array.from(new Set(candidatas.map((c) => c.anv))).sort();
   // A releitura pode levar todas da aeronave: sem a opção, o filtro não vale.
   const anv = anvs.includes(filtroAnv) ? filtroAnv : "";
   const visiveis = candidatas.filter((c) => !anv || c.anv === anv);
   const livres = visiveis.filter((c) => !c.bloqueada);
   // A seleção vale por id e sobrevive ao filtro; o que saiu da lista ou foi
   // tomado por outra operação numa releitura não conta.
   const selecao = candidatas.filter((c) => !c.bloqueada && marcadas.has(c.id));
   const todas = livres.length > 0 && livres.every((c) => marcadas.has(c.id));
   const horas = minutesToTime(selecao.reduce((s, c) => s + c.tvoo, 0));
   const gravando = associar.isPending;
   // De todas, não só das visíveis: filtrar não muda as larguras.
   const temBloqueada = candidatas.some((c) => c.bloqueada);

   const marcar = (ids: number[], marcar: boolean) =>
      setMarcadas((atual) => {
         const proximas = new Set(atual);
         for (const id of ids) {
            if (marcar) proximas.add(id);
            else proximas.delete(id);
         }
         return proximas;
      });

   const fechar = () => (selecao.length > 0 ? setDescartando(true) : onClose());

   async function gravar() {
      if (enviando.current) return;
      enviando.current = true;
      try {
         const { data: resultado } = await associar.mutateAsync(
            selecao.map((c) => c.id)
         );
         const n = resultado?.associadas ?? 0;
         const bloqueadas = resultado?.bloqueadas.length ?? 0;
         const motivo =
            bloqueadas > 0
               ? `. ${contar(bloqueadas, ["ficou bloqueada", "ficaram bloqueadas"])} por já ser de outra operação.`
               : "";
         // Nada gravado: a janela fica, com a lista relida.
         if (n === 0) throw new Error(`Nenhuma etapa associada${motivo}`);
         push({
            message:
               contar(n, ["etapa associada", "etapas associadas"]) + motivo,
            type: "success",
         });
         onClose();
      } catch (err: unknown) {
         push({
            message: err instanceof Error ? err.message : "Erro ao associar",
            type: "error",
         });
      }
      enviando.current = false;
   }

   const caixaDeTodas = (
      <Checkbox
         aria-label="Marcar todas as etapas visíveis"
         checked={todas}
         indeterminate={!todas && livres.some((c) => marcadas.has(c.id))}
         disabled={gravando || livres.length === 0}
         onCheckedChange={(v) =>
            marcar(
               livres.map((c) => c.id),
               v
            )
         }
      />
   );
   const caixa = (c: EtapaCandidata) => (
      <Checkbox
         aria-label={nomeDaEtapa(c)}
         checked={!c.bloqueada && marcadas.has(c.id)}
         disabled={gravando || c.bloqueada}
         onCheckedChange={(v) => marcar([c.id], v)}
      />
   );

   return (
      <Dialog
         open
         onOpenChange={fechar}
         dismissible={!gravando}
         closeOnOutsideClick={selecao.length === 0}
      >
         <DialogContent size="3xl">
            <DialogHeader className="px-5 py-3.5">
               <DialogTitle className="sm:text-base">
                  Associar etapas
               </DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-2 border-b border-slate-200 px-3.5 py-2.5 md:flex-row md:items-center md:gap-3">
               <div className="shrink-0 md:w-48">
                  <NativeSelect
                     aria-label="Aeronave"
                     value={anv}
                     onChange={(e) => setFiltroAnv(e.target.value)}
                  >
                     <option value="">Todas as aeronaves</option>
                     {anvs.map((a) => (
                        <option key={a} value={a}>
                           {a} ({candidatas.filter((c) => c.anv === a).length})
                        </option>
                     ))}
                  </NativeSelect>
               </div>
               <p className="text-xs text-slate-500">
                  Voos de {isoDateToShort(op.data_inicio)} a{" "}
                  {isoDateToShort(op.data_fim)}. Os que já são de outra operação
                  ficam bloqueados.
               </p>
            </div>
            <DialogBody className="h-[50dvh] p-0">
               {isError && data && (
                  <StaleNotice
                     message="Não foi possível atualizar as etapas"
                     onRetry={refetch}
                     retrying={isFetching}
                     className="m-2"
                  />
               )}
               {!data ? (
                  isError ? (
                     <ErrorState
                        embedded
                        compact
                        title="Não foi possível carregar as etapas candidatas"
                        error={error}
                        onRetry={refetch}
                        retrying={isFetching}
                     />
                  ) : (
                     <div role="status" className="space-y-3 p-3.5">
                        <span className="sr-only">Carregando etapas…</span>
                        {Array.from({ length: 6 }, (_, i) => (
                           <Skeleton key={i} className="h-5 w-full" />
                        ))}
                     </div>
                  )
               ) : visiveis.length === 0 ? (
                  <p className="p-6 text-center text-xs text-slate-500">
                     Nenhuma etapa candidata no período.
                  </p>
               ) : (
                  <>
                     <div className="md:hidden">
                        <label className="flex min-h-[24px] items-center gap-3 border-b border-slate-200 bg-gray-50 px-3.5 py-2 text-xs font-semibold text-slate-700">
                           {caixaDeTodas}
                           Marcar todas
                        </label>
                        <ul className="divide-y divide-slate-100">
                           {visiveis.map((c) => (
                              <li key={c.id}>
                                 <label className="flex items-center gap-3 px-3.5 py-2 text-xs">
                                    {caixa(c)}
                                    <span className="min-w-0 flex-1 space-y-0.5">
                                       <span className="flex justify-between gap-2 font-bold text-slate-900">
                                          <span>
                                             {c.origem} → {c.destino}
                                          </span>
                                          <span className="tabular-nums">
                                             {minutesToTime(c.tvoo)}
                                          </span>
                                       </span>
                                       <span className="flex justify-between gap-2 text-slate-500 tabular-nums">
                                          <span>
                                             {isoDateToShort(c.data)} ·{" "}
                                             {formatTime(c.dep)} –{" "}
                                             {formatTime(c.arr)}
                                          </span>
                                          <span>{c.anv}</span>
                                       </span>
                                       {c.bloqueada && <Bloqueada />}
                                    </span>
                                 </label>
                              </li>
                           ))}
                        </ul>
                     </div>
                     <Table
                        containerClassName="max-md:hidden overflow-visible"
                        // Largura fixa: as colunas de dados dividem o espaço
                        // por igual, sem depender do título de cada uma.
                        className="table-fixed text-center text-slate-700 [--cell-px:--spacing(2)]"
                     >
                        <TableHeader className="sticky top-0 z-10">
                           <TableRow>
                              <TableHead className="w-10 text-left">
                                 {caixaDeTodas}
                              </TableHead>
                              {COLUNAS.map((coluna) => (
                                 <TableHead key={coluna}>{coluna}</TableHead>
                              ))}
                              {temBloqueada && (
                                 <TableHead className="w-32">
                                    <span className="sr-only">Bloqueio</span>
                                 </TableHead>
                              )}
                           </TableRow>
                        </TableHeader>
                        <TableBody>
                           {visiveis.map((c) => (
                              <TableRow key={c.id} className="tabular-nums">
                                 <TableCell className="text-left">
                                    {caixa(c)}
                                 </TableCell>
                                 <TableCell>{isoDateToShort(c.data)}</TableCell>
                                 <TableCell className="font-bold text-slate-900">
                                    {c.origem}
                                 </TableCell>
                                 <TableCell className="font-bold text-slate-900">
                                    {c.destino}
                                 </TableCell>
                                 <TableCell>{formatTime(c.dep)}</TableCell>
                                 <TableCell>{formatTime(c.arr)}</TableCell>
                                 <TableCell className="font-bold text-slate-900">
                                    {minutesToTime(c.tvoo)}
                                 </TableCell>
                                 <TableCell>{c.anv}</TableCell>
                                 {temBloqueada && (
                                    <TableCell>
                                       {c.bloqueada && <Bloqueada />}
                                    </TableCell>
                                 )}
                              </TableRow>
                           ))}
                        </TableBody>
                     </Table>
                  </>
               )}
            </DialogBody>
            <DialogFooter className="items-center">
               <p
                  role="status"
                  className="mr-auto text-xs text-slate-600 tabular-nums"
               >
                  <b className="text-slate-900">{selecao.length}</b>
                  <span className="max-md:sr-only">
                     {" "}
                     {selecao.length === 1 ? "etapa" : "etapas"}
                  </span>{" "}
                  · <b className="text-slate-900">{horas}</b>
                  <span className="max-md:sr-only"> de voo</span>
               </p>
               <Button
                  variant="outline"
                  size="sm"
                  onClick={fechar}
                  disabled={gravando}
               >
                  Cancelar
               </Button>
               <Button
                  size="sm"
                  onClick={gravar}
                  disabled={selecao.length === 0 || gravando}
                  aria-busy={gravando}
               >
                  {gravando && <Spinner />}
                  {gravando ? (
                     "Associando…"
                  ) : (
                     <span>
                        Associar{selecao.length > 0 && ` ${selecao.length}`}{" "}
                        <span className="max-md:sr-only">
                           {selecao.length === 1 ? "etapa" : "etapas"}
                        </span>
                     </span>
                  )}
               </Button>
            </DialogFooter>
            <ConfirmModal
               show={descartando}
               title="Descartar alterações?"
               description="A seleção de etapas será perdida."
               confirmButtonText="Descartar"
               cancelButtonText="Continuar editando"
               onClose={() => setDescartando(false)}
               onConfirm={onClose}
            />
         </DialogContent>
      </Dialog>
   );
}
