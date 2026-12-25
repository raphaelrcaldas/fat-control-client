"use client";

import { Checkbox, Label } from "flowbite-react";
import { HiCurrencyDollar, HiPlus } from "react-icons/hi";
import { SystemAdminOnly } from "../../../hooks/useSystemAdmin";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";

interface DiariaHeaderProps {
   onlyActive: boolean;
   onOnlyActiveChange: (value: boolean) => void;
   onCreateClick: () => void;
}

export function DiariaHeader({
   onlyActive,
   onOnlyActiveChange,
   onCreateClick,
}: DiariaHeaderProps) {
   return (
      <PageHeader
         tone="system"
         icon={HiCurrencyDollar}
         section="Administração"
         title="Diárias"
      >
         {/* No celular o filtro sai para o header caber numa linha. */}
         <div className="hidden items-center gap-2 sm:flex">
            <Checkbox
               id="onlyActive"
               checked={onlyActive}
               onChange={(e) => onOnlyActiveChange(e.target.checked)}
               color="dark"
            />
            <Label
               htmlFor="onlyActive"
               className="cursor-pointer text-xs font-medium text-gray-700"
            >
               Somente vigentes
            </Label>
         </div>

         <SystemAdminOnly>
            <HeaderAction
               icon={HiPlus}
               label="Nova Diária"
               variant="outline"
               onClick={onCreateClick}
            />
         </SystemAdminOnly>
      </PageHeader>
   );
}
