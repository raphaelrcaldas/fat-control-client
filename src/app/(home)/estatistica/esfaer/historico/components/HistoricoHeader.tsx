"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import Link from "next/link";
import { Label } from "flowbite-react";
import { TbArrowLeft, TbChartHistogram } from "react-icons/tb";
import { getYearOptions } from "@/../utils/years";
import { SelectDaUrl } from "@/components/SelectDaUrl";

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
      <header className="relative overflow-hidden rounded border border-slate-200 bg-white px-5 py-4 shadow-sm">
         <span
            aria-hidden
            className="bg-primary-600 absolute top-0 left-0 h-full w-1"
         />

         <div className="relative flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
               <div className="bg-primary-50 text-primary-600 ring-primary-100 grid h-12 w-12 shrink-0 place-items-center rounded-md ring-1 ring-inset">
                  <TbChartHistogram className="h-6 w-6" />
               </div>
               <div className="min-w-0">
                  <Link
                     href={`/estatistica/esfaer?ano=${anoRef}`}
                     className="group hover:text-primary-600 -ml-0.5 inline-flex min-h-[24px] min-w-[24px] items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.3em] text-slate-500 uppercase transition-colors"
                  >
                     <TbArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
                     Esforço Aéreo
                  </Link>
                  <h1
                     title="Histórico de Esforço Aéreo"
                     className="truncate text-xl leading-none font-extrabold tracking-tight text-slate-900 sm:text-[28px]"
                  >
                     Histórico de Esforço Aéreo
                  </h1>
                  <p
                     className="mt-1 truncate text-xs text-gray-500"
                     title="Evolução das horas alocadas ao longo do ano"
                  >
                     Evolução das horas alocadas ao longo do ano
                  </p>
               </div>
            </div>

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
         </div>
      </header>
   );
}
