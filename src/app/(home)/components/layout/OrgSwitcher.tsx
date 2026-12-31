"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import {
   FaBuilding,
   FaCheck,
   FaChevronDown,
   FaShieldHalved,
} from "react-icons/fa6";
import { buttonVariants } from "@/components/ui/button";
import {
   Popover,
   PopoverContent,
   PopoverTitle,
   PopoverTrigger,
} from "@/components/ui/popover";
import { useAuth } from "@/app/context/auth";
import { brasaoUrl } from "@/lib/orgBrasao";
import { trocarOrg } from "@/lib/trocarOrg";
import { confirmarSaida } from "@/hooks/useUnsavedChangesGuard";
import { useToast } from "@/app/context/toast";
import type { OrgScope } from "services/routes/users";
import LoadingOverlay from "./loadingOverlay";

function orgLabel(org: OrgScope): string {
   return org.sigla ? org.sigla.toUpperCase() : "Sistema";
}

/** Brasão da organização; escudo no Sistema e prédio em quem não tem brasão. */
function OrgEmblema({ org }: { org: OrgScope }) {
   const brasao = brasaoUrl(org.organizacao_id);
   if (brasao) {
      return (
         <img src={brasao} alt="" className="size-7 shrink-0 object-contain" />
      );
   }
   const Icone = org.organizacao_id === null ? FaShieldHalved : FaBuilding;
   return (
      <span
         aria-hidden
         className="grid size-7 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-600"
      >
         <Icone className="size-3.5" />
      </span>
   );
}

export function OrgSwitcher() {
   const { activeOrg, orgs } = useAuth();
   const { push } = useToast();
   const [switchingTo, setSwitchingTo] = useState<OrgScope | null>(null);
   const [aberto, setAberto] = useState(false);
   const botaoRef = useRef<HTMLButtonElement>(null);
   const devolverFoco = useRef(false);

   // Depois de uma falha o foco volta ao botão. Em efeito: no render do
   // `setSwitchingTo(null)` ele ainda está `disabled`.
   useEffect(() => {
      if (switchingTo || !devolverFoco.current) return;
      devolverFoco.current = false;
      botaoRef.current?.focus();
   }, [switchingTo]);

   // Sem escolha a fazer (0 ou 1 vínculo), não há o que trocar: nem selo.
   if (!orgs || orgs.length <= 1) return null;

   const current = orgs.find((o) => o.organizacao_id === activeOrg) ?? orgs[0];

   async function handleSwitch(org: OrgScope) {
      setAberto(false);
      if (org.organizacao_id === activeOrg) return;
      if (!confirmarSaida()) return;

      setSwitchingTo(org);
      const erro = await trocarOrg(org);
      if (erro) {
         push({ type: "error", message: erro });
         devolverFoco.current = true;
         setSwitchingTo(null);
      }
   }

   return (
      <>
         {/* Fica até a página ir embora: no sucesso `trocarOrg` recarrega e
             nunca devolve o controle, então não há `setSwitchingTo(null)`. */}
         {switchingTo && (
            <LoadingOverlay
               message={`Trocando para ${orgLabel(switchingTo)}...`}
            />
         )}
         <Popover open={aberto} onOpenChange={setAberto}>
            <PopoverTrigger
               ref={botaoRef}
               disabled={!!switchingTo}
               className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className:
                     "data-popup-open:bg-muted font-semibold max-lg:gap-1.5 max-lg:px-2",
               })}
            >
               <FaBuilding className="text-primary-600" aria-hidden />
               {orgLabel(current)}
               <FaChevronDown className="size-3 text-slate-500" aria-hidden />
            </PopoverTrigger>
            {/* `rounded-lg` a pedido do usuário: exceção ao raio padrão. */}
            <PopoverContent
               align="end"
               sideOffset={12}
               className="w-52 rounded-lg p-1"
            >
               <PopoverTitle className="px-2 pt-1.5 pb-1 font-medium text-slate-500">
                  Organização ativa
               </PopoverTitle>
               <ul className="space-y-0.5">
                  {orgs.map((org) => {
                     const isActive = org.organizacao_id === activeOrg;
                     return (
                        <li key={org.organizacao_id ?? "sistema"}>
                           <button
                              type="button"
                              aria-current={isActive || undefined}
                              onClick={() => handleSwitch(org)}
                              className={clsx(
                                 "focus-visible:ring-primary flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-inset",
                                 isActive
                                    ? "bg-primary-50"
                                    : "hover:bg-slate-50"
                              )}
                           >
                              <OrgEmblema org={org} />
                              <span className="min-w-0 flex-1">
                                 <span
                                    title={orgLabel(org)}
                                    className={clsx(
                                       "block truncate font-semibold",
                                       isActive
                                          ? "text-primary-700"
                                          : "text-slate-900"
                                    )}
                                 >
                                    {orgLabel(org)}
                                 </span>
                                 <span
                                    title={org.role.toUpperCase()}
                                    className="block truncate text-slate-600 uppercase"
                                 >
                                    {org.role}
                                 </span>
                              </span>
                              {isActive && (
                                 <FaCheck
                                    aria-hidden
                                    className="text-primary-600 size-3 shrink-0"
                                 />
                              )}
                           </button>
                        </li>
                     );
                  })}
               </ul>
            </PopoverContent>
         </Popover>
      </>
   );
}
