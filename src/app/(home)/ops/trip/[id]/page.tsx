"use client";

import { useState, type ReactNode } from "react";
import { useParams } from "next/navigation";
import { HiBan, HiCheckCircle, HiUser } from "react-icons/hi";
import { useAuth } from "@/app/context/auth";
import { useToast } from "@/app/context/toast";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { DataList, DetailSection } from "@/components/detalhe/DetailSection";
import { MilitarHeader } from "@/components/detalhe/MilitarHeader";
import { DetailUnavailable } from "@/components/header/DetailUnavailable";
import type { MenuAction } from "@/components/ui/action-menu";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Tabs } from "@/components/ui/tabs";
import { OPER_LABELS } from "@/constants/tripulantes";
import { useFuncoes } from "@/hooks/queries";
import { usePatchTrip, useTrip } from "@/hooks/queries/useTrips";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { isNotFoundError } from "utils/apiErrors";
import { formatDateFull } from "utils/dateHandler";
import { TripAudit } from "./components/TripAudit";
import { TripEditModal } from "./components/TripEditModal";
import {
   HorasAnterioresSkeleton,
   TripHorasAnteriores,
} from "./components/TripHorasAnteriores";

export default function TripDetailsPage() {
   const params = useParams<{ id: string }>();
   const tripId = Number(params.id);
   const {
      data: trip,
      isLoading,
      isError,
      isFetching,
      error,
      refetch,
   } = useTrip(tripId);
   const patchTrip = usePatchTrip();
   const { push } = useToast();
   const { userId: meuId, activeOrg } = useAuth();
   const { hasPerm } = usePermBased();
   const { label: funcLabel } = useFuncoes();
   // Sem `ops.tripulantes.view` o backend recusa as horas anteriores e o
   // histórico com 403: nem aparecem.
   const podeVer = hasPerm("ops.tripulantes", "view");
   const podeEditar = hasPerm("ops.tripulantes", "update");

   const [confirmando, setConfirmando] = useState(false);
   // `n` remonta o formulário a cada abertura, com os dados do momento.
   const [edicao, setEdicao] = useState({ n: 0, aberta: false });

   // A aba vive na URL (`?tab=`): "dados" é o padrão e fica fora dela; valor
   // desconhecido ou sem permissão cai em "dados". Cada troca empilha, para o
   // voltar/avançar percorrer as abas.
   const { searchParams, setParams } = useSearchParamsUpdater();
   const [aba, abrirAba] = useEscolhaDaUrl<string>(
      podeVer && searchParams.get("tab") === "historico"
         ? "historico"
         : "dados",
      (key) =>
         setParams({ tab: key === "dados" ? undefined : key }, { push: true })
   );

   if (!trip && !isLoading) {
      return (
         <DetailUnavailable
            backHref="/ops/trip"
            backLabel="Tripulantes"
            eyebrow="Tripulantes"
            title="Tripulante"
            notFound={!isError || isNotFoundError(error)}
            notFoundTitle="Tripulante não encontrado"
            errorTitle="Não foi possível carregar o tripulante"
            onRetry={refetch}
            retrying={isFetching}
         />
      );
   }

   const militar = trip && {
      ...trip.user,
      p_g: trip.user.posto?.short ?? "",
   };
   const verbo = trip?.active ? "Desativar" : "Ativar";

   const acoes: MenuAction[] = [];
   // Tripulante cedido por outra unidade: a API não abre o cadastro dele aqui.
   if (
      trip &&
      (meuId === trip.user.id ||
         (hasPerm("users", "view") && trip.user.unidade === activeOrg))
   )
      acoes.push({
         label: "Ver cadastro do usuário",
         icon: HiUser,
         href: `/users/${trip.user.id}`,
      });
   if (podeEditar)
      acoes.push({
         label: `${verbo} tripulante`,
         icon: trip?.active ? HiBan : HiCheckCircle,
         onSelect: () => setConfirmando(true),
      });

   async function trocarSituacao() {
      const active = !trip?.active;
      try {
         await patchTrip.mutateAsync({ id: tripId, data: { active } });
         push({
            message: `Tripulante ${active ? "ativado" : "desativado"}`,
            type: "success",
         });
      } catch (err: unknown) {
         push({
            message:
               err instanceof Error ? err.message : "Erro ao alterar situação",
            type: "error",
         });
      }
      setConfirmando(false);
   }

   const abas: {
      key: string;
      label: string;
      content: ReactNode;
      keepMounted?: boolean;
   }[] = [
      {
         key: "dados",
         label: podeVer ? "Dados e horas" : "Dados cadastrais",
         // O aviso de projeto esquecido e o que está aberto nas horas sobrevivem
         // à troca de aba.
         keepMounted: true,
         content: (
            <>
               <DetailSection title="Dados do tripulante">
                  <DataList
                     loading={!trip}
                     className="md:grid-cols-5"
                     items={[
                        { label: "Trigrama", value: trip?.trig.toUpperCase() },
                        {
                           label: "Função",
                           value: trip && funcLabel(trip.func),
                        },
                        {
                           label: "Operacionalidade",
                           value: trip && OPER_LABELS[trip.oper],
                        },
                        { label: "Projeto", value: trip?.proj?.toUpperCase() },
                        {
                           label: "Data operacional",
                           // Só é cobrada de quem não é aluno.
                           value: trip?.data_op
                              ? formatDateFull(trip.data_op)
                              : trip?.oper === "al" && "—",
                        },
                     ]}
                  />
               </DetailSection>
               {podeVer &&
                  (trip ? (
                     <TripHorasAnteriores
                        tripId={tripId}
                        ativo={trip.active}
                        visivel={aba === "dados"}
                     />
                  ) : (
                     <HorasAnterioresSkeleton />
                  ))}
            </>
         ),
      },
   ];
   if (podeVer)
      abas.push({
         key: "historico",
         label: "Histórico",
         content: (
            <div className="px-3.5 py-4 sm:px-4.5">
               <TripAudit tripId={tripId} />
            </div>
         ),
      });

   return (
      <div className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
         {!trip && (
            <span role="status" className="sr-only">
               Carregando tripulante…
            </span>
         )}
         <MilitarHeader
            backHref="/ops/trip"
            backLabel="Tripulantes"
            militar={militar}
            ativo={trip?.active}
            onEdit={
               podeEditar
                  ? () => setEdicao(({ n }) => ({ n: n + 1, aberta: true }))
                  : undefined
            }
            actions={acoes}
         />
         <Tabs
            label="Seções do tripulante"
            value={aba}
            onChange={abrirAba}
            tabs={abas}
         />
         {trip && (
            <TripEditModal
               key={edicao.n}
               show={edicao.aberta}
               onClose={() => setEdicao(({ n }) => ({ n, aberta: false }))}
               trip={trip}
               tripId={tripId}
            />
         )}
         <ConfirmModal
            show={confirmando}
            tone="default"
            title={`${verbo} tripulante?`}
            description={
               <>
                  <strong className="uppercase">
                     {militar?.p_g} {militar?.nome_guerra}
                  </strong>{" "}
                  passará a constar como {trip?.active ? "inativo" : "ativo"}.
                  Dá para voltar atrás neste mesmo menu.
               </>
            }
            confirmButtonText={verbo}
            isLoading={patchTrip.isPending}
            onClose={() => setConfirmando(false)}
            onConfirm={trocarSituacao}
         />
      </div>
   );
}
