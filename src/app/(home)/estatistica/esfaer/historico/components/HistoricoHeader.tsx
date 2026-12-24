"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { Label } from "flowbite-react";
import { getYearOptions } from "@/../utils/years";
import { SelectDaUrl } from "@/components/SelectDaUrl";
import { DetailHeader } from "@/components/header/DetailHeader";

interface HistoricoHeaderProps {
   anoRef: number;
   onAnoRefChange: (ano: number) => void;
}

export function HistoricoHeader({
   anoRef,
   onAnoRefChange,
}: HistoricoHeaderProps) {
   // Links históricos mantêm seu ano disponível sem mudar o catálogo do painel.
   const yearOptions = getYearOptions({ incluir: [anoRef] });

   return (
      <DetailHeader
         backHref={`/estatistica/esfaer?ano=${anoRef}`}
         backLabel="Esforço Aéreo"
         eyebrow="Esforço Aéreo"
         title="Histórico"
      >
         <div className="flex items-center gap-2">
            <Label
               htmlFor="anoRef"
               className="sr-only font-mono text-[10px] font-bold tracking-[0.2em] text-slate-500 uppercase sm:not-sr-only"
            >
               Ano
            </Label>
            <SelectDaUrl
               id="anoRef"
               value={anoRef}
               sizing="sm"
               // O `sm` do Flowbite só reduz a fonte a partir de 640px.
               theme={CAMPO_COMPACTO}
               onChange={(value) => onAnoRefChange(Number(value))}
               className="w-22"
            >
               {yearOptions.map((year) => (
                  <option key={year} value={year}>
                     {year}
                  </option>
               ))}
            </SelectDaUrl>
         </div>
      </DetailHeader>
   );
}
