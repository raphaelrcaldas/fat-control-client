"use client";

import { useRef, useState } from "react";
import { FaPlus } from "react-icons/fa6";
import { HiPencil, HiTrash } from "react-icons/hi";
import { TbSquareOff } from "react-icons/tb";
import { useQuadsContext } from "@/app/(home)/context/quads";
import { PermBased, usePermBased } from "@/app/(home)/hooks/usePermBased";
import { useToast } from "@/app/context/toast";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { useDeleteQuad, useQuadsByTrip } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import type { Quad } from "services/routes/quads";
import type { CrewMember } from "services/routes/trips";
import { contar, plural } from "utils/plural";
import { quadDisplayValue } from "../utils/quadDisplay";
import { NomeQuadrinho, NomeTripulante } from "./NomeQuadrinho";
import { QuadForm } from "./QuadForm";

interface QuadsTripProps {
   trip: CrewMember;
   totalQuads: number;
   groupName: string;
   typeName: string;
}

/** Trigrama e contagem do tripulante; abre a lista completa dele. */
export function QuadsTrip(props: QuadsTripProps) {
   const { trip, totalQuads } = props;
   const [aberta, setAberta] = useState(false);

   return (
      <>
         {/* Largura fixa e conteúdo preso nas duas pontas: o trigrama cai no
             mesmo x em todas as linhas, com um ou com três dígitos. */}
         <Button
            variant="outline"
            size="xs"
            className="w-16 justify-between gap-1 rounded px-1 uppercase"
            onClick={() => setAberta(true)}
            aria-label={`${trip.trig} ${contar(totalQuads, ["quadrinho", "quadrinhos"])} — ver lista de ${trip.user.posto.short} ${trip.user.nome_guerra}`}
         >
            <span className="flex-1 text-center">{trip.trig}</span>{" "}
            <span
               aria-hidden
               className={cn(
                  "min-w-5 shrink-0 rounded px-1 py-0.5 text-center font-mono text-[11px] font-bold",
                  totalQuads > 0
                     ? "bg-slate-200 text-slate-800"
                     : "text-slate-500"
               )}
            >
               {totalQuads}
            </span>
         </Button>
         {aberta && (
            <ListaDoTripulante {...props} onClose={() => setAberta(false)} />
         )}
      </>
   );
}

function ListaDoTripulante({
   trip,
   groupName,
   typeName,
   onClose,
}: QuadsTripProps & { onClose: () => void }) {
   const { quadType } = useQuadsContext();
   const { push } = useToast();
   const { hasPerm } = usePermBased();
   // Marcar só serve para excluir.
   const podeExcluir = hasPerm("ops.quadrinhos", "delete");
   const podeEditar = hasPerm("ops.quadrinhos", "update");

   const { data, isError, isFetching, refetch } = useQuadsByTrip(
      trip.id,
      quadType
   );
   const exclusao = useDeleteQuad();
   const [marcados, setMarcados] = useState<number[]>([]);
   const [formulario, setFormulario] = useState<Quad | "novo" | null>(null);
   const [perguntando, setPerguntando] = useState(false);
   const adicionarRef = useRef<HTMLButtonElement>(null);

   const quads = data ?? [];
   const ids = quads.map(({ id }) => id!);
   // Só o que ainda está na lista: a releitura pode tirar dela um marcado.
   const selecionados = marcados.filter((id) => ids.includes(id));
   const n = selecionados.length;
   const todos = n > 0 && n === ids.length;
   const quadrinho = <NomeQuadrinho grupo={groupName} tipo={typeName} />;

   async function excluir() {
      try {
         await exclusao.mutateAsync(selecionados);
         push({
            message: contar(n, ["quadrinho excluído", "quadrinhos excluídos"]),
            type: "success",
         });
         setMarcados([]);
      } catch (err: unknown) {
         push({
            message: err instanceof Error ? err.message : "Erro ao excluir",
            type: "error",
         });
      }
      setPerguntando(false);
      // O botão Excluir some com a seleção.
      setTimeout(() => adicionarRef.current?.focus());
   }

   return (
      <Dialog open onOpenChange={onClose} dismissible={!exclusao.isPending}>
         <DialogContent>
            <DialogHeader className="px-5 py-3.5">
               <DialogTitle className="sm:text-base">
                  <NomeTripulante trip={trip} />
               </DialogTitle>
               <DialogDescription>
                  {quadrinho}
                  {data &&
                     ` · ${contar(ids.length, ["quadrinho", "quadrinhos"])}`}
               </DialogDescription>
            </DialogHeader>

            <DialogBody className="p-0">
               {isError && data && (
                  <StaleNotice
                     className="m-2"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               )}
               {isError && !data ? (
                  <ErrorState
                     embedded
                     compact
                     title="Não foi possível carregar os quadrinhos"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               ) : !data ? (
                  <div role="status" className="space-y-2 px-5 py-3">
                     <span className="sr-only">Carregando quadrinhos…</span>
                     {Array.from({ length: 6 }, (_, i) => (
                        <Skeleton key={i} className="h-8 w-full" />
                     ))}
                  </div>
               ) : quads.length === 0 ? (
                  <p className="flex items-center justify-center gap-2 px-5 py-7 text-xs text-gray-600">
                     <TbSquareOff aria-hidden className="size-5 shrink-0" />
                     Nenhum quadrinho registrado
                  </p>
               ) : (
                  <Table
                     className="[--cell-px:--spacing(3)] [&_:is(td,th):first-child]:pl-5 [&_:is(td,th):last-child]:pr-5"
                     containerClassName="overflow-visible"
                  >
                     <TableHeader className="sticky top-0 z-10 normal-case">
                        <TableRow>
                           {podeExcluir && (
                              <TableHead className="w-px">
                                 <Checkbox
                                    checked={todos}
                                    indeterminate={n > 0 && !todos}
                                    onCheckedChange={() =>
                                       setMarcados(todos ? [] : ids)
                                    }
                                    aria-label="Selecionar todos"
                                 />
                              </TableHead>
                           )}
                           <TableHead className="w-px">Data</TableHead>
                           <TableHead>Observações</TableHead>
                           {podeEditar && (
                              <TableHead className="w-px">
                                 <span className="sr-only">Ações</span>
                              </TableHead>
                           )}
                        </TableRow>
                     </TableHeader>
                     <TableBody>
                        {quads.map((quad) => {
                           const id = quad.id!;
                           const valor = quadDisplayValue(quad);
                           return (
                              <TableRow
                                 key={id}
                                 className="has-data-checked:bg-primary-50"
                              >
                                 {podeExcluir && (
                                    <TableCell className="py-0">
                                       {/* Tocar ao lado da caixa também marca. */}
                                       <label className="-ml-5 flex h-9 cursor-pointer items-center pr-3 pl-5">
                                          <Checkbox
                                             checked={selecionados.includes(id)}
                                             onCheckedChange={(marcar) =>
                                                setMarcados(
                                                   marcar
                                                      ? [...selecionados, id]
                                                      : selecionados.filter(
                                                           (x) => x !== id
                                                        )
                                                )
                                             }
                                             aria-label={`Selecionar quadrinho ${valor}`}
                                          />
                                       </label>
                                    </TableCell>
                                 )}
                                 <TableCell
                                    className={cn(
                                       "font-medium whitespace-nowrap tabular-nums",
                                       quad.value && "text-gray-900"
                                    )}
                                 >
                                    {valor}
                                 </TableCell>
                                 <TableCell className="wrap-anywhere text-gray-700">
                                    {quad.description}
                                 </TableCell>
                                 {podeEditar && (
                                    <TableCell className="py-0.5">
                                       {quad.value && (
                                          <Button
                                             variant="ghost"
                                             size="icon"
                                             className="size-8"
                                             aria-label={`Editar quadrinho ${valor}`}
                                             onClick={() => setFormulario(quad)}
                                          >
                                             <HiPencil />
                                          </Button>
                                       )}
                                    </TableCell>
                                 )}
                              </TableRow>
                           );
                        })}
                     </TableBody>
                  </Table>
               )}
            </DialogBody>

            <DialogFooter className="items-center">
               <span
                  aria-live="polite"
                  className="mr-auto text-xs text-gray-600"
               >
                  {n > 0 &&
                     `${n} de ${ids.length} ${plural(n, ["selecionado", "selecionados"])}`}
               </span>
               {n > 0 && (
                  <Button
                     variant="outline"
                     size="sm"
                     className="text-destructive"
                     onClick={() => setPerguntando(true)}
                  >
                     <HiTrash />
                     Excluir ({n})
                  </Button>
               )}
               <PermBased resource="ops.quadrinhos" requiredPerm="create">
                  <Button
                     ref={adicionarRef}
                     size="sm"
                     onClick={() => setFormulario("novo")}
                  >
                     <FaPlus />
                     Adicionar
                  </Button>
               </PermBased>
            </DialogFooter>

            {formulario && (
               <QuadForm
                  tripId={trip.id!}
                  tipoId={quadType}
                  quad={formulario === "novo" ? undefined : formulario}
                  descricao={
                     <>
                        <NomeTripulante trip={trip} /> · {quadrinho}
                     </>
                  }
                  onClose={() => setFormulario(null)}
               />
            )}
            <ConfirmModal
               show={perguntando}
               title={n > 1 ? "Excluir quadrinhos" : "Excluir quadrinho"}
               description={
                  n > 1
                     ? `Os ${n} quadrinhos selecionados serão excluídos.`
                     : "O quadrinho selecionado será excluído."
               }
               icon={HiTrash}
               confirmButtonText="Excluir"
               isLoading={exclusao.isPending}
               onClose={() => setPerguntando(false)}
               onConfirm={excluir}
            />
         </DialogContent>
      </Dialog>
   );
}
