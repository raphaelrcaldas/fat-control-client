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
import { useSubprogramas } from "@/hooks/queries/useSubprogramas";
import {
   FuncBadge,
   TipoBadge,
} from "../../subprogramas/components/SubprogramaBadges";
import { PaopSubprogramasListSkeleton } from "./PaopSubprogramasListSkeleton";

interface PaopSubprogramasModalProps {
   show: boolean;
   ano: number;
   /** Subprogramas já no plano. */
   selecionadosIniciais: number[];
   /** Com matrícula: o backend recusa a remoção, então nem oferece. */
   bloqueados: number[];
   isSaving: boolean;
   onClose: () => void;
   onSubmit: (subprogramaIds: number[]) => void;
}

export function PaopSubprogramasModal({
   show,
   ano,
   selecionadosIniciais,
   bloqueados,
   isSaving,
   onClose,
   onSubmit,
}: PaopSubprogramasModalProps) {
   const { data, isLoading, isError, isFetching, refetch } = useSubprogramas();
   const subprogramas = useMemo(() => data ?? [], [data]);
   // Com a lista em cache, uma atualização que falha não a tira da tela.
   const semDados = isError && !data;
   // Guarda só o que a pessoa mudou, e não a relação inteira: se o plano
   // recarregar com a janela aberta, o que entrou nele não é removido ao salvar.
   const [escolhas, setEscolhas] = useState<Record<number, boolean>>({});
   const [busca, setBusca] = useState("");

   useEffect(() => {
      if (!show) return;
      setEscolhas({});
      setBusca("");
   }, [show]);

   const filtrados = useMemo(() => {
      const termo = busca.trim().toLowerCase();
      if (termo === "") return subprogramas;
      return subprogramas.filter(
         (s) =>
            s.codigo.toLowerCase().includes(termo) ||
            s.descricao.toLowerCase().includes(termo)
      );
   }, [subprogramas, busca]);

   const marcados = [
      ...new Set([
         ...selecionadosIniciais,
         ...Object.keys(escolhas).map(Number),
      ]),
   ].filter((id) => escolhas[id] ?? selecionadosIniciais.includes(id));

   const alterado =
      marcados.length !== selecionadosIniciais.length ||
      selecionadosIniciais.some((id) => !marcados.includes(id));

   function alternar(id: number) {
      setEscolhas((atual) => ({ ...atual, [id]: !marcados.includes(id) }));
   }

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
         size="2xl"
         dismissible={!isSaving}
      >
         <ModalHeader>
            <span className="block text-base sm:text-lg">
               Subprogramas do PAOP {ano}
            </span>
         </ModalHeader>
         <ModalBody>
            <div className="space-y-3">
               <TextInput
                  icon={IoMdSearch}
                  placeholder="buscar por código ou descrição…"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  sizing="sm"
                  theme={CAMPO_COMPACTO}
               />

               {isError && data && (
                  <StaleNotice
                     message="Lista desatualizada"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               )}

               {isLoading ? (
                  <PaopSubprogramasListSkeleton />
               ) : semDados ? (
                  <ErrorState
                     embedded
                     compact
                     title="Não foi possível carregar os subprogramas"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               ) : subprogramas.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                     A unidade ainda não tem subprograma cadastrado.
                  </p>
               ) : filtrados.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                     Nenhum subprograma para essa busca.
                  </p>
               ) : (
                  <ul className="max-h-[50vh] space-y-1 overflow-y-auto">
                     {filtrados.map((subprograma) => {
                        const bloqueado = bloqueados.includes(subprograma.id);
                        return (
                           <li key={subprograma.id}>
                              <Label
                                 htmlFor={`sp-${subprograma.id}`}
                                 className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 rounded border border-slate-200 p-2 hover:bg-slate-50 sm:flex-nowrap"
                              >
                                 <Checkbox
                                    id={`sp-${subprograma.id}`}
                                    color="primary"
                                    checked={marcados.includes(subprograma.id)}
                                    disabled={bloqueado}
                                    onChange={() => alternar(subprograma.id)}
                                 />
                                 <span className="font-mono text-xs font-bold whitespace-nowrap text-slate-800">
                                    {subprograma.codigo}
                                 </span>
                                 <span
                                    title={subprograma.descricao}
                                    className="min-w-0 flex-1 basis-24 truncate text-xs text-slate-700 sm:basis-0"
                                 >
                                    {subprograma.descricao}
                                 </span>
                                 {/* abaixo de sm os selos descem juntos */}
                                 <span className="ml-auto flex shrink-0 gap-2 sm:gap-3">
                                    <TipoBadge tipo={subprograma.tipo} />
                                    <FuncBadge func={subprograma.func} />
                                 </span>
                              </Label>
                              {bloqueado && (
                                 <p className="mt-0.5 ml-9 text-xs text-slate-500">
                                    Tem tripulante matriculado — desmatricule
                                    antes de tirar do plano.
                                 </p>
                              )}
                           </li>
                        );
                     })}
                  </ul>
               )}
            </div>
         </ModalBody>
         <ModalFooter>
            <Button
               size="sm"
               className="text-xs"
               color="primary"
               disabled={isSaving || isLoading || semDados}
               onClick={() => onSubmit(marcados)}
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
         </ModalFooter>
      </Modal>
   );
}
