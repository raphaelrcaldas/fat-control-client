"use client";

import { useEffect } from "react";
import {
   useSearchParamsUpdater,
   getStringParam,
} from "@/hooks/useSearchParamsState";
import clsx from "clsx";
import { HiClipboardList, HiChartPie, HiOutlineBeaker } from "react-icons/hi";
import { ListaPage } from "./listaPage";
import { GestaoFiscalPage } from "./gestaoFiscal";
import { PropostasTab } from "./propostas/PropostasTab";
import { PermBased, usePermBased } from "@/app/(home)/hooks/usePermBased";
import { PageHeader } from "@/components/header/PageHeader";

const TAB_NAMES = ["registros", "gestao_fiscal", "propostas"] as const;

export default function ComissPage() {
   const { searchParams, setParams } = useSearchParamsUpdater();
   const { hasPerm } = usePermBased();

   const canViewFiscal = hasPerm("cegep.orcamento", "view");
   const canViewPropostas = hasPerm("cegep.comiss.propostas", "view");

   const activeTabName = getStringParam(searchParams, "tab", "registros");
   const requestedTabIndex = Math.max(
      TAB_NAMES.indexOf(activeTabName as (typeof TAB_NAMES)[number]),
      0
   );
   // Sem permissao, ignora o ?tab pedido e cai em "registros"
   const deniedTab =
      (requestedTabIndex === 1 && !canViewFiscal) ||
      (requestedTabIndex === 2 && !canViewPropostas);
   const activeTabIndex = deniedTab ? 0 : requestedTabIndex;

   // Limpa o ?tab proibido da URL para não deixar o estado inconsistente.
   useEffect(() => {
      if (deniedTab) setParams({ tab: undefined });
   }, [deniedTab, setParams]);

   function handleTabChange(tabName: string) {
      setParams({
         tab: tabName === "registros" ? undefined : tabName,
      });
   }

   return (
      <div className="flex flex-col space-y-2">
         <PageHeader
            icon={HiClipboardList}
            section="Gestão CEGEP"
            title="Comissionamentos"
         />

         {/* Navegacao por abas — sobria */}
         <div className="flex gap-1 rounded border border-slate-200 bg-white p-1 shadow-sm">
            <TabButton
               active={activeTabIndex === 0}
               icon={<HiClipboardList className="h-4 w-4" />}
               label="Registros"
               onClick={() => handleTabChange("registros")}
            />
            {canViewFiscal && (
               <TabButton
                  active={activeTabIndex === 1}
                  icon={<HiChartPie className="h-4 w-4" />}
                  label="Gestão Fiscal"
                  onClick={() => handleTabChange("gestao_fiscal")}
               />
            )}
            {canViewPropostas && (
               <TabButton
                  active={activeTabIndex === 2}
                  icon={<HiOutlineBeaker className="h-4 w-4" />}
                  label="Propostas"
                  onClick={() => handleTabChange("propostas")}
               />
            )}
         </div>

         {/* Conteudo da aba */}
         {activeTabIndex === 0 && <ListaPage />}
         {activeTabIndex === 1 && (
            <PermBased resource="cegep.orcamento" requiredPerm="view">
               <GestaoFiscalPage />
            </PermBased>
         )}
         {activeTabIndex === 2 && (
            <PermBased resource="cegep.comiss.propostas" requiredPerm="view">
               <PropostasTab />
            </PermBased>
         )}
      </div>
   );
}

interface TabButtonProps {
   active: boolean;
   icon: React.ReactNode;
   label: string;
   onClick: () => void;
}

function TabButton({ active, icon, label, onClick }: TabButtonProps) {
   return (
      <button
         type="button"
         aria-pressed={active}
         onClick={onClick}
         className={clsx(
            "flex flex-auto items-center justify-center gap-1 rounded px-1 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:flex-1 sm:gap-2",
            active
               ? "bg-primary-50 text-primary-700 ring-primary-100 ring-1 ring-inset"
               : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
         )}
      >
         <span className="max-[359px]:hidden">{icon}</span>
         {label}
      </button>
   );
}
