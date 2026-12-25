"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { Checkbox, Label } from "flowbite-react";
import { HiOutlineUpload } from "react-icons/hi";
import { TbChartAreaLine, TbHistory } from "react-icons/tb";
import { getYearOptions } from "@/../utils/years";
import { SelectDaUrl } from "@/components/SelectDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { PermBased } from "../../../hooks/usePermBased";

interface EsfAerHeaderProps {
   anoRef: number;
   onAnoRefChange: (ano: number) => void;
   showSimulador: boolean;
   onShowSimuladorChange: (value: boolean) => void;
   onImport: () => void;
}

export function EsfAerHeader({
   anoRef,
   onAnoRefChange,
   showSimulador,
   onShowSimuladorChange,
   onImport,
}: EsfAerHeaderProps) {
   const yearOptions = getYearOptions({ incluir: [anoRef] });
   // A marcação aparece na hora; `router.replace` é transição e a URL só
   // comita depois (ver `useEscolhaDaUrl`).
   const [simuladorMarcado, marcarSimulador] = useEscolhaDaUrl(
      showSimulador,
      onShowSimuladorChange
   );

   return (
      <PageHeader
         icon={TbChartAreaLine}
         section="Estatística"
         title="Esforço Aéreo"
      >
         {/* No celular só o Ano: Histórico, simulador e Importar saem para
                o header caber numa linha (ver `docs/ai/rules/frontend.md`). */}
         <HeaderAction
            href={`/estatistica/esfaer/historico?ano=${anoRef}`}
            icon={TbHistory}
            label="Histórico"
            variant="outline"
            size="xs"
            className="hidden sm:flex"
         />

         <div className="hidden items-center gap-1.5 md:flex">
            <Checkbox
               id="showSimulador"
               aria-label="Exibir simulador"
               checked={simuladorMarcado}
               color="primary"
               onChange={(e) => marcarSimulador(e.target.checked)}
            />
            <Label
               htmlFor="showSimulador"
               className="cursor-pointer text-xs text-gray-600"
            >
               <span className="lg:hidden">Simulador</span>
               <span className="hidden lg:inline">Exibir simulador</span>
            </Label>
         </div>

         <PermBased resource="estatistica.esf_aer" requiredPerm="update">
            <HeaderAction
               icon={HiOutlineUpload}
               label="Importar"
               size="xs"
               onClick={onImport}
               className="hidden sm:flex"
            />
         </PermBased>

         <div className="flex items-center gap-2">
            <Label
               htmlFor="anoRef"
               className="sr-only text-xs font-medium text-gray-700 xl:not-sr-only"
            >
               Ano Referência
            </Label>
            <SelectDaUrl
               id="anoRef"
               value={anoRef}
               sizing="sm"
               // O `sm` do Flowbite só reduz a fonte a partir de 640px.
               theme={CAMPO_COMPACTO}
               onChange={(value) => onAnoRefChange(Number(value))}
               className="w-20 sm:w-24"
            >
               {yearOptions.map((year) => (
                  <option key={year} value={year}>
                     {year}
                  </option>
               ))}
            </SelectDaUrl>
         </div>
      </PageHeader>
   );
}
