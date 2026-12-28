"use client";

import { HiOutlineUpload } from "react-icons/hi";
import { TbChartAreaLine, TbHistory } from "react-icons/tb";
import { getYearOptions } from "@/../utils/years";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { NativeSelect } from "@/components/ui/native-select";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { PermBased } from "../../../hooks/usePermBased";

export function EsfAerHeader({
   anoRef,
   onAnoRefChange,
   onImport,
}: {
   anoRef: number;
   onAnoRefChange: (ano: number) => void;
   onImport: () => void;
}) {
   const [ano, escolherAno] = useEscolhaDaUrl(anoRef, onAnoRefChange);

   return (
      <PageHeader
         icon={TbChartAreaLine}
         section="Estatística"
         title="Esforço Aéreo"
      >
         <div className="w-20 sm:w-24">
            <NativeSelect
               aria-label="Ano de referência"
               value={ano}
               onChange={(e) => escolherAno(Number(e.target.value))}
            >
               {getYearOptions({ incluir: [ano] }).map((year) => (
                  <option key={year} value={year}>
                     {year}
                  </option>
               ))}
            </NativeSelect>
         </div>

         {/* No celular só o Ano, para o cabeçalho caber numa linha. */}
         <HeaderAction
            href={`/estatistica/esfaer/historico?ano=${anoRef}`}
            icon={TbHistory}
            label="Histórico"
            variant="outline"
            className="h-[34px] max-sm:hidden"
         />

         <PermBased resource="estatistica.esf_aer" requiredPerm="update">
            <HeaderAction
               icon={HiOutlineUpload}
               label="Importar"
               onClick={onImport}
               className="h-[34px] max-sm:hidden"
            />
         </PermBased>
      </PageHeader>
   );
}
