"use client";

import { getYearOptions } from "@/../utils/years";
import { DetailHeader } from "@/components/header/DetailHeader";
import { NativeSelect } from "@/components/ui/native-select";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";

export function HistoricoHeader({
   anoRef,
   onAnoRefChange,
}: {
   anoRef: number;
   onAnoRefChange: (ano: number) => void;
}) {
   const [ano, escolherAno] = useEscolhaDaUrl(anoRef, onAnoRefChange);

   return (
      <DetailHeader
         backHref={`/estatistica/esfaer?ano=${anoRef}`}
         backLabel="Esforço Aéreo"
         eyebrow="Esforço Aéreo"
         title="Histórico"
      >
         <div className="w-20 sm:w-24">
            <NativeSelect
               aria-label="Ano"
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
      </DetailHeader>
   );
}
