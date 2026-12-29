"use client";

import { useCallback, useMemo, useState } from "react";
import { HiCheck, HiX } from "react-icons/hi";
import { ExportCartBar } from "@/components/export/ExportCartBar";
import type { ExportCart } from "@/components/export/useExportCart";
import { useBulkUpdateEtapas } from "@/hooks/queries/useEtapas";
import { minutesToTime } from "@/../utils/dateHandler";
import type { EtapaExportItem } from "services/routes/estatistica/etapas";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { useToast } from "@/app/context/toast";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { cn } from "@/lib/utils";
import { contar, plural } from "utils/plural";
import { REGIMES } from "./etapaVisual";

interface EtapasSelectionBarProps {
   cart: ExportCart<EtapaExportItem>;
   visibleSelectedCount: number;
   onExport: () => void;
   hidden: boolean;
}

interface PendingBulkAction {
   field: "sagem" | "parte1";
   value: boolean;
}

export function EtapasSelectionBar({
   cart,
   visibleSelectedCount,
   onExport,
   hidden,
}: EtapasSelectionBarProps) {
   const bulkUpdate = useBulkUpdateEtapas();
   const { push } = useToast();
   const [pendingBulkAction, setPendingBulkAction] =
      useState<PendingBulkAction | null>(null);

   const hiddenSelectedCount = cart.count - visibleSelectedCount;

   const totalTvoo = useMemo(
      () => cart.items.reduce((sum, etapa) => sum + etapa.tvoo, 0),
      [cart.items]
   );

   const oiTotals = useMemo(() => {
      const totals = { d: 0, n: 0, v: 0 };
      for (const etapa of cart.items) {
         for (const oi of etapa.oi_etapas) totals[oi.reg] += oi.tvoo;
      }
      return totals;
   }, [cart.items]);

   const handleBulkUpdate = useCallback(
      (field: "sagem" | "parte1", value: boolean) => {
         const ids = cart.items.map((etapa) => etapa.id);
         bulkUpdate.mutate(
            { ids, data: { [field]: value } },
            {
               onSuccess: (result) => {
                  const label = field === "sagem" ? "SAGEM" : "Parte 1";
                  if (!result.ok) {
                     push({
                        title: "Erro ao atualizar etapas",
                        message:
                           result.message ??
                           `Não foi possível atualizar ${label}.`,
                        type: "error",
                     });
                     return;
                  }
                  push({
                     title: "Etapas atualizadas",
                     message: `${label} ${value ? "marcado" : "desmarcado"} em ${contar(ids.length, ["etapa", "etapas"])}.`,
                     type: "success",
                  });
                  cart.clear();
               },
               onError: (error) => {
                  push({
                     title: "Erro ao atualizar etapas",
                     message:
                        error instanceof Error
                           ? error.message
                           : "Não foi possível concluir a atualização.",
                     type: "error",
                  });
               },
            }
         );
      },
      [bulkUpdate, cart, push]
   );

   const requestBulkUpdate = useCallback(
      (field: "sagem" | "parte1", value: boolean) => {
         // Desmarcar desfaz conferência já feita: pergunta sempre.
         if (!value || hiddenSelectedCount > 0) {
            setPendingBulkAction({ field, value });
            return;
         }
         handleBulkUpdate(field, value);
      },
      [handleBulkUpdate, hiddenSelectedCount]
   );

   const details = (
      <div className="flex shrink-0 items-center gap-3 text-xs font-semibold text-slate-900 tabular-nums">
         <span>
            <span className="sr-only">Tempo de voo </span>
            {minutesToTime(totalTvoo)}
         </span>
         <span className="hidden items-center gap-3 lg:flex">
            {(["d", "n", "v"] as const).map(
               (reg) =>
                  oiTotals[reg] > 0 && (
                     <span key={reg} title={REGIMES[reg].nome}>
                        <span aria-hidden className={REGIMES[reg].cor}>
                           {reg.toUpperCase()}
                        </span>
                        <span className="sr-only">{REGIMES[reg].nome}</span>{" "}
                        {minutesToTime(oiTotals[reg])}
                     </span>
                  )
            )}
         </span>
      </div>
   );

   const marcacao = (
      label: string,
      curto: string,
      field: "sagem" | "parte1"
   ) => (
      <div className="flex h-[34px] flex-1 items-center gap-1 rounded-md border border-slate-300 pr-1 pl-2.5 lg:flex-none">
         <span
            aria-hidden
            className="mr-auto pr-1 text-xs font-medium whitespace-nowrap text-slate-700"
         >
            {curto === label ? (
               label
            ) : (
               <>
                  <span className="lg:hidden">{curto}</span>
                  <span className="max-lg:hidden">{label}</span>
               </>
            )}
         </span>
         {([true, false] as const).map((value) => (
            <Button
               key={String(value)}
               size="xs"
               variant="outline"
               onClick={() => requestBulkUpdate(field, value)}
               disabled={bulkUpdate.isPending}
               aria-label={`${value ? "Marcar" : "Desmarcar"} ${label} nas etapas selecionadas`}
               title={`${value ? "Marcar" : "Desmarcar"} ${label}`}
               className={cn(
                  "size-[26px] rounded px-0",
                  value
                     ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                     : "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
               )}
            >
               {value ? <HiCheck aria-hidden /> : <HiX aria-hidden />}
            </Button>
         ))}
      </div>
   );

   const podeMarcar = usePermBased().hasPerm("estatistica.etapas", "update");
   const extraActions = podeMarcar && (
      <>
         {marcacao("SAGEM", "SAGEM", "sagem")}
         {marcacao("Parte 1", "P1", "parte1")}
         {bulkUpdate.isPending && <Spinner className="text-primary" />}
      </>
   );

   const pendingLabel =
      pendingBulkAction?.field === "sagem" ? "SAGEM" : "Parte 1";

   return (
      <>
         <ExportCartBar
            cart={cart}
            onExport={onExport}
            noun={{ one: "etapa", many: "etapas" }}
            details={details}
            extraActions={extraActions}
            extraAbaixo={podeMarcar}
            desktopOnly={false}
            compact
            hidden={hidden || pendingBulkAction !== null}
         />

         <ConfirmModal
            show={pendingBulkAction !== null}
            tone="default"
            title={`Atualizar ${pendingLabel}`}
            description={
               <>
                  A ação será aplicada {plural(cart.count, ["à", "às"])}{" "}
                  {contar(cart.count, [
                     "etapa selecionada",
                     "etapas selecionadas",
                  ])}
                  {hiddenSelectedCount > 0 &&
                     `, incluindo ${contar(hiddenSelectedCount, ["que não aparece", "que não aparecem"])} na visualização atual`}
                  . Deseja continuar?
               </>
            }
            confirmButtonText={
               pendingBulkAction?.value
                  ? `Marcar ${pendingLabel}`
                  : `Desmarcar ${pendingLabel}`
            }
            onClose={() => setPendingBulkAction(null)}
            onConfirm={() => {
               if (pendingBulkAction) {
                  handleBulkUpdate(
                     pendingBulkAction.field,
                     pendingBulkAction.value
                  );
               }
               setPendingBulkAction(null);
            }}
         />
      </>
   );
}
