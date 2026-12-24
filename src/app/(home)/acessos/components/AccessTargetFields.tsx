"use client";

import { Button, Label, Select } from "flowbite-react";
import { FaSearch } from "react-icons/fa";
import type { Tenant } from "services/routes/tenants";
import { useAuth } from "@/app/context/auth";
import { tenantLabel } from "../helpers/tenantLabel";
import type { AccessUser } from "../helpers/types";
import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";

/** Militar e organização do fluxo "Adicionar". */
export function AccessTargetFields({
   user,
   orgId,
   tenants,
   disabled,
   onSearch,
   onPickOrg,
}: {
   user: AccessUser | null;
   orgId: string | null;
   tenants: Tenant[];
   disabled: boolean;
   onSearch: () => void;
   onPickOrg: (orgId: string | null) => void;
}) {
   const { activeOrg } = useAuth();
   // null = admin do sistema; senão, admin de um tenant (travado no próprio)
   const isSystemAdmin = activeOrg === null;
   // Só tenants ativos podem receber vínculos
   const options = tenants.filter((t) =>
      isSystemAdmin ? t.active : t.organizacao_id === activeOrg
   );

   return (
      <>
         <Button
            color="light"
            size="sm"
            disabled={disabled}
            onClick={onSearch}
            className="w-full text-xs"
         >
            <FaSearch aria-hidden className="mr-2" />
            {user ? "Trocar militar" : "Buscar militar"}
         </Button>
         <div className="space-y-1">
            <Label htmlFor="acesso-org" className="text-xs font-semibold">
               Organização
            </Label>
            <Select
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="acesso-org"
               value={orgId ?? ""}
               disabled={!isSystemAdmin || disabled}
               onChange={(e) => onPickOrg(e.target.value || null)}
            >
               {isSystemAdmin && <option value="">Sistema (global)</option>}
               {options.map((t) => (
                  <option key={t.organizacao_id} value={t.organizacao_id}>
                     {tenantLabel(t)}
                  </option>
               ))}
            </Select>
         </div>
      </>
   );
}
