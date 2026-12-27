"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/app/context/toast";
import {
   useDeleteOperacao,
   useOperacao,
   useOperacaoEtapas,
   usePessoal,
} from "@/hooks/queries/useOperacoes";
import { OperacaoFetchError } from "services/routes/ops/operacoes";
import { OperacaoIdentificacao } from "../components/OperacaoIdentificacao";
import { IndicadoresGrid } from "../components/IndicadoresGrid";
import { EsforcoResumo } from "../components/EsforcoResumo";
import { SeboResumo } from "../components/SeboResumo";
import { EtapasResumo } from "../components/EtapasResumo";
import { EfetivoResumo } from "../components/EfetivoResumo";
import { EsforcoModal } from "../components/EsforcoModal";
import { SeboModal } from "../components/SeboModal";
import { EtapasModal } from "../components/EtapasModal";
import { EfetivoModal } from "../components/EfetivoModal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { OperacaoFormModal } from "../components/OperacaoFormModal";
import { AssociarEtapasModal } from "../components/AssociarEtapasModal";
import { OperacaoDetailSkeleton } from "../components/OperacaoDetailSkeleton";
import {
   agruparPessoal,
   contarPorCirculo,
} from "../components/pessoalAgrupado";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { DetailUnavailable } from "@/components/header/DetailUnavailable";

/**
 * Detalhe da operação — um dossiê.
 *
 * Coluna única, sem abas: o que estava numa aba não existia enquanto se olhava
 * outra, e o volume de cada lista só aparecia depois de clicar. Aqui cada seção
 * resume, e o rodapé de cada painel abre a lista inteira num modal.
 *
 * A divisão de papéis é o que sustenta o resto: o dossiê é leitura e não tem
 * filtro nenhum; busca, filtro e escrita vivem no modal. Foi assim que os três
 * dialetos de filtro da tela — um por aba — viraram um só.
 */
export default function OperacaoDetailPage() {
   const params = useParams<{ id: string }>();
   const router = useRouter();
   const opId = Number(params.id);

   const {
      data: op,
      isLoading,
      isFetching,
      error,
      refetch,
   } = useOperacao(opId);
   const {
      data: etapas,
      isLoading: etapasCarregando,
      isError: etapasErro,
      isFetching: etapasBuscando,
      refetch: refetchEtapas,
   } = useOperacaoEtapas(opId);
   const {
      data: pessoal,
      isLoading: pessoalCarregando,
      isError: pessoalErro,
      isFetching: pessoalBuscando,
      refetch: refetchPessoal,
   } = usePessoal(opId);
   const deleteMutation = useDeleteOperacao();
   const { push } = useToast();

   const [showEdit, setShowEdit] = useState(false);
   const [showAssociar, setShowAssociar] = useState(false);
   const [showDelete, setShowDelete] = useState(false);
   const [modal, setModal] = useState<
      "etapas" | "efetivo" | "sebo" | "esforco" | null
   >(null);

   async function handleDelete() {
      try {
         const res = await deleteMutation.mutateAsync(opId);
         push({
            title: res.ok ? "Excluída" : "Erro",
            message: res.message || "Operação excluída",
            type: res.ok ? "success" : "error",
         });
         if (res.ok) {
            router.push("/ops/operacoes");
         } else {
            setShowDelete(false);
         }
      } catch (err: unknown) {
         push({
            title: "Erro",
            message: err instanceof Error ? err.message : "Erro ao excluir",
            type: "error",
         });
         setShowDelete(false);
      }
   }

   if (isLoading) {
      return <OperacaoDetailSkeleton />;
   }

   // 404 e falha de rede pedem saídas diferentes: recarregar não faz uma
   // operação excluída voltar a existir, então lá o retry não aparece.
   // Com a operação em cache, um refetch falho não troca a tela pelo erro: o
   // dossiê fica e um aviso (abaixo) diz que pode estar defasado.
   if (!op) {
      const naoExiste =
         error instanceof OperacaoFetchError && error.status === 404;
      return (
         <DetailUnavailable
            backHref="/ops/operacoes"
            backLabel="Operações"
            eyebrow="Operações"
            title="Operação"
            notFound={naoExiste}
            notFoundTitle="Operação não encontrada"
            notFoundDescription="Ela não existe ou foi excluída. Se você chegou por um link antigo, ele não vale mais."
            errorTitle="Não foi possível carregar a operação"
            onRetry={refetch}
            retrying={isFetching}
         />
      );
   }

   const listaEtapas = etapas ?? [];
   const listaPessoal = pessoal ?? [];
   const militares = agruparPessoal(listaPessoal);
   const totalMilitares = militares.length;

   return (
      <div className="space-y-2">
         {!!error && (
            <StaleNotice
               message="Não foi possível atualizar a operação"
               onRetry={refetch}
               retrying={isFetching}
            />
         )}
         {/* Teto de largura: sem ele as tabelas esticam com a janela e a linha
             do voo se parte em blocos distantes num monitor largo. As seções
             mantêm o `id` — o link direto para uma delas continua valendo. */}
         <div className="mx-auto max-w-384">
            <div className="space-y-4">
               <section id="identificacao" className="scroll-mt-2">
                  <OperacaoIdentificacao
                     op={op}
                     onEdit={() => setShowEdit(true)}
                     onDelete={() => setShowDelete(true)}
                  />
               </section>

               <section id="indicadores" className="scroll-mt-2 space-y-2">
                  <SecaoTitulo>Indicadores</SecaoTitulo>
                  <IndicadoresGrid
                     kpis={op.kpis}
                     efetivoLoading={pessoalCarregando}
                     efetivo={pessoal ? totalMilitares : undefined}
                     circulos={
                        pessoal ? contarPorCirculo(militares) : undefined
                     }
                  />
               </section>

               <section id="distribuicao" className="scroll-mt-2 space-y-2">
                  <SecaoTitulo apoio="de onde vieram as horas">
                     Distribuição
                  </SecaoTitulo>
                  {/* `items-start`: cada painel tem a altura do seu conteúdo.
                      Esticar para igualar as alturas parece mais arrumado numa
                      medição, mas quando um dos dois não tem rodapé (Esforço só
                      ganha "ver tudo" acima de 4 categorias) o que se iguala é
                      espaço vazio — 89px de branco sem nada que o justifique. */}
                  <div className="grid grid-cols-1 items-start gap-2 xl:grid-cols-2">
                     <EsforcoResumo
                        esforco={op.esforco}
                        onVerTudo={() => setModal("esforco")}
                     />
                     <SeboResumo
                        sebo={op.sebo}
                        onVerTudo={() => setModal("sebo")}
                     />
                  </div>
               </section>

               {/* Etapas e Efetivo lado a lado: são as duas listas do dossiê
                   e se lêem em paralelo — quem voou e quem foi. Só a partir de
                   `2xl`: em 1280px as nove colunas de Etapas medem 583px numa
                   coluna de 512px, e a tabela ficava cortada. Abaixo disso as
                   duas seções empilham e cada uma usa a largura inteira. */}
               <div className="grid grid-cols-1 items-start gap-4 2xl:grid-cols-2">
                  <section id="etapas" className="scroll-mt-2 space-y-2">
                     <SecaoTitulo
                        apoio={
                           listaEtapas.length > 0
                              ? `${listaEtapas.length} ${listaEtapas.length === 1 ? "voo" : "voos"}`
                              : undefined
                        }
                     >
                        Etapas
                     </SecaoTitulo>
                     {etapasErro && etapas && (
                        <StaleNotice
                           message="Não foi possível atualizar as etapas"
                           onRetry={refetchEtapas}
                           retrying={etapasBuscando}
                        />
                     )}
                     {etapasErro && !etapas ? (
                        <ErrorState
                           compact
                           title="Não foi possível carregar as etapas"
                           onRetry={refetchEtapas}
                           retrying={etapasBuscando}
                        />
                     ) : (
                        <EtapasResumo
                           etapas={listaEtapas}
                           carregando={etapasCarregando}
                           onVerTudo={() => setModal("etapas")}
                           onAssociar={() => setShowAssociar(true)}
                        />
                     )}
                  </section>

                  <section id="efetivo" className="scroll-mt-2 space-y-2">
                     <SecaoTitulo
                        apoio={
                           totalMilitares > 0
                              ? `${totalMilitares} ${totalMilitares === 1 ? "militar" : "militares"}`
                              : undefined
                        }
                     >
                        Efetivo
                     </SecaoTitulo>
                     {pessoalErro && pessoal && (
                        <StaleNotice
                           message="Não foi possível atualizar o efetivo"
                           onRetry={() => refetchPessoal()}
                           retrying={pessoalBuscando}
                        />
                     )}
                     <EfetivoResumo
                        op={op}
                        pessoal={listaPessoal}
                        carregando={pessoalCarregando}
                        erro={pessoalErro && !pessoal}
                        recarregando={pessoalBuscando}
                        onRecarregar={() => refetchPessoal()}
                        onVerTudo={() => setModal("efetivo")}
                        onAssociar={() => setModal("efetivo")}
                     />
                  </section>
               </div>
            </div>
         </div>

         {/* Listas completas — a bancada de trabalho. */}
         <EtapasModal
            show={modal === "etapas"}
            onClose={() => setModal(null)}
            opId={op.id}
            opNome={op.nome}
            opInicio={op.data_inicio}
            opFim={op.data_fim}
            etapas={listaEtapas}
            onAssociar={() => setShowAssociar(true)}
         />
         <EfetivoModal
            show={modal === "efetivo"}
            onClose={() => setModal(null)}
            op={op}
         />
         <SeboModal
            show={modal === "sebo"}
            onClose={() => setModal(null)}
            opNome={op.nome}
            sebo={op.sebo}
         />
         <EsforcoModal
            show={modal === "esforco"}
            onClose={() => setModal(null)}
            opNome={op.nome}
            esforco={op.esforco}
         />

         {showEdit && (
            <OperacaoFormModal
               editing={op}
               onClose={() => setShowEdit(false)}
            />
         )}
         <AssociarEtapasModal
            show={showAssociar}
            onClose={() => setShowAssociar(false)}
            op={op}
         />
         <ConfirmModal
            show={showDelete}
            title="Excluir operação"
            description={`A operação "${op.nome}" será excluída. Os registros de voo (etapas) serão preservados.`}
            confirmButtonText="Excluir"
            isLoading={deleteMutation.isPending}
            onClose={() => setShowDelete(false)}
            onConfirm={handleDelete}
         />
      </div>
   );
}

function SecaoTitulo({
   children,
   apoio,
}: {
   children: React.ReactNode;
   apoio?: string;
}) {
   return (
      <h2 className="flex items-baseline gap-2 font-mono text-[10px] font-bold tracking-[0.2em] text-slate-500 uppercase">
         {children}
         {apoio && (
            <span className="font-sans text-xs font-normal tracking-normal normal-case">
               {apoio}
            </span>
         )}
         <span aria-hidden className="h-px flex-1 bg-slate-200" />
      </h2>
   );
}
