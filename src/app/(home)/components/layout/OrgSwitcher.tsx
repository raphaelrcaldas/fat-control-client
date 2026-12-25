"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { FaBuilding, FaCheck, FaChevronDown } from "react-icons/fa6";
import {
   Popover,
   PopoverContent,
   PopoverTitle,
   PopoverTrigger,
} from "@/components/ui/popover";
import { useAuth } from "@/app/context/auth";
import { trocarOrg } from "@/lib/trocarOrg";
import { confirmarSaida } from "@/hooks/useUnsavedChangesGuard";
import { useToast } from "@/app/context/toast";
import type { OrgScope } from "services/routes/users";
import LoadingOverlay from "./loadingOverlay";

function orgLabel(org: OrgScope): string {
   return org.sigla ? org.sigla.toUpperCase() : "Sistema";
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
      // shrink-0 + ml-2: o switcher nunca é comprimido pela marca — quem cede
      // espaço na navbar estreita é o wordmark (min-w-0/truncate no navbar).
      <div className="ml-1 shrink-0 sm:ml-2">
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
               className="focus-visible:ring-primary-600 flex items-center gap-1.5 rounded bg-white/60 px-2 py-1.5 text-xs font-semibold text-gray-700 shadow-sm transition-colors hover:bg-white focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:gap-2 sm:px-3"
            >
               <FaBuilding className="text-primary-600" aria-hidden />
               {orgLabel(current)}
               <FaChevronDown className="h-3 w-3 text-gray-400" aria-hidden />
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80">
               <PopoverTitle className="flex h-10 items-center border-b border-slate-200 px-3 text-slate-900">
                  Organização ativa
               </PopoverTitle>
               <ul className="divide-y divide-slate-200">
                  {orgs.map((org) => {
                     const isActive = org.organizacao_id === activeOrg;
                     return (
                        <li key={org.organizacao_id ?? "sistema"}>
                           <button
                              type="button"
                              aria-current={isActive || undefined}
                              onClick={() => handleSwitch(org)}
                              className="focus-visible:ring-primary flex w-full items-center justify-between gap-4 px-3 py-2.5 text-left outline-hidden transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset"
                           >
                              <span>
                                 <span
                                    className={clsx(
                                       "block font-semibold",
                                       isActive
                                          ? "text-primary-700"
                                          : "text-slate-900"
                                    )}
                                 >
                                    {orgLabel(org)}
                                 </span>
                                 <span className="block text-slate-500 uppercase">
                                    {org.role}
                                 </span>
                              </span>
                              {isActive && (
                                 <FaCheck
                                    aria-hidden
                                    className="text-primary-600 h-3 w-3 shrink-0"
                                 />
                              )}
                           </button>
                        </li>
                     );
                  })}
               </ul>
            </PopoverContent>
         </Popover>
      </div>
   );
}
