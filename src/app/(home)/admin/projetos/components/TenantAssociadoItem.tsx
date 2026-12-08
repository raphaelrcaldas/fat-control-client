"use client";

import { useEffect, useRef, useState } from "react";
import { Badge, Button, Spinner, Tooltip } from "flowbite-react";
import { FaLinkSlash } from "react-icons/fa6";
import type { Tenant } from "services/routes/tenants";
import { TenantChip, tenantSigla } from "./TenantChip";

interface TenantAssociadoItemProps {
   id: string;
   tenant: Tenant | undefined;
   modelo: string;
   /** Confirmação de desassociação aberta nesta linha (uma por vez, no pai). */
   confirmando: boolean;
   onConfirmar: () => void;
   onCancelar: () => void;
   /** Desassociação desta organização em voo. */
   isRemovendo: boolean;
   /** Qualquer ação do modal em voo. */
   isBusy: boolean;
   onConfirm: () => void;
}

/**
 * Linha de uma organização associada. Desassociar não tem trava no backend e
 * corta na hora a visão da frota daquele projeto, então pede um segundo
 * clique com a consequência escrita, na própria linha.
 */
export function TenantAssociadoItem({
   id,
   tenant,
   modelo,
   confirmando,
   onConfirmar,
   onCancelar,
   isRemovendo,
   isBusy,
   onConfirm,
}: TenantAssociadoItemProps) {
   const removerRef = useRef<HTMLButtonElement>(null);
   const cancelarRef = useRef<HTMLButtonElement>(null);
   const sigla = tenantSigla(id, tenant);

   // Foco no Cancelar ao abrir a confirmação (Enter logo em seguida não
   // desassocia) e de volta ao botão de origem ao cancelar.
   const [devolverFoco, setDevolverFoco] = useState(false);
   useEffect(() => {
      if (confirmando) cancelarRef.current?.focus();
      else if (devolverFoco) {
         removerRef.current?.focus();
         setDevolverFoco(false);
      }
   }, [confirmando, devolverFoco]);

   function cancelar() {
      onCancelar();
      setDevolverFoco(true);
   }

   return (
      <li className="px-3 py-2">
         <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
               <TenantChip id={id} tenant={tenant} />
               {tenant && (
                  <span
                     className="truncate text-sm text-slate-600"
                     title={tenant.organizacao.sigla_3}
                  >
                     {tenant.organizacao.sigla_3}
                  </span>
               )}
               {tenant && !tenant.active && (
                  <Badge color="gray" className="shrink-0">
                     Inativo
                  </Badge>
               )}
            </div>
            {!confirmando && (
               <Tooltip content="Desassociar">
                  <button
                     ref={removerRef}
                     type="button"
                     disabled={isBusy}
                     onClick={onConfirmar}
                     className="inline-flex shrink-0 items-center justify-center rounded p-2 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                     aria-label={`Desassociar ${sigla} do ${modelo}`}
                  >
                     <FaLinkSlash className="h-4 w-4" />
                  </button>
               </Tooltip>
            )}
         </div>

         {confirmando && (
            <div
               role="group"
               aria-label={`Confirmar desassociação de ${sigla}`}
               className="mt-2 space-y-2 rounded border border-red-200 bg-red-50 p-3"
               // O primeiro Escape só cancela a confirmação; sem isso o modal
               // inteiro fecharia e levaria a confirmação junto.
               onKeyDown={(e) => {
                  if (e.key !== "Escape") return;
                  e.stopPropagation();
                  e.preventDefault();
                  if (!isRemovendo) cancelar();
               }}
            >
               <p className="text-sm text-red-800">
                  {sigla} deixa de ver na hora as aeronaves do {modelo} e não
                  poderá mais escolhê-lo no cadastro de tripulante e de
                  aeronave. Os tripulantes dela com esse modelo continuam
                  cadastrados, mas passam a ser recusados ao salvar até trocarem
                  de projeto.
               </p>
               <div className="flex justify-end gap-2">
                  <Button
                     ref={cancelarRef}
                     size="sm"
                     color="light"
                     onClick={cancelar}
                     disabled={isRemovendo}
                  >
                     Cancelar
                  </Button>
                  <Button
                     size="sm"
                     color="red"
                     onClick={() => {
                        if (!isBusy) onConfirm();
                     }}
                     // `aria-disabled` em voo: o botão focado manteria o foco;
                     // `disabled` o jogaria no `body`.
                     disabled={isBusy && !isRemovendo}
                     aria-disabled={isRemovendo}
                     aria-busy={isRemovendo}
                  >
                     {isRemovendo ? (
                        <>
                           <Spinner size="sm" color="white" className="mr-2" />
                           Desassociando…
                        </>
                     ) : (
                        "Desassociar"
                     )}
                  </Button>
               </div>
            </div>
         )}
      </li>
   );
}
