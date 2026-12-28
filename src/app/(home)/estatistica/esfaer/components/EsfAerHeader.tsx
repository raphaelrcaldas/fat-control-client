"use client";

import Link from "next/link";
import { HiOutlineUpload } from "react-icons/hi";
import { TbChartAreaLine, TbHistory } from "react-icons/tb";
import { getYearOptions } from "@/../utils/years";
import { PageHeader } from "@/components/header/PageHeader";
import { Button, buttonVariants } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { Tooltip } from "@/components/ui/tooltip";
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
         <Tooltip content="Histórico">
            <Link
               href={`/estatistica/esfaer/historico?ano=${anoRef}`}
               aria-label="Histórico"
               className={buttonVariants({
                  variant: "outline",
                  size: "icon",
                  className: "size-[34px] max-sm:hidden",
               })}
            >
               <TbHistory aria-hidden />
            </Link>
         </Tooltip>

         <PermBased resource="estatistica.esf_aer" requiredPerm="update">
            <Tooltip content="Importar">
               <Button
                  size="icon"
                  className="size-[34px] max-sm:hidden"
                  aria-label="Importar"
                  onClick={onImport}
               >
                  <HiOutlineUpload aria-hidden />
               </Button>
            </Tooltip>
         </PermBased>
      </PageHeader>
   );
}
