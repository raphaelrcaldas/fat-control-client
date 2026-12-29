"use client";

import { useState, type ReactNode } from "react";
import clsx from "clsx";
import { HiOutlineCalendar, HiPlus } from "react-icons/hi";

import { PermBased } from "@/app/(home)/hooks/usePermBased";
import { DateFilterInput } from "@/components/DateFilterInput";
import { MilitarDialogHeader } from "@/components/lista/CadastroDialog";
import { Button } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Field } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { INDISP_OPTIONS } from "@/constants/ops/indisponibilidades";
import { useUserIndisps } from "@/hooks/queries/useIndisps";
import type { CrewIndispList } from "services/routes/indisps";
import { addDays, dateToIso } from "utils/dateHandler";
import { useIndispModalActions } from "../../context/indispModalContext";
import { TripIndispTable } from "./TripIndispTable";
import { CemalCard, UltVooCard } from "./TripStatusCards";

/** Ano pela metade ("0002") também é uma data completa para o navegador. */
const dataPlausivel = (v: string) => v >= "1900";

/** Lista completa de um tripulante. */
export function TripIndisp({
   tripData,
   onClose,
   children,
}: {
   tripData: CrewIndispList;
   onClose: () => void;
   /** Janela aberta sobre esta. */
   children: ReactNode;
}) {
   const { trip, restricoes_derivadas, elegivel_desadaptacao } = tripData;
   const { openForm } = useIndispModalActions();

   const [padrao] = useState(() => dateToIso(addDays(new Date(), -7)));
   const [de, setDe] = useState(padrao);
   const [ate, setAte] = useState("");
   const [mtv, setMtv] = useState("");
   const filtrado = de !== padrao || ate !== "" || mtv !== "";

   // A query é a única fonte: o payload da grade traz só a janela visível, e
   // aqui a lista é filtrável por período próprio.
   const { data, isPlaceholderData, isError, isFetching, refetch } =
      useUserIndisps(trip.user.id, {
         date_from: de,
         date_to: ate || undefined,
         mtv: mtv || undefined,
      });
   const ativas = data?.filter((i) => !i.deleted_at);
   // Lista vazia do filtro anterior não responde pelo atual.
   const carregando =
      (!data && !isError) || (isPlaceholderData && !ativas?.length);

   return (
      <Dialog open onOpenChange={onClose}>
         <DialogContent size="2xl">
            {/* Só posto e nome: o restante do cadastro não entra aqui. */}
            <MilitarDialogHeader
               militar={{
                  p_g: trip.user.p_g,
                  nome_guerra: trip.user.nome_guerra,
               }}
            >
               Indisponibilidades
            </MilitarDialogHeader>
            <DialogBody className="space-y-3 px-5 py-4">
               <div className="grid grid-cols-2 gap-2">
                  <CemalCard
                     cemal={trip.cemal}
                     restricoesDerivadas={restricoes_derivadas}
                  />
                  <UltVooCard
                     dataUltVoo={trip.data_ult_voo}
                     elegivelDesadaptacao={elegivel_desadaptacao}
                     restricoesDerivadas={restricoes_derivadas}
                  />
               </div>

               <div className="grid grid-cols-2 gap-2 md:grid-cols-[1fr_1fr_1.4fr]">
                  <Field id="filtro-de" label="De">
                     <DateFilterInput
                        id="filtro-de"
                        value={de}
                        onCommit={(v) => {
                           if (!dataPlausivel(v)) return false;
                           setDe(v);
                           if (ate && v > ate) setAte(v);
                           return true;
                        }}
                     />
                  </Field>
                  <Field id="filtro-ate" label="Até">
                     <DateFilterInput
                        id="filtro-ate"
                        value={ate}
                        min={de}
                        limpavel
                        onCommit={(v) => {
                           if (v && (!dataPlausivel(v) || v < de)) return false;
                           setAte(v);
                           return true;
                        }}
                     />
                  </Field>
                  <Field
                     id="filtro-mtv"
                     label="Motivo"
                     className="col-span-2 md:col-span-1"
                  >
                     <NativeSelect
                        value={mtv}
                        onChange={(e) => setMtv(e.target.value)}
                     >
                        <option value="">Todos</option>
                        {INDISP_OPTIONS.map((option) => (
                           <option key={option.value} value={option.value}>
                              {option.label}
                           </option>
                        ))}
                     </NativeSelect>
                  </Field>
               </div>

               {/* Altura fixa: a janela não pula ao filtrar; a lista rola. */}
               <div
                  aria-busy={isFetching}
                  className={clsx(
                     "flex h-60 flex-col gap-2 transition-opacity",
                     isFetching && !carregando && "opacity-50"
                  )}
               >
                  {isError && data && (
                     <StaleNotice
                        className="shrink-0"
                        onRetry={refetch}
                        retrying={isFetching}
                     />
                  )}
                  {carregando ? (
                     <TripIndispTable trip={trip} />
                  ) : !ativas ? (
                     <ErrorState
                        compact
                        title="Não foi possível carregar as indisponibilidades"
                        onRetry={refetch}
                        retrying={isFetching}
                     />
                  ) : ativas.length > 0 ? (
                     <TripIndispTable indisps={ativas} trip={trip} />
                  ) : (
                     <EmptyState
                        icon={HiOutlineCalendar}
                        title={
                           filtrado
                              ? "Nenhuma indisponibilidade encontrada com os filtros aplicados"
                              : "Nenhuma indisponibilidade registrada"
                        }
                        action={
                           filtrado && (
                              <Button
                                 variant="outline"
                                 size="xs"
                                 onClick={() => {
                                    setDe(padrao);
                                    setAte("");
                                    setMtv("");
                                    // O botão some com o vazio.
                                    document
                                       .getElementById("filtro-de")
                                       ?.focus();
                                 }}
                              >
                                 Limpar filtros
                              </Button>
                           )
                        }
                     />
                  )}
               </div>
            </DialogBody>
            <DialogFooter className="gap-2">
               <Button variant="outline" size="sm" onClick={onClose}>
                  Fechar
               </Button>
               <PermBased requiredPerm="create" resource="ops.indisp">
                  <Button
                     size="sm"
                     onClick={() => openForm({ trip, indisp: null })}
                  >
                     <HiPlus aria-hidden />
                     Adicionar
                  </Button>
               </PermBased>
            </DialogFooter>
            {children}
         </DialogContent>
      </Dialog>
   );
}
