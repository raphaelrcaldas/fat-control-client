"use client";

import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { useToast } from "@/app/context/toast";
import { CampoMilitar } from "@/components/busca/CampoMilitar";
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
import { Field } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/spinner";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useAddPessoalLote, useFaltantes } from "@/hooks/queries/useOperacoes";
import { cn } from "@/lib/utils";
import type {
   OperacaoDetail,
   PessoalFaltante,
} from "services/routes/ops/operacoes";
import { formatSaveError } from "utils/apiErrors";
import { daysInclusive, isoDateToShort } from "utils/dateHandler";
import { contar } from "utils/plural";
import type { PessoalFormData } from "../schemas/operacaoSchema";
import { CamposPeriodo, ROTULOS } from "./PessoalFormModal";

/** O mesmo teto do `POST /pessoal/lote`. */
const LIMITE = 200;

/** Da lista de quem voou, ou escolhido na busca (sem as datas de voo). */
type Escolhivel = Pick<PessoalFaltante, "user_id" | "p_g" | "nome_guerra"> &
   Partial<PessoalFaltante>;

const voou = ({ primeiro_voo, ultimo_voo }: Escolhivel) =>
   primeiro_voo === ultimo_voo
      ? `voou ${isoDateToShort(primeiro_voo)}`
      : `voou ${isoDateToShort(primeiro_voo)} – ${isoDateToShort(ultimo_voo)}`;

export function AssociarMilitaresModal({
   op,
   onAssociado,
   onClose,
}: {
   op: OperacaoDetail;
   /** O que abriu a janela pode sumir. */
   onAssociado: () => void;
   onClose: () => void;
}) {
   const { push } = useToast();
   const { data, isError, isFetching, error, refetch } = useFaltantes(
      op.id,
      true
   );
   const associar = useAddPessoalLote(op.id);
   const [marcados, setMarcados] = useState<Set<number>>(new Set());
   const [buscados, setBuscados] = useState<Escolhivel[]>([]);
   const [descartando, setDescartando] = useState(false);
   // `isPending` só trava depois do render; dois cliques juntos passariam.
   const enviando = useRef(false);
   const form = useForm<PessoalFormData>({
      defaultValues: {
         user_id: 0,
         data_ingresso: op.data_inicio,
         data_regresso: op.data_fim,
      },
   });
   const [func, sit, ingresso, regresso] = useWatch({
      control: form.control,
      name: ["func", "sit", "data_ingresso", "data_regresso"],
   });

   const faltantes: Escolhivel[] = data ?? [];
   const lista = [
      ...buscados.filter(
         (b) => !faltantes.some((f) => f.user_id === b.user_id)
      ),
      ...faltantes,
   ];
   // Quem saiu da lista numa releitura não conta.
   const selecao = lista
      .filter((m) => marcados.has(m.user_id))
      .map((m) => m.user_id);
   const todos =
      faltantes.length > 0 && faltantes.every((m) => marcados.has(m.user_id));
   const gravando = associar.isPending;
   const excedeu = selecao.length > LIMITE;
   const impedimento =
      selecao.length === 0
         ? "Marque ao menos um militar"
         : excedeu
           ? `No máximo ${LIMITE} por vez`
           : !func
             ? "Escolha a função"
             : !sit
               ? "Escolha a situação"
               : daysInclusive(ingresso, regresso) === null
                 ? "Corrija o período"
                 : undefined;
   const alterado = selecao.length > 0 || form.formState.isDirty;

   const marcar = (ids: number[], marcar: boolean) =>
      setMarcados((atual) => {
         const proximos = new Set(atual);
         for (const id of ids) {
            if (marcar) proximos.add(id);
            else proximos.delete(id);
         }
         return proximos;
      });

   const fechar = () => (alterado ? setDescartando(true) : onClose());

   async function gravar() {
      if (enviando.current) return;
      enviando.current = true;
      try {
         const { data: resultado } = await associar.mutateAsync({
            user_ids: selecao,
            func,
            sit,
            data_ingresso: ingresso,
            data_regresso: regresso,
         });
         push({
            message: contar(resultado?.adicionados ?? selecao.length, [
               "militar associado",
               "militares associados",
            ]),
            type: "success",
         });
         onAssociado();
         onClose();
      } catch (err: unknown) {
         push({
            message: formatSaveError(err, "Erro ao associar", {
               fields: { ...ROTULOS, user_ids: "Militares" },
            }),
            type: "error",
         });
         enviando.current = false;
      }
   }

   return (
      <Dialog
         open
         onOpenChange={fechar}
         dismissible={!gravando}
         closeOnOutsideClick={!alterado}
      >
         <DialogContent>
            <DialogHeader className="px-5 py-3.5">
               <DialogTitle className="sm:text-base">
                  Associar militares
               </DialogTitle>
            </DialogHeader>
            <DialogBody className="px-5 py-4">
               <fieldset disabled={gravando} className="min-w-0 space-y-3.5">
                  <Field id="militares" label="Militares">
                     <CampoMilitar
                        value={null}
                        jaIncluidos={selecao}
                        onChange={(u) => {
                           setBuscados((atual) => [
                              {
                                 user_id: u.id,
                                 p_g: u.p_g,
                                 nome_guerra: u.nome_guerra,
                              },
                              ...atual.filter((b) => b.user_id !== u.id),
                           ]);
                           marcar([u.id], true);
                        }}
                     />
                  </Field>

                  {isError &&
                     (data ? (
                        <StaleNotice
                           message="Não foi possível atualizar quem voou"
                           onRetry={refetch}
                           retrying={isFetching}
                        />
                     ) : (
                        <ErrorState
                           embedded
                           compact
                           title="Não foi possível carregar quem voou"
                           error={error}
                           onRetry={refetch}
                           retrying={isFetching}
                        />
                     ))}
                  {!data && !isError && (
                     <div role="status">
                        <span className="sr-only">Carregando quem voou…</span>
                        <div aria-hidden className="space-y-2">
                           <Skeleton className="h-8 w-full" />
                           <Skeleton className="h-36 w-full" />
                        </div>
                     </div>
                  )}
                  {lista.length > 0 && (
                     <div className="overflow-hidden rounded border border-slate-200 text-xs">
                        {faltantes.length > 0 && (
                           <label className="flex items-center gap-3 border-b border-slate-200 bg-gray-50 px-3 py-1.5 font-semibold text-slate-700">
                              <Checkbox
                                 aria-label="Marcar todos os que voaram"
                                 checked={todos}
                                 indeterminate={
                                    !todos &&
                                    faltantes.some((m) =>
                                       marcados.has(m.user_id)
                                    )
                                 }
                                 disabled={gravando}
                                 onCheckedChange={(v) =>
                                    marcar(
                                       faltantes.map((m) => m.user_id),
                                       v
                                    )
                                 }
                              />
                              <span className="min-w-0 flex-1 truncate">
                                 Voaram e não estão no efetivo
                              </span>
                              <span className="font-normal tabular-nums">
                                 {faltantes.length}
                              </span>
                           </label>
                        )}
                        <ul className="max-h-52 divide-y divide-slate-100 overflow-y-auto">
                           {lista.map((m) => (
                              <li key={m.user_id}>
                                 <label className="flex cursor-pointer items-center gap-3 px-3 py-1.5">
                                    <Checkbox
                                       aria-label={`${m.p_g} ${m.nome_guerra}`.toUpperCase()}
                                       checked={marcados.has(m.user_id)}
                                       disabled={gravando}
                                       onCheckedChange={(v) =>
                                          marcar([m.user_id], v)
                                       }
                                    />
                                    <span
                                       className="min-w-0 flex-1 truncate font-bold text-slate-900"
                                       title={`${m.p_g} ${m.nome_guerra}`.toUpperCase()}
                                    >
                                       <span className="uppercase">
                                          {m.p_g}
                                       </span>{" "}
                                       <span className="capitalize">
                                          {m.nome_guerra}
                                       </span>
                                    </span>
                                    {m.primeiro_voo && (
                                       <span className="whitespace-nowrap text-slate-600 tabular-nums">
                                          {voou(m)}
                                       </span>
                                    )}
                                 </label>
                              </li>
                           ))}
                        </ul>
                     </div>
                  )}

                  <CamposPeriodo form={form} porMilitar />
               </fieldset>
            </DialogBody>
            <DialogFooter className="flex-wrap items-center gap-2">
               <p
                  role="status"
                  className={cn(
                     "mr-auto text-xs empty:hidden max-md:basis-full!",
                     excedeu ? "text-red-600" : "text-slate-600"
                  )}
               >
                  {!gravando && impedimento}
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
                  disabled={!!impedimento || gravando}
                  aria-busy={gravando}
               >
                  {gravando && <Spinner />}
                  {gravando
                     ? "Associando…"
                     : selecao.length > 0
                       ? `Associar ${selecao.length}`
                       : "Associar"}
               </Button>
            </DialogFooter>
            <ConfirmModal
               show={descartando}
               title="Descartar alterações?"
               description="O que você preencheu será perdido."
               confirmButtonText="Descartar"
               cancelButtonText="Continuar editando"
               onClose={() => setDescartando(false)}
               onConfirm={onClose}
            />
         </DialogContent>
      </Dialog>
   );
}
