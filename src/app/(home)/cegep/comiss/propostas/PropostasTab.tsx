"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { HiPlus, HiOutlineBeaker } from "react-icons/hi";
import { usePropostas, useDeleteProposta } from "@/hooks/queries/usePropostas";
import type { PropostaListItem } from "services/routes/cegep/propostas";
import { useToast } from "@/app/context/toast";
import { PermBased } from "@/app/(home)/hooks/usePermBased";
import { HeaderAction } from "@/components/header/HeaderAction";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { getDefaultFiscalYear, getFiscalYears } from "../fiscalYears";
import { PropostasList } from "./components/PropostasList";
import { PropostasListSkeleton } from "./components/PropostasListSkeleton";
import { CreatePropostaModal } from "./components/CreatePropostaModal";
import { DeletePropostaModal } from "./components/DeletePropostaModal";

/**
 * Aba "Propostas": lista as propostas do simulador (comissionamentos contra o
 * teto orçamentário) e cuida de criar/excluir. Abrir uma proposta navega para
 * `/cegep/comiss/propostas/[id]`.
 */
export function PropostasTab() {
   const router = useRouter();
   const { push } = useToast();

   // Mesma régua da Gestão Fiscal: a aba abre no exercício corrente. Ver
   // propostas de outro ano é uma escolha explícita, não o estado inicial.
   const [ano, setAno] = useState<number>(getDefaultFiscalYear());
   const yearsRange = useMemo(() => getFiscalYears(), []);

   const {
      data: propostas,
      isLoading,
      isFetching,
      isError,
      isPlaceholderData,
      refetch,
   } = usePropostas({ ano_ref: ano });
   const deleteMutation = useDeleteProposta();

   const [showCreate, setShowCreate] = useState(false);
   const [propostaToDelete, setPropostaToDelete] =
      useState<PropostaListItem | null>(null);

   function abrirProposta(id: number) {
      router.push(`/cegep/comiss/propostas/${id}`);
   }

   async function confirmarExclusao() {
      if (!propostaToDelete) return;
      try {
         await deleteMutation.mutateAsync(propostaToDelete.id);
         setPropostaToDelete(null);
         push({
            title: "Proposta excluída",
            message: `"${propostaToDelete.nome}" foi removida.`,
            type: "success",
         });
      } catch (err: unknown) {
         const message =
            err instanceof Error ? err.message : "Erro ao excluir a proposta";
         push({ title: "Erro", message, type: "error" });
      }
   }

   const lista = propostas ?? [];
   // Lista vazia do ano anterior não diz nada sobre o escolhido.
   const carregando = isLoading || (isPlaceholderData && lista.length === 0);
   // Lista vazia: o botão primário é o do estado vazio; o da faixa recua para
   // não competir com ele. `isError` sai da conta de propósito: falha de carga
   // não é ausência de propostas.
   const vazio = !carregando && !isError && lista.length === 0;

   return (
      <div>
         <div className="flex items-center gap-2.5 border-b border-slate-200 p-3">
            <Label htmlFor="propostas-exercicio" className="font-semibold">
               Exercício
            </Label>
            <div className="w-28">
               <NativeSelect
                  id="propostas-exercicio"
                  value={ano}
                  onChange={(e) => setAno(Number(e.target.value))}
               >
                  {yearsRange.map((y) => (
                     <option key={y} value={y}>
                        {y}
                     </option>
                  ))}
               </NativeSelect>
            </div>
            <PermBased resource="cegep.comiss.propostas" requiredPerm="create">
               <HeaderAction
                  className="ml-auto"
                  icon={HiPlus}
                  label="Nova Proposta"
                  variant={vazio ? "outline" : "default"}
                  onClick={() => setShowCreate(true)}
               />
            </PermBased>
         </div>

         {carregando ? (
            <PropostasListSkeleton />
         ) : isError && !propostas ? (
            <ErrorState
               embedded
               title={`Não foi possível carregar as propostas de ${ano}`}
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : (
            // Troca de exercício mantém a lista anterior em tela e só esmaece
            // (keepPreviousData), sem piscar skeleton a cada ano.
            <div
               className={clsx(
                  "transition-opacity",
                  isFetching && "opacity-50"
               )}
            >
               {/* Refetch que falha com a lista em tela: mantém o dado e
                   avisa, sem trocar a tela pelo erro. */}
               {isError && (
                  <StaleNotice
                     className="m-3"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               )}
               {vazio ? (
                  <EmptyState
                     embedded
                     icon={HiOutlineBeaker}
                     title={`Nenhuma proposta para ${ano}.`}
                     action={
                        <PermBased
                           resource="cegep.comiss.propostas"
                           requiredPerm="create"
                        >
                           <Button
                              size="xs"
                              onClick={() => setShowCreate(true)}
                           >
                              Criar proposta para {ano}
                           </Button>
                        </PermBased>
                     }
                  />
               ) : (
                  <PropostasList
                     propostas={lista}
                     onOpen={abrirProposta}
                     onDelete={setPropostaToDelete}
                  />
               )}
            </div>
         )}

         <CreatePropostaModal
            show={showCreate}
            anoInicial={ano}
            /* Sugestão derivada do que já existe no exercício, não um rótulo
               fixo: "Proposta 4" quando três já foram criadas em 2026. */
            sugestaoNome={`Proposta ${lista.length + 1}`}
            onClose={() => setShowCreate(false)}
            onCreated={(id) => {
               setShowCreate(false);
               abrirProposta(id);
            }}
         />

         <DeletePropostaModal
            proposta={propostaToDelete}
            isDeleting={deleteMutation.isPending}
            onClose={() => setPropostaToDelete(null)}
            onConfirm={confirmarExclusao}
         />
      </div>
   );
}
