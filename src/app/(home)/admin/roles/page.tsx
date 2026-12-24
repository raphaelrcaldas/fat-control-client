"use client";

import { FaShieldHalved, FaCubes, FaKey } from "react-icons/fa6";
import { Tabs, TabItem } from "flowbite-react";
import { PageHeader } from "@/components/header/PageHeader";
import PermDenied from "@/app/components/permDenied";
import { useIsSystemAdmin } from "@/app/(home)/hooks/useSystemAdmin";
import RolesTab from "./components/roles/RolesTab";
import ResourcesTab from "./components/resources/ResourcesTab";
import PermissionsTab from "./components/permissions/PermissionsTab";

const NOTA =
   "Catálogo global — vale para todas as organizações, não só a ativa";

// Tabs underline em slate: escopo de admin de SISTEMA, sem cor de marca.
// `rounded-t!` porque o tema base do Flowbite injeta `rounded-t-lg` no item
// ativo — sem o important as abas ficariam com raios diferentes entre si.
const tabsTheme = {
   base: "flex flex-col gap-3.5",
   tablist: {
      base: "flex text-center",
      variant: {
         underline: "-mb-px flex flex-wrap gap-1 border-b border-slate-200",
      },
      tabitem: {
         base: "flex items-center justify-center gap-2 rounded-t! px-3.5 py-2 text-xs font-medium transition-colors first:ml-0 focus:outline-none disabled:cursor-not-allowed disabled:text-gray-500",
         variant: {
            underline: {
               base: "",
               active: {
                  on: "border-b-2 border-slate-700 bg-slate-50 font-semibold text-slate-800",
                  off: "border-b-2 border-transparent text-slate-500 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-700",
               },
            },
         },
         icon: "h-4 w-4",
      },
   },
   tabpanel: "focus:outline-none",
};

export default function RolePage() {
   // O admin de unidade lê os perfis na API, mas só o de sistema os grava
   const isSystemAdmin = useIsSystemAdmin();
   if (!isSystemAdmin) return <PermDenied />;

   return (
      <div className="space-y-2">
         <PageHeader
            tone="system"
            icon={FaShieldHalved}
            section="Administração do sistema"
            title="Perfis & Permissões"
            note={<span title={NOTA}>{NOTA}</span>}
         />

         <Tabs
            aria-label="Tabs de catálogo de acesso"
            variant="underline"
            theme={tabsTheme}
         >
            <TabItem active title="Perfis" icon={FaShieldHalved}>
               <RolesTab />
            </TabItem>

            <TabItem title="Recursos" icon={FaCubes}>
               <ResourcesTab />
            </TabItem>

            <TabItem title="Permissões" icon={FaKey}>
               <PermissionsTab />
            </TabItem>
         </Tabs>
      </div>
   );
}
