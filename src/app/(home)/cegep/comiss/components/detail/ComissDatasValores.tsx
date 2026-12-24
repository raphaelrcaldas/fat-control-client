"use client";

import { useMemo } from "react";
import { isoDateToString } from "utils/dateHandler";
import { realCurrency } from "utils/financeiro";
import { ComissWithMiss } from "services/routes/cegep/comiss";
import { SectionWrapper } from "../../../components/SectionWrapper";

export function ComissDatasValores({ comiss }: { comiss: ComissWithMiss }) {
   const { dataAbertura, dataFechamento } = useMemo(
      () => ({
         dataAbertura: isoDateToString(comiss.data_ab),
         dataFechamento: isoDateToString(comiss.data_fc),
      }),
      [comiss.data_ab, comiss.data_fc]
   );

   return (
      <SectionWrapper title="Datas e Valores">
         <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <PeriodoCard
               dotClass="bg-emerald-500"
               titleClass="text-emerald-800"
               titulo="Abertura"
               data={dataAbertura}
               dataLabel="Data"
               qtd={comiss.qtd_aj_ab}
               valor={comiss.valor_aj_ab}
            />
            <PeriodoCard
               dotClass="bg-orange-500"
               titleClass="text-orange-800"
               titulo="Fechamento"
               data={dataFechamento}
               dataLabel="Data Prevista"
               qtd={comiss.qtd_aj_fc}
               valor={comiss.valor_aj_fc}
            />
         </div>
      </SectionWrapper>
   );
}

interface PeriodoCardProps {
   dotClass: string;
   titleClass: string;
   titulo: string;
   data: string;
   dataLabel: string;
   qtd: number;
   valor: number;
}

function PeriodoCard({
   dotClass,
   titleClass,
   titulo,
   data,
   dataLabel,
   qtd,
   valor,
}: PeriodoCardProps) {
   return (
      <div className="rounded bg-slate-50 p-3">
         <h4
            className={`mb-1 flex items-center gap-2 text-xs font-semibold ${titleClass}`}
         >
            <div className={`h-2 w-2 rounded-full ${dotClass}`} />
            {titulo}
         </h4>
         {/* No celular a coluna do valor segue o conteúdo: em um terço,
             "R$ 113.413,20" passava da caixa. */}
         <div className="grid grid-cols-[1fr_1fr_auto] gap-2 sm:grid-cols-3 sm:gap-4">
            <Stat valor={data} label={dataLabel} />
            <Stat valor={Number(qtd).toFixed(1)} label="Ajuda de Custo" />
            <Stat valor={realCurrency(valor)} label="Valor" />
         </div>
      </div>
   );
}

function Stat({ valor, label }: { valor: string; label: string }) {
   return (
      <div className="text-center">
         <span className="block text-sm font-semibold text-gray-900 tabular-nums">
            {valor}
         </span>
         <span className="text-xs text-gray-500">{label}</span>
      </div>
   );
}
