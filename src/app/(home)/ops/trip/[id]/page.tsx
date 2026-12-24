"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button, Spinner } from "flowbite-react";
import clsx from "clsx";
import {
   HiUser,
   HiClipboardList,
   HiClock,
   HiCheckCircle,
   HiXCircle,
   HiArrowLeft,
} from "react-icons/hi";
import { useTrip, usePatchTrip } from "@/hooks/queries/useTrips";
import { useToast } from "@/app/context/toast";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { PermBased, usePermBased } from "../../../hooks/usePermBased";
import { TripReadView } from "./components/TripReadView";
import { TripHorasAnteriores } from "./components/TripHorasAnteriores";
import { TripAudit } from "./components/TripAudit";
import { TripDetailSkeleton } from "./components/TripDetailSkeleton";
import { PostoAvatar } from "@/components/posto/PostoAvatar";

const TABS = [
   { key: "dados", label: "Dados Cadastrais", icon: HiUser },
   { key: "horas", label: "Horas anteriores", icon: HiClock },
   { key: "historico", label: "Histórico", icon: HiClipboardList },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function TripDetailsPage() {
   const params = useParams<{ id: string }>();
   const router = useRouter();
   const tripId = Number(params.id);
   // Sem `ops.tripulantes.view` o backend recusa as horas anteriores e o
   // histórico com 403 e a aba cairia em erro: ela nem aparece.
   const { hasPerm } = usePermBased();
   const tabs = TABS.filter(
      (tab) => tab.key === "dados" || hasPerm("ops.tripulantes", "view")
   );

   // A aba vive na URL (`?tab=`): "dados" é o padrão e fica fora dela; valor
   // desconhecido ou sem permissão cai em "dados". Cada troca empilha, para o
   // voltar/avançar percorrer as abas.
   const { searchParams, setParams } = useSearchParamsUpdater();
   const tabParam = searchParams.get("tab");
   const [activeTab, abrirAba] = useEscolhaDaUrl<TabKey>(
      tabs.find((tab) => tab.key === tabParam)?.key ?? "dados",
      (aba) =>
         setParams({ tab: aba === "dados" ? undefined : aba }, { push: true })
   );
   // Montada na primeira visita e só escondida depois: o aviso de projeto
   // esquecido (e o que está aberto na aba) sobrevive à troca de aba.
   const [abriuHoras, setAbriuHoras] = useState(false);
   if (activeTab === "horas" && !abriuHoras) setAbriuHoras(true);

   const {
      data: trip,
      isLoading,
      isError,
      isFetching,
      refetch,
   } = useTrip(tripId);
   const patchTrip = usePatchTrip();
   const { push } = useToast();

   async function toggleActive() {
      if (!trip) return;
      const newStatus = !trip.active;
      try {
         await patchTrip.mutateAsync({
            id: tripId,
            data: { active: newStatus },
         });
         push({
            message: `Tripulante ${newStatus ? "ativado" : "desativado"}`,
            type: "success",
         });
      } catch (err: unknown) {
         push({
            message:
               err instanceof Error ? err.message : "Erro ao alterar status",
            type: "error",
         });
      }
   }

   if (isLoading) {
      return <TripDetailSkeleton abas={tabs} aba={activeTab} />;
   }

   if (!trip) {
      return (
         <div className="flex h-96 flex-col items-center justify-center gap-4">
            <p className="text-base text-gray-500">
               {isError
                  ? "Não foi possível carregar o tripulante."
                  : "Tripulante não encontrado."}
            </p>
            {isError && (
               <Button
                  color="primary"
                  size="sm"
                  className="text-xs"
                  onClick={() => refetch()}
                  disabled={isFetching}
               >
                  Tentar novamente
               </Button>
            )}
            <Button
               color="light"
               size="sm"
               className="text-xs"
               onClick={() => router.push("/ops/trip")}
            >
               Voltar para lista de tripulantes
            </Button>
         </div>
      );
   }

   return (
      <div className="flex flex-col space-y-2">
         {/* Perfil do Tripulante */}
         <div className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
            <div className="from-primary-500 to-primary-700 bg-linear-to-r px-3 py-2 sm:px-5 sm:py-3.5">
               <div className="flex items-center gap-2.5 sm:gap-4">
                  {/* Voltar: no celular fica por conta do aparelho */}
                  <button
                     onClick={() => router.back()}
                     className="hidden h-9 w-9 shrink-0 items-center justify-center rounded text-white/80 transition-colors hover:bg-white/20 hover:text-white sm:flex"
                     title="Voltar"
                  >
                     <HiArrowLeft size={21} />
                  </button>

                  {/* Avatar */}
                  <PostoAvatar
                     posto={trip.user.posto?.short}
                     decorativo
                     className="size-[36px] sm:size-12"
                     fallbackClassName="border-2 border-white/30 bg-white/20 text-xs text-white backdrop-blur-sm sm:text-lg"
                  />

                  {/* Nome e identificação */}
                  <div className="min-w-0 flex-1">
                     <div className="flex items-center gap-2">
                        <h1
                           className="truncate text-lg font-bold text-white uppercase"
                           title={`${trip.user.posto?.short ?? ""} ${trip.user.nome_guerra}`
                              .trim()
                              .toUpperCase()}
                        >
                           {trip.user.posto?.short} {trip.user.nome_guerra}
                        </h1>
                        <span className="shrink-0 rounded bg-white/20 px-2 py-0.5 text-xs font-medium text-white">
                           #{trip.trig.toUpperCase()}
                        </span>
                     </div>
                     <p
                        className="text-primary-100 truncate text-xs capitalize"
                        title={trip.user.nome_completo}
                     >
                        {trip.user.nome_completo}
                     </p>
                  </div>

                  {/* Ações à direita, na mesma linha também no celular: o
                      nome trunca antes de elas quebrarem ou sumirem. */}
                  <div className="flex shrink-0 items-center gap-2">
                     <PermBased
                        resource="ops.tripulantes"
                        requiredPerm="update"
                     >
                        <Button
                           color="light"
                           size="xs"
                           onClick={toggleActive}
                           disabled={patchTrip.isPending}
                           aria-busy={patchTrip.isPending}
                           title={
                              trip.active
                                 ? "Clique para desativar"
                                 : "Clique para ativar"
                           }
                        >
                           {patchTrip.isPending ? (
                              <>
                                 <Spinner
                                    size="sm"
                                    color="primary"
                                    className="sm:mr-1.5"
                                 />
                                 <span className="sr-only sm:not-sr-only">
                                    Salvando…
                                 </span>
                              </>
                           ) : (
                              <>
                                 {trip.active ? (
                                    <HiCheckCircle className="mr-1.5 h-4 w-4 text-green-600" />
                                 ) : (
                                    <HiXCircle className="mr-1.5 h-4 w-4 text-gray-500" />
                                 )}
                                 {trip.active ? "Ativo" : "Inativo"}
                              </>
                           )}
                        </Button>
                     </PermBased>
                  </div>
               </div>
            </div>

            {/* Tabs */}
            <div className="border-b border-slate-200">
               <nav
                  className="flex gap-0 overflow-x-auto px-2 sm:px-5"
                  aria-label="Abas do tripulante"
               >
                  {tabs.map((tab) => (
                     <button
                        key={tab.key}
                        onClick={() => {
                           // A aba já ativa não empilha outra entrada.
                           if (tab.key !== activeTab) abrirAba(tab.key);
                        }}
                        aria-current={
                           activeTab === tab.key ? "page" : undefined
                        }
                        className={clsx(
                           "flex shrink-0 items-center gap-2 border-b-2 px-2.5 py-2.5 text-xs font-medium whitespace-nowrap transition-colors sm:px-3.5",
                           activeTab === tab.key
                              ? "border-primary-500 text-primary-600"
                              : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700"
                        )}
                     >
                        {/* Sem ícone no celular: as três abas cabem a 360px. */}
                        <tab.icon className="hidden h-4 w-4 sm:block" />
                        {tab.label}
                     </button>
                  ))}
               </nav>
            </div>

            {/* Conteúdo da Tab */}
            <div className="p-2.5">
               {activeTab === "dados" && (
                  <TripReadView trip={trip} tripId={tripId} />
               )}
               {abriuHoras && (
                  <div hidden={activeTab !== "horas"}>
                     <TripHorasAnteriores
                        tripId={tripId}
                        ativo={trip.active}
                        visivel={activeTab === "horas"}
                     />
                  </div>
               )}
               {activeTab === "historico" && <TripAudit tripId={tripId} />}
            </div>
         </div>
      </div>
   );
}
