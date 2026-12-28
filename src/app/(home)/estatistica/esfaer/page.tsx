"use client";

import { useCallback, useMemo, useState } from "react";
import { TbChartAreaLine } from "react-icons/tb";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { useEsfAerResumo } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import { PermBased, usePermBased } from "../../hooks/usePermBased";
import { Divergencias } from "./components/Divergencias";
import { EsfAerChart } from "./components/EsfAerChart";
import { EsfAerHeader } from "./components/EsfAerHeader";
import { EsfAerSkeleton } from "./components/EsfAerSkeleton";
import { EsfAerTable } from "./components/EsfAerTable";
import { ImportModal } from "./components/import/ImportModal";
import { parseAnoParam, type FocoDivergencia } from "./utils";

export default function EsfAerPage() {
   const currentYear = new Date().getFullYear();
   const [showImportModal, setShowImportModal] = useState(false);
   const { hasPerm } = usePermBased();

   const { searchParams, setParams } = useSearchParamsUpdater();
   const anoRef = parseAnoParam(searchParams.get("ano"), currentYear);
   const showSimulador = searchParams.get("simulador") === "true";

   const setAnoRef = useCallback(
      (value: number) => setParams({ ano: String(value) }),
      [setParams]
   );
   const [simuladorMarcado, marcarSimulador] = useEscolhaDaUrl(
      showSimulador,
      (marcado: boolean) =>
         setParams({ simulador: marcado ? "true" : undefined })
   );

   const {
      data,
      isLoading,
      isFetching,
      isPlaceholderData,
      isError,
      error,
      refetch,
   } = useEsfAerResumo(anoRef, showSimulador);
   const items = useMemo(() => data?.items ?? [], [data]);

   // Célula pedida na faixa de divergência. É derivada: some sozinha quando o
   // ano ou o simulador mudam, ou quando a célula deixa de divergir (refetch).
   const [focoSolicitado, setFocoSolicitado] = useState<FocoDivergencia | null>(
      null
   );
   const foco =
      focoSolicitado &&
      focoSolicitado.ano === anoRef &&
      focoSolicitado.simulador === showSimulador &&
      items.some(
         (i) =>
            i.id === focoSolicitado.esfaerId &&
            i.meses_voados[focoSolicitado.mes] !==
               i.meses_sagem[focoSolicitado.mes]
      )
         ? focoSolicitado
         : null;

   // Pedido que deixou de valer: descarta no render, senão voltar ao estado
   // anterior (cache) o reabriria sozinho.
   if (focoSolicitado && !foco) setFocoSolicitado(null);

   // Objeto novo a cada clique: clicar de novo refaz a rolagem e reabre.
   const localizarDivergencia = (esfaerId: number, mes: number) => {
      // Os dados em tela ainda são do ano ou do simulador anterior.
      if (isPlaceholderData) return;
      setFocoSolicitado({
         esfaerId,
         mes,
         ano: anoRef,
         simulador: showSimulador,
      });
   };

   const fecharFoco = (devolverFoco: boolean) => {
      setFocoSolicitado(null);
      if (!devolverFoco || !foco) return;
      const alvo = `[data-divergencia-botao="${foco.esfaerId}-${foco.mes}"]`;
      // O balão sai do DOM e o foco cairia no body. Se o clique o levou a
      // outro controle (chega como `focus-out`), fica onde está.
      setTimeout(() => {
         const ativo = document.activeElement;
         if (ativo && ativo !== document.body) return;
         document
            .querySelector<HTMLElement>(alvo)
            ?.focus({ preventScroll: true });
      });
   };

   const simulador = (
      <label className="flex min-h-6 cursor-pointer items-center gap-2 text-xs text-slate-700">
         <Checkbox
            aria-label="Exibir simulador"
            checked={simuladorMarcado}
            onCheckedChange={(marcado) => marcarSimulador(marcado)}
         />
         <span className="sm:hidden">Simulador</span>
         <span className="max-sm:hidden">Exibir simulador</span>
      </label>
   );

   return (
      <div className="space-y-2">
         <EsfAerHeader
            anoRef={anoRef}
            onAnoRefChange={setAnoRef}
            onImport={() => setShowImportModal(true)}
         />

         {/* Vazio de outro ano não diz nada sobre o pedido: ainda carregando. */}
         {isLoading || (isPlaceholderData && items.length === 0) ? (
            <EsfAerSkeleton />
         ) : isError && items.length === 0 ? (
            <ErrorState
               title="Não foi possível carregar o esforço aéreo"
               error={error}
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : (
            <>
               {isError && (
                  <StaleNotice
                     message="Não foi possível atualizar o esforço aéreo"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               )}
               <div
                  aria-busy={isFetching}
                  className={cn(
                     "space-y-2 transition-opacity",
                     isFetching && "opacity-50"
                  )}
               >
                  {items.length === 0 ? (
                     // O simulador fica à mão: o ano pode só ter horas dele.
                     <EmptyState
                        icon={TbChartAreaLine}
                        title={`Nenhum esforço aéreo alocado ou voado para ${anoRef}.`}
                        action={
                           <div className="flex justify-center">
                              {simulador}
                           </div>
                        }
                     />
                  ) : (
                     <>
                        <PermBased
                           resource="estatistica.esf_aer"
                           requiredPerm="update"
                        >
                           <Divergencias
                              key={`${anoRef}-${showSimulador}`}
                              items={items}
                              foco={foco}
                              onLocalizar={localizarDivergencia}
                           />
                        </PermBased>
                        <EsfAerTable
                           data={data}
                           controle={simulador}
                           foco={foco}
                           onFecharFoco={fecharFoco}
                           destacarDivergencias={hasPerm(
                              "estatistica.esf_aer",
                              "update"
                           )}
                        />
                        <EsfAerChart
                           totalAlocado={data.total_alocado}
                           totalMeses={data.total_meses_voados}
                        />
                     </>
                  )}
               </div>
            </>
         )}

         <ImportModal
            show={showImportModal}
            setShow={setShowImportModal}
            anoRef={anoRef}
         />
      </div>
   );
}
