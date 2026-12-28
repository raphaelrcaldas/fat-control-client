"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useToast } from "@/app/context/toast";
import OrfaosBanner from "@/components/orfaos/OrfaosBanner";
import { Button } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { useEqualizacao, useEqualizarQuads } from "@/hooks/queries";
import type { QuadParams } from "services/routes/quads";
import { isoDateToString } from "utils/dateHandler";
import { contar } from "utils/plural";
import { sortQuads, type QuadOrdem } from "../utils/sortQuads";
import { NomeTripulante } from "./NomeQuadrinho";

/**
 * Sugere apagar a sobra que todos têm em comum no quadrinho aberto. A conta é da
 * API; aqui só se confere e confirma. Vale para o quadro inteiro: tirar só de
 * alguns mudaria a diferença entre eles.
 */
export function QuadsEqualizarAlert({
   params,
   ordem,
   contexto,
}: {
   params: QuadParams;
   ordem: QuadOrdem;
   /** Função e quadrinho, no topo da janela. */
   contexto: ReactNode;
}) {
   const { data, isError, isFetching, refetch } = useEqualizacao(params);
   const equalizar = useEqualizarQuads(params);
   const { push } = useToast();
   const [aberta, setAberta] = useState(false);
   const cancelarRef = useRef<HTMLButtonElement>(null);
   // O segundo de dois cliques chega antes de o botão desabilitar.
   const emCurso = useRef(false);

   const cada = data?.por_tripulante ?? 0;
   const itens = sortQuads(data?.itens ?? [], ordem);
   const minimo = Math.min(...itens.map(({ total }) => total));
   const apagando = equalizar.isPending;

   function fechar() {
      setAberta(false);
      // O aviso, com o botão que abriu a janela, saiu da tela.
      setTimeout(() => document.getElementById("quad_table")?.focus());
   }

   // A sobra acabou com a janela aberta (outra pessoa equalizou antes). Só
   // escondê-la a faria reabrir sozinha quando houvesse sugestão de novo.
   const semSobra = aberta && cada === 0 && !apagando;
   useEffect(() => {
      if (semSobra) fechar();
   }, [semSobra]);

   async function confirmar() {
      if (emCurso.current) return;
      emCurso.current = true;
      const total = data!.ids.length;
      try {
         await equalizar.mutateAsync(data!.ids);
         push({
            message: `${contar(total, ["quadrinho removido", "quadrinhos removidos"])}, ${cada} de cada tripulante`,
            type: "success",
         });
         fechar();
      } catch (err: unknown) {
         push({
            message: err instanceof Error ? err.message : "Erro ao equalizar",
            type: "error",
         });
      } finally {
         emCurso.current = false;
      }
   }

   return (
      <>
         <OrfaosBanner
            tone="info"
            count={cada}
            message={
               <>
                  <span className="max-sm:hidden">
                     Todos têm pelo menos {minimo} quadrinhos:{" "}
                  </span>
                  <strong>{cada}</strong>
                  <span className="sm:hidden"> quadrinhos</span> podem sair de
                  cada tripulante
                  <span className="max-sm:hidden">
                     {" "}
                     sem mudar a diferença entre eles
                  </span>
                  .
               </>
            }
            textoBotao="Revisar e equalizar"
            onReview={() => setAberta(true)}
            isError={isError && !data}
            errorMessage="Não foi possível verificar se há quadrinhos a equalizar"
            onRetry={() => refetch()}
            isRetrying={isFetching}
         />

         <Dialog
            open={aberta && cada > 0}
            onOpenChange={setAberta}
            dismissible={!apagando}
         >
            <DialogContent size="2xl" initialFocus={cancelarRef}>
               <DialogHeader className="px-5 py-3.5">
                  <DialogTitle className="sm:text-base">
                     Equalizar quadrinhos
                  </DialogTitle>
                  <DialogDescription>
                     <p className="text-foreground font-semibold">{contexto}</p>
                     Saem {cada} de cada tripulante, e quem tem menos fica com{" "}
                     {minimo - cada}. Saem primeiro os lastros, depois as datas
                     mais antigas. Esta ação não pode ser desfeita.
                  </DialogDescription>
               </DialogHeader>
               <DialogBody className="p-0">
                  <Table
                     className="tabular-nums [--cell-px:--spacing(5)] sm:[--cell-px:--spacing(4)]"
                     containerClassName="overflow-visible"
                  >
                     <TableHeader className="sticky top-0 z-10 normal-case">
                        <TableRow>
                           <TableHead>Tripulante</TableHead>
                           <TableHead className="text-right">Hoje</TableHead>
                           <TableHead className="text-right max-sm:hidden">
                              Lastros
                           </TableHead>
                           <TableHead className="text-right max-sm:hidden">
                              Datas
                           </TableHead>
                           <TableHead className="text-right">Fica</TableHead>
                        </TableRow>
                     </TableHeader>
                     <TableBody>
                        {itens.map(({ trip, total, lastros, datas, ate }) => {
                           const texto = datas
                              ? `${datas} (até ${isoDateToString(ate!)})`
                              : "—";
                           return (
                              <TableRow key={trip.id}>
                                 <TableCell>
                                    <span className="font-medium text-gray-900">
                                       <NomeTripulante trip={trip} />
                                    </span>
                                    <span className="block sm:hidden">
                                       {[
                                          lastros > 0 &&
                                             contar(lastros, [
                                                "lastro",
                                                "lastros",
                                             ]),
                                          datas > 0 &&
                                             `${contar(datas, ["data", "datas"])} até ${isoDateToString(ate!)}`,
                                       ]
                                          .filter(Boolean)
                                          .join(" · ")}
                                    </span>
                                 </TableCell>
                                 <TableCell className="text-right">
                                    {total}
                                 </TableCell>
                                 <TableCell className="text-right max-sm:hidden">
                                    {lastros || "—"}
                                 </TableCell>
                                 <TableCell className="text-right whitespace-nowrap max-sm:hidden">
                                    {texto}
                                 </TableCell>
                                 <TableCell className="text-right font-semibold text-gray-900">
                                    {total - cada}
                                 </TableCell>
                              </TableRow>
                           );
                        })}
                     </TableBody>
                  </Table>
               </DialogBody>
               <DialogFooter className="flex-wrap items-center">
                  <span className="mr-auto text-xs text-gray-600 max-md:basis-full">
                     {contar(data?.ids.length ?? 0, [
                        "quadrinho",
                        "quadrinhos",
                     ])}
                     <span className="max-sm:hidden">
                        {" "}
                        de {contar(itens.length, ["tripulante", "tripulantes"])}
                     </span>
                  </span>
                  <Button
                     ref={cancelarRef}
                     variant="outline"
                     size="sm"
                     disabled={apagando}
                     onClick={() => setAberta(false)}
                  >
                     Cancelar
                  </Button>
                  <Button
                     variant="destructive-solid"
                     size="sm"
                     disabled={apagando}
                     aria-busy={apagando}
                     onClick={confirmar}
                  >
                     {apagando && <Spinner />}
                     {apagando ? "Excluindo…" : `Excluir ${data?.ids.length}`}
                  </Button>
               </DialogFooter>
            </DialogContent>
         </Dialog>
      </>
   );
}
