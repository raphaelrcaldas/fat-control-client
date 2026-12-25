"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { useEffect, useMemo, useState } from "react";
import {
   Button,
   Checkbox,
   Label,
   Modal,
   ModalBody,
   ModalFooter,
   ModalHeader,
   Spinner,
   TextInput,
} from "flowbite-react";
import { IoMdSearch } from "react-icons/io";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useAllTrips } from "@/hooks/queries/useTrips";
import { useFuncoes } from "@/hooks/queries/useFuncoes";
import type { PaopSubprogramaItem } from "services/routes/instrucao/paops";
import { MatriculaListSkeleton } from "./MatriculaListSkeleton";
import { useMarcacoes } from "../hooks/useMarcacoes";
import { EstadoPlanoAviso, type EstadoPlano } from "./EstadoPlanoAviso";

interface MatriculaModalProps {
   show: boolean;
   item: PaopSubprogramaItem | null;
   isSaving: boolean;
   plano: EstadoPlano;
   onClose: () => void;
   /** `atuais` é o conjunto do item sobre o qual a lista foi calculada. */
   onSubmit: (tripIds: number[], atuais: number[]) => void;
}

export function MatriculaModal({
   show,
   item,
   isSaving,
   plano,
   onClose,
   onSubmit,
}: MatriculaModalProps) {
   const { label } = useFuncoes();
   const func = item?.subprograma.func;

   // Mesmo recorte que o backend exige na matrícula: ativos da org, da
   // função do subprograma. Carrega todas as páginas: paginar aqui
   // esconderia gente de quem está montando a turma.
   const { data, isLoading, isError, isFetching, refetch } = useAllTrips(
      { func: func ? [func] : [], active: true },
      show && !!func
   );

   // Com a lista em cache, uma atualização que falha não a tira da tela.
   const semDados = isError && !data;

   const matriculados = item?.tripulantes.map((t) => t.trip_id) ?? [];
   const { marcados, alterado, alternar, limpar } = useMarcacoes(matriculados);
   const [busca, setBusca] = useState("");

   useEffect(() => {
      if (!show) return;
      limpar();
      setBusca("");
   }, [show, limpar]);

   const elegiveis = useMemo(
      () =>
         (data ?? []).filter(
            (t): t is typeof t & { id: number } => t.id !== undefined
         ),
      [data]
   );

   const candidatos = useMemo(() => {
      const termo = busca.trim().toLowerCase();
      if (termo === "") return elegiveis;
      return elegiveis.filter(
         (t) =>
            t.trig.toLowerCase().includes(termo) ||
            t.user.nome_guerra.toLowerCase().includes(termo) ||
            (t.user.nome_completo ?? "").toLowerCase().includes(termo)
      );
   }, [elegiveis, busca]);

   // Quem foi matriculado e depois saiu do critério (inativado, transferido,
   // trocou de função) não aparece entre os candidatos. Sem listá-lo aqui o
   // operador não teria como desmarcá-lo — e o vínculo ficaria preso.
   const foraDoCriterio = useMemo(() => {
      // Em erro a lista de elegíveis é vazia por falha, não por critério:
      // sem esta guarda todo matriculado apareceria como "fora do critério".
      if (!item || isLoading || semDados) return [];
      const ids = new Set(elegiveis.map((t) => t.id));
      return item.tripulantes.filter((t) => !ids.has(t.trip_id));
   }, [item, elegiveis, isLoading, semDados]);

   // X, Esc e clique fora perguntam antes de descartar; o Cancelar, não.
   function fechar() {
      if (
         alterado &&
         !window.confirm("Há mudanças não salvas. Sair mesmo assim?")
      )
         return;
      onClose();
   }

   return (
      <Modal
         show={show}
         onClose={isSaving ? undefined : fechar}
         size="lg"
         dismissible={!isSaving}
      >
         <ModalHeader>
            <span className="block text-base sm:text-lg">
               {item ? `Matrículas — ${item.subprograma.codigo}` : "Matrículas"}
            </span>
         </ModalHeader>
         <ModalBody>
            <div className="space-y-3">
               <p className="text-xs text-slate-500">
                  Só tripulantes ativos da função{" "}
                  <strong className="text-slate-700">
                     {func ? label(func) : ""}
                  </strong>
                  , que é a do subprograma.
               </p>

               <TextInput
                  icon={IoMdSearch}
                  placeholder="buscar por trigrama ou nome…"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  sizing="sm"
                  theme={CAMPO_COMPACTO}
               />

               {foraDoCriterio.length > 0 && (
                  <div className="space-y-1 rounded border border-amber-300 bg-amber-50 p-2">
                     <p className="text-xs text-amber-800">
                        Matriculado(s) que não atendem mais ao critério
                        (inativo, transferido ou de outra função). Permanecem no
                        subprograma até serem desmarcados.
                     </p>
                     <ul className="space-y-1">
                        {foraDoCriterio.map((trip) => (
                           <li key={trip.trip_id}>
                              <Label
                                 htmlFor={`trip-fora-${trip.trip_id}`}
                                 className="flex cursor-pointer items-center gap-3 rounded border border-amber-200 bg-white p-2"
                              >
                                 <Checkbox
                                    id={`trip-fora-${trip.trip_id}`}
                                    color="primary"
                                    checked={marcados.includes(trip.trip_id)}
                                    onChange={() => alternar(trip.trip_id)}
                                 />
                                 <span className="font-mono text-xs font-bold text-slate-800 uppercase">
                                    {trip.trig}
                                 </span>
                                 <span className="min-w-0 flex-1 truncate text-xs text-slate-700 uppercase">
                                    {trip.p_g} {trip.nome_guerra}
                                 </span>
                              </Label>
                           </li>
                        ))}
                     </ul>
                  </div>
               )}

               {isError && data && (
                  <StaleNotice
                     message="Lista desatualizada"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               )}

               {isLoading ? (
                  <MatriculaListSkeleton />
               ) : semDados ? (
                  <ErrorState
                     embedded
                     compact
                     title="Não foi possível carregar os tripulantes"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               ) : candidatos.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                     {busca.trim() === ""
                        ? "Nenhum tripulante dessa função na unidade."
                        : "Nenhum tripulante para essa busca."}
                  </p>
               ) : (
                  <ul className="max-h-[50vh] space-y-1 overflow-y-auto">
                     {candidatos.map((trip) => (
                        <li key={trip.id}>
                           <Label
                              htmlFor={`trip-${trip.id}`}
                              className="flex cursor-pointer items-center gap-3 rounded border border-slate-200 p-2 hover:bg-slate-50"
                           >
                              <Checkbox
                                 id={`trip-${trip.id}`}
                                 color="primary"
                                 checked={marcados.includes(trip.id)}
                                 onChange={() => alternar(trip.id)}
                              />
                              <span className="font-mono text-xs font-bold text-slate-800 uppercase">
                                 {trip.trig}
                              </span>
                              <span className="min-w-0 flex-1 truncate text-xs text-slate-700 uppercase">
                                 {trip.user.p_g} {trip.user.nome_guerra}
                              </span>
                           </Label>
                        </li>
                     ))}
                  </ul>
               )}

               <p className="text-xs text-slate-500 tabular-nums">
                  {marcados.length} matriculado
                  {marcados.length === 1 ? "" : "s"}
               </p>
            </div>
         </ModalBody>
         <ModalFooter>
            <Button
               size="sm"
               className="text-xs"
               color="primary"
               disabled={isSaving || isLoading || semDados || !plano.atualizado}
               onClick={() => onSubmit(marcados, matriculados)}
               aria-busy={isSaving}
            >
               {isSaving ? (
                  <>
                     <Spinner size="sm" color="white" className="mr-2" />
                     Salvando...
                  </>
               ) : (
                  "Salvar"
               )}
            </Button>
            <Button
               size="sm"
               className="text-xs"
               color="light"
               onClick={onClose}
               disabled={isSaving}
            >
               Cancelar
            </Button>
            <EstadoPlanoAviso plano={plano} />
         </ModalFooter>
      </Modal>
   );
}
