import type { ReactNode } from "react";
import { GiJoystick } from "react-icons/gi";
import { HiFilter, HiPlus } from "react-icons/hi";

import { PermBased } from "@/app/(home)/hooks/usePermBased";
import { PageHeader } from "@/components/header/PageHeader";
import { HeaderAction } from "@/components/header/HeaderAction";

interface SimuladorHeaderProps {
   showFilters: boolean;
   activeFilterCount: number;
   /** Ano de referencia da listagem; a nova sessao precisa cair nele. */
   ano: number;
   onToggleFilters: () => void;
   children: ReactNode;
}

export default function SimuladorHeader({
   showFilters,
   activeFilterCount,
   ano,
   onToggleFilters,
   children,
}: SimuladorHeaderProps) {
   return (
      <>
         <PageHeader
            icon={GiJoystick}
            section="Instrução"
            title="Simulador de Voo"
         >
            <PermBased resource="estatistica.etapas" requiredPerm="create">
               <HeaderAction
                  href={`/instrucao/simulador/missao/nova?ano=${ano}`}
                  icon={HiPlus}
                  label="Nova Dupla"
               />
            </PermBased>
            <HeaderAction
               icon={HiFilter}
               label="Filtros"
               variant="outline"
               className="px-2.5 sm:px-3"
               onClick={onToggleFilters}
               aria-expanded={showFilters}
               aria-controls="filtros-panel"
               count={activeFilterCount}
            />
         </PageHeader>

         <div
            className={
               showFilters
                  ? "overflow-hidden rounded border border-slate-200 shadow-sm"
                  : "hidden"
            }
         >
            {children}
         </div>
      </>
   );
}
