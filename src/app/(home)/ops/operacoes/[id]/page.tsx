"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { HiPencil, HiTrash } from "react-icons/hi";

import { useToast } from "@/app/context/toast";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { DetailHeader } from "@/components/header/DetailHeader";
import { DetailUnavailable } from "@/components/header/DetailUnavailable";
import { HeaderAction } from "@/components/header/HeaderAction";
import { ActionMenu, type MenuAction } from "@/components/ui/action-menu";
import { Badge } from "@/components/ui/badge";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useSortConfig } from "@/components/ui/SortableTable";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { focarAba, Tabs } from "@/components/ui/tabs";
import {
   useDeleteOperacao,
   useOperacao,
   useOperacaoEtapas,
   usePessoal,
} from "@/hooks/queries/useOperacoes";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { OperacaoFetchError } from "services/routes/ops/operacoes";
import { formatNaiveDate } from "utils/dateHandler";
import { AssociarEtapasModal } from "../components/AssociarEtapasModal";
import { EfetivoAba, type FiltrosEfetivo } from "../components/EfetivoAba";
import { EtapasAba, type FiltrosEtapas } from "../components/EtapasAba";
import { OperacaoDetailSkeleton } from "../components/OperacaoDetailSkeleton";
import { OperacaoFormModal } from "../components/OperacaoFormModal";
import { STATUS_BADGE, STATUS_LABEL } from "../components/operacaoUi";
import { agruparPessoal, type SortKey } from "../components/pessoalAgrupado";
import { RedopAba } from "../components/RedopAba";
import { ResumoAba } from "../components/ResumoAba";
import { SeboAba, type FiltrosSebo } from "../components/SeboAba";

type Aba = "resumo" | "redop" | "etapas" | "efetivo" | "sebo";

export default function OperacaoDetailPage() {
   const opId = Number(useParams<{ id: string }>().id);
   const router = useRouter();
   const {
      data: op,
      isLoading,
      isFetching,
      error,
      refetch,
   } = useOperacao(opId);
   const etapas = useOperacaoEtapas(opId);
   const excluir = useDeleteOperacao();
   const { push } = useToast();
   const { hasPerm } = usePermBased();
   const podeVer: Record<Aba, boolean> = {
      resumo: true,
      redop: hasPerm("ops.operacoes.redop", "view"),
      etapas: true,
      efetivo: hasPerm("ops.operacoes.militar", "view"),
      sebo: hasPerm("ops.operacoes.sebo", "view"),
   };
   const pessoal = usePessoal(opId, podeVer.efetivo);
   const compacto = useAbaixoDe("sm");

   const [janela, setJanela] = useState<"editar" | "excluir" | "etapas" | null>(
      null
   );
   const fechar = () => setJanela(null);

   // Os filtros ficam aqui para sobreviver à troca de aba; `keepMounted`
   // deixaria um painel aberto sobre outra aba.
   const [filtrosEtapas, setFiltrosEtapas] = useState<FiltrosEtapas>({
      busca: "",
      anv: "",
   });
   const [filtrosEfetivo, setFiltrosEfetivo] = useState<FiltrosEfetivo>({
      busca: "",
      func: "",
      sit: "",
   });
   const [filtrosSebo, setFiltrosSebo] = useState<FiltrosSebo>({
      func: "",
      opersFora: [],
   });
   const [dataRedop, setDataRedop] = useState<string | null>(null);
   const { sortConfig, requestSort } = useSortConfig<SortKey>({
      key: "militar",
      direction: "asc",
   });

   // `?tab=`: o Resumo é o padrão e fica fora da URL.
   const { searchParams, setParams } = useSearchParamsUpdater();
   const daUrl = searchParams.get("tab") as Aba;
   const [aba, abrirAba] = useEscolhaDaUrl<Aba>(
      podeVer[daUrl] === true ? daUrl : "resumo",
      (key) =>
         setParams({ tab: key === "resumo" ? undefined : key }, { push: true })
   );

   if (isLoading) return <OperacaoDetailSkeleton />;

   const naoExiste =
      error instanceof OperacaoFetchError && error.status === 404;

   // Com a operação em cache, um refetch que falha não troca a tela pelo erro;
   // só a que foi excluída sai.
   if (!op || naoExiste) {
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

   const militares = pessoal.data && agruparPessoal(pessoal.data).length;
   const podeEditar = hasPerm("ops.operacoes", "update");

   const acoes: MenuAction[] = [];
   // No celular o Editar não cabe ao lado do nome.
   if (compacto && podeEditar)
      acoes.push({
         label: "Editar",
         icon: HiPencil,
         onSelect: () => setJanela("editar"),
      });
   if (hasPerm("ops.operacoes", "delete"))
      acoes.push({
         label: "Excluir",
         icon: HiTrash,
         danger: true,
         onSelect: () => setJanela("excluir"),
      });

   async function confirmarExclusao() {
      try {
         await excluir.mutateAsync(opId);
         push({ message: "Operação excluída", type: "success" });
         router.push("/ops/operacoes");
      } catch (err: unknown) {
         push({
            message: err instanceof Error ? err.message : "Erro ao excluir",
            type: "error",
         });
      }
      fechar();
   }

   const comTotal = (label: string, total: number | undefined) => (
      <>
         {label}
         {total !== undefined && (
            <span className="font-normal tabular-nums"> {total}</span>
         )}
      </>
   );

   return (
      <div className="space-y-2">
         {!!error && (
            <StaleNotice
               message="Não foi possível atualizar a operação"
               onRetry={refetch}
               retrying={isFetching}
            />
         )}
         <DetailHeader
            backHref="/ops/operacoes"
            backLabel="Operações"
            title={op.nome.toUpperCase()}
            tituloCurto
            subtitle={
               <>
                  {/* Abaixo de 360px a etiqueta ao lado tomaria o nome. */}
                  <span className="min-[360px]:hidden">
                     {STATUS_LABEL[op.status]}
                  </span>
                  <span className="max-sm:hidden">
                     {[
                        op.cidade && `${op.cidade.nome} - ${op.cidade.uf}`,
                        `${formatNaiveDate(op.data_inicio)} – ${formatNaiveDate(op.data_fim)}`,
                     ]
                        .filter(Boolean)
                        .join(" · ")}
                  </span>
               </>
            }
         >
            <Badge className={`max-[359px]:hidden ${STATUS_BADGE[op.status]}`}>
               {STATUS_LABEL[op.status]}
            </Badge>
            {podeEditar && !compacto && (
               <HeaderAction
                  size="xs"
                  variant="outline"
                  icon={HiPencil}
                  label="Editar"
                  onClick={() => setJanela("editar")}
               />
            )}
            <ActionMenu actions={acoes} />
         </DetailHeader>

         <div className="overflow-clip rounded border border-slate-200 bg-white shadow-sm">
            <Tabs<Aba>
               label="Seções da operação"
               value={aba}
               onChange={abrirAba}
               tabs={[
                  {
                     key: "resumo",
                     label: "Resumo",
                     content: (
                        <>
                           {pessoal.isError && (
                              <StaleNotice
                                 role={pessoal.data ? "status" : "alert"}
                                 message={
                                    pessoal.data
                                       ? "Não foi possível atualizar o efetivo"
                                       : "Não foi possível carregar o efetivo"
                                 }
                                 onRetry={() => {
                                    focarAba();
                                    pessoal.refetch();
                                 }}
                                 retrying={pessoal.isFetching}
                                 className="m-2"
                              />
                           )}
                           <ResumoAba
                              op={op}
                              comEfetivo={podeVer.efetivo}
                              efetivo={militares}
                              efetivoCarregando={pessoal.isLoading}
                              onVerSebo={() => {
                                 // O botão sai da tela com a aba.
                                 focarAba('[role="tab"]:last-of-type');
                                 abrirAba("sebo");
                              }}
                           />
                        </>
                     ),
                  },
                  ...(podeVer.redop
                     ? [
                          {
                             key: "redop" as const,
                             label: "REDOP",
                             content: (
                                <RedopAba
                                   op={op}
                                   data={dataRedop}
                                   onData={setDataRedop}
                                   podeGravarHora={podeEditar}
                                />
                             ),
                          },
                       ]
                     : []),
                  {
                     key: "etapas",
                     label: comTotal("Etapas", etapas.data?.length),
                     content: (
                        <EtapasAba
                           opId={op.id}
                           consulta={etapas}
                           filtros={filtrosEtapas}
                           onFiltros={setFiltrosEtapas}
                           podeDesassociar={hasPerm(
                              "ops.operacoes.etapas",
                              "delete"
                           )}
                           onAssociar={
                              hasPerm("ops.operacoes.etapas", "create")
                                 ? () => setJanela("etapas")
                                 : undefined
                           }
                        />
                     ),
                  },
                  ...(podeVer.efetivo
                     ? [
                          {
                             key: "efetivo" as const,
                             label: comTotal("Efetivo", militares),
                             content: (
                                <EfetivoAba
                                   op={op}
                                   consulta={pessoal}
                                   filtros={filtrosEfetivo}
                                   onFiltros={setFiltrosEfetivo}
                                   ordem={sortConfig}
                                   onOrdenar={requestSort}
                                   podeAssociar={hasPerm(
                                      "ops.operacoes.militar",
                                      "create"
                                   )}
                                   podeEditar={hasPerm(
                                      "ops.operacoes.militar",
                                      "update"
                                   )}
                                   podeRemover={hasPerm(
                                      "ops.operacoes.militar",
                                      "delete"
                                   )}
                                />
                             ),
                          },
                       ]
                     : []),
                  ...(podeVer.sebo
                     ? [
                          {
                             key: "sebo" as const,
                             label: comTotal("Pau de sebo", op.sebo?.length),
                             content: (
                                <SeboAba
                                   sebo={op.sebo_funcoes ?? []}
                                   filtros={filtrosSebo}
                                   onFiltros={setFiltrosSebo}
                                />
                             ),
                          },
                       ]
                     : []),
               ]}
            />
         </div>

         {janela === "editar" && (
            <OperacaoFormModal editing={op} onClose={fechar} />
         )}
         {janela === "etapas" && (
            <AssociarEtapasModal op={op} onClose={fechar} />
         )}
         <ConfirmModal
            show={janela === "excluir"}
            title="Excluir operação"
            description={`A operação "${op.nome}" será excluída. Os registros de voo (etapas) serão preservados.`}
            confirmButtonText="Excluir"
            isLoading={excluir.isPending}
            onClose={fechar}
            onConfirm={confirmarExclusao}
         />
      </div>
   );
}
