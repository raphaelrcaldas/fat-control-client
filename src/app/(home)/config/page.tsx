"use client";

import { MdSettings } from "react-icons/md";
import PermDenied from "@/app/components/permDenied";
import { useAuth } from "@/app/context/auth";
import { useRoleBased } from "@/app/(home)/hooks/useRoleBased";
import { CargosSection } from "./components/CargosSection";
import { FuncoesSection } from "./components/FuncoesSection";
import { PageHeader } from "@/components/header/PageHeader";

export default function ConfigPage() {
   const { activeOrg, orgs } = useAuth();
   const { hasRole } = useRoleBased();
   const org = orgs.find((o) => o.organizacao_id === activeOrg);

   // Gravar aqui exige admin; o menu já esconde, mas a URL abre direto
   if (!hasRole(["admin"])) return <PermDenied />;

   return (
      <div className="space-y-2">
         <PageHeader
            icon={MdSettings}
            section={org?.sigla?.toUpperCase() ?? "Organização"}
            title="Configurações"
         />

         <CargosSection />
         <FuncoesSection key={activeOrg} />
      </div>
   );
}
