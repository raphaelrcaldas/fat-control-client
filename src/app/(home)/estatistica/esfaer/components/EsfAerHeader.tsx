"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { Button, Checkbox, Label } from "flowbite-react";
import Link from "next/link";
import { HiOutlineUpload } from "react-icons/hi";
import { TbChartAreaLine, TbHistory } from "react-icons/tb";
import { getYearOptions } from "@/../utils/years";
import { SelectDaUrl } from "@/components/SelectDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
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
      <header className="relative overflow-hidden rounded border border-slate-200 bg-white px-5 py-4 shadow-sm">
         <span
            aria-hidden
            className="bg-primary-600 absolute top-0 left-0 h-full w-1"
         />

         <div className="relative flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
               <div className="bg-primary-50 text-primary-600 ring-primary-100 grid h-12 w-12 shrink-0 place-items-center rounded-md ring-1 ring-inset">
                  <TbChartAreaLine className="h-6 w-6" />
               </div>
               <div className="min-w-0">
                  <span className="text-primary-600 block font-mono text-[10px] font-bold tracking-[0.3em] uppercase">
                     Estatística
                  </span>
                  <h1
                     title="Esforço Aéreo"
                     className="truncate text-xl leading-none font-extrabold tracking-tight text-slate-900 sm:text-[28px]"
                  >
                     Esforço Aéreo
                  </h1>
               </div>
            </div>

            {/* No celular só o Ano: Histórico, simulador e Importar saem para
                o header caber numa linha (ver `docs/ai/rules/frontend.md`). */}
            <div className="flex flex-wrap items-center gap-4">
               <Button
                  as={Link}
                  href={`/estatistica/esfaer/historico?ano=${anoRef}`}
                  color="light"
                  size="xs"
                  className="hidden font-semibold whitespace-nowrap sm:flex"
               >
                  <TbHistory className="mr-2 h-4 w-4" />
                  Histórico
               </Button>

               <div className="hidden items-center gap-1.5 sm:flex">
                  <Checkbox
                     id="showSimulador"
                     checked={simuladorMarcado}
                     color="primary"
                     onChange={(e) => marcarSimulador(e.target.checked)}
                  />
                  <Label
                     htmlFor="showSimulador"
                     className="cursor-pointer text-xs text-gray-600"
                  >
                     Exibir simulador
                  </Label>
               </div>

               <PermBased resource="estatistica.esf_aer" requiredPerm="update">
                  <Button
                     color="primary"
                     size="xs"
                     onClick={onImport}
                     className="hidden font-semibold whitespace-nowrap sm:flex"
                  >
                     <HiOutlineUpload className="mr-2 h-4 w-4" />
                     Importar
                  </Button>
               </PermBased>

               <div className="flex items-center gap-2">
                  <Label
                     htmlFor="anoRef"
                     className="sr-only text-xs font-medium text-gray-700 sm:not-sr-only"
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
            </div>
         </div>
      </header>
   );
}
