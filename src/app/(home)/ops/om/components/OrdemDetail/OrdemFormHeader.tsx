"use client";

import { HiX, HiPencil, HiBan, HiCheckCircle, HiSave } from "react-icons/hi";
import clsx from "clsx";
import { DetailHeader } from "@/components/header/DetailHeader";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PermBased, usePermBased } from "@/app/(home)/hooks/usePermBased";
import {
   STATUS_CONFIG,
   getStatusTransitions,
   type StatusType,
} from "@/constants/ops/ordens-missao/status";

interface OrdemFormHeaderProps {
   title: string;
   isNew: boolean;
   isCloning: boolean;
   ordemIdentificacao: string;
   ordemBasedIdentificacao: string;
   status: string;
   isReadOnlyMode: boolean;
   isEditable: boolean;
   hasChanges: boolean;
   hasCamposEspeciaisVazios: boolean;
   isSaving: boolean;
   isApproving: boolean;
   isCancelling: boolean;
   onClose: () => void;
   onToggleReadOnly: () => void;
   onCancelEdit: () => void;
   onApprove: () => void;
   onCancelOm: () => void;
}

// Cabeçalho fixo do formulário de OM: voltar, título/identificação, badge de
// status e as ações de edição e de ciclo de vida (máquina de estados)
export function OrdemFormHeader({
   title,
   isNew,
   isCloning,
   ordemIdentificacao,
   ordemBasedIdentificacao,
   status,
   isReadOnlyMode,
   isEditable,
   hasChanges,
   hasCamposEspeciaisVazios,
   isSaving,
   isApproving,
   isCancelling,
   onClose,
   onToggleReadOnly,
   onCancelEdit,
   onApprove,
   onCancelOm,
}: OrdemFormHeaderProps) {
   const { hasPerm } = usePermBased();
   // A API cobra as duas: a transição passa pelo mesmo PUT que edita a OM
   const podeMudarStatus =
      hasPerm("ops.ordem_missao", "update") &&
      hasPerm("ops.ordem_missao.status", "update");
   // Ações de ciclo de vida disponíveis para o status atual (máquina de estados)
   const transicoesStatus = getStatusTransitions(status);
   const statusCfg = STATUS_CONFIG[status as StatusType];
   const semRegistro = isNew || isCloning;
   const travado = isSaving || isApproving;
   const faltaCampo = hasCamposEspeciaisVazios
      ? "Preencha as ordens especiais vazias"
      : undefined;
   const mostraAprovar =
      (isReadOnlyMode || (isEditable && !isCloning)) &&
      podeMudarStatus &&
      transicoesStatus.includes("aprovar");

   return (
      <DetailHeader
         embedded
         backHref="/ops/om"
         backLabel="Ordens de Missão"
         onBack={onClose}
         eyebrow="Ordem de Missão"
         eyebrowShort="OM"
         title={
            semRegistro
               ? title
               : ordemIdentificacao.toUpperCase() || "Sem número"
         }
         subtitle={
            isCloning && ordemBasedIdentificacao
               ? `Baseado em: ${ordemBasedIdentificacao.toUpperCase()}`
               : undefined
         }
         badge={
            statusCfg && (
               <span
                  className={clsx(
                     "rounded-full border px-2 text-[10px] font-bold tracking-wider uppercase",
                     statusCfg.bg,
                     statusCfg.text,
                     statusCfg.border
                  )}
               >
                  {statusCfg.label}
               </span>
            )
         }
      >
         {isReadOnlyMode && status !== "cancelada" && (
            <PermBased resource="ops.ordem_missao" requiredPerm="update">
               <HeaderAction
                  size="xs"
                  variant="outline"
                  icon={HiPencil}
                  label="Editar"
                  onClick={onToggleReadOnly}
               />
            </PermBased>
         )}
         {/* "Descartar alterações" só aparece quando há mudanças reais. Sem
             mudanças, numa OM existente o botão vira "Cancelar" (apenas sai do
             modo de edição, sem confirmação). Numa OM nova/clonada sem mudanças
             não há nada a descartar — sair é pelo botão voltar. */}
         {isEditable && (hasChanges || !semRegistro) && (
            <HeaderAction
               size="xs"
               variant="outline"
               icon={HiX}
               label={hasChanges ? "Descartar alterações" : "Cancelar"}
               onClick={onCancelEdit}
               disabled={travado}
            />
         )}
         {isEditable && (
            <HeaderAction
               size="xs"
               // O destaque é de "Aprovar OM"; sem ele, do Salvar
               variant={mostraAprovar ? "outline" : "default"}
               type="submit"
               form="ordem-form"
               icon={HiSave}
               label="Salvar"
               busy={isSaving}
               busyLabel="Salvando…"
               disabled={
                  (!hasChanges && !isCloning) ||
                  hasCamposEspeciaisVazios ||
                  travado
               }
               title={faltaCampo}
            />
         )}
         {/* Ciclo de vida: transições derivadas do status */}
         {mostraAprovar && (
            <HeaderAction
               size="xs"
               icon={HiCheckCircle}
               label="Aprovar OM"
               busy={isApproving}
               busyLabel="Aprovando…"
               onClick={onApprove}
               disabled={
                  isApproving ||
                  (isEditable && (hasCamposEspeciaisVazios || isSaving))
               }
               title={isEditable ? faltaCampo : undefined}
            />
         )}
         {isReadOnlyMode &&
            podeMudarStatus &&
            transicoesStatus.includes("cancelar") && (
               <HeaderAction
                  size="xs"
                  variant="outline"
                  className="border-red-300 text-red-700 hover:bg-red-50"
                  icon={HiBan}
                  label="Cancelar OM"
                  busy={isCancelling}
                  busyLabel="Cancelando…"
                  onClick={onCancelOm}
                  disabled={isCancelling}
               />
            )}
      </DetailHeader>
   );
}
