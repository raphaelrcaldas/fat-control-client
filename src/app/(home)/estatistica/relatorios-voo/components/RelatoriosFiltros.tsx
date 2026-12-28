"use client";

import { DateFilterInput } from "@/components/DateFilterInput";
import { ListFilters } from "@/components/lista/ListFilters";
import { NativeSelect } from "@/components/ui/native-select";
import { isoDateToString, todayIso } from "utils/dateHandler";
import { contar } from "utils/plural";
import type { useRelatoriosParams } from "../hooks/useRelatoriosParams";

interface Props {
   filtros: ReturnType<typeof useRelatoriosParams>;
   contagem: Record<string, number> | undefined;
   /** Relatórios do recorte; ausente enquanto a consulta está em curso. */
   quantidade: number | undefined;
}

export function RelatoriosFiltros({ filtros, contagem, quantidade }: Props) {
   const { padrao, exibido, escolher, gravarData } = filtros;
   const hoje = todayIso();

   // Só quem tem relatório no período, e a filtrada mesmo sem nenhum.
   const anvs = Object.keys(contagem ?? {}).filter((a) => contagem[a] > 0);
   if (exibido.anv && !anvs.includes(exibido.anv)) anvs.push(exibido.anv);
   anvs.sort((a, b) => a.localeCompare(b));
   const total = contagem && Object.values(contagem).reduce((a, b) => a + b, 0);

   const data = (campo: "data_ini" | "data_fim", rotulo: string) => (
      <label className="min-w-0 flex-1 md:w-34 md:flex-none">
         <span className="sr-only">{rotulo}</span>
         {/* `aoConcluir`: o dia pela metade não pode arrastar a outra data. */}
         <DateFilterInput
            id={`relatorios-${campo}`}
            value={exibido[campo]}
            max={hoje}
            aoConcluir
            onCommit={(v) => gravarData(campo, v)}
         />
      </label>
   );

   return (
      <ListFilters
         className="lg:rounded lg:border lg:bg-white lg:shadow-sm"
         antes={
            <div className="md:w-52">
               <NativeSelect
                  aria-label="Aeronave"
                  value={exibido.anv ?? ""}
                  onChange={(e) =>
                     escolher({
                        ...exibido,
                        anv: e.target.value || undefined,
                     })
                  }
               >
                  <option value="">
                     Todas as aeronaves
                     {total !== undefined && ` (${total})`}
                  </option>
                  {anvs.map((a) => (
                     <option key={a} value={a}>
                        {a}
                        {contagem && ` (${contagem[a] ?? 0})`}
                     </option>
                  ))}
               </NativeSelect>
            </div>
         }
         chips={[]}
         resumo={`${isoDateToString(exibido.data_ini).slice(0, 5)} a ${isoDateToString(exibido.data_fim).slice(0, 5)}`}
         podeLimpar={
            !!exibido.anv ||
            exibido.data_ini !== padrao.data_ini ||
            exibido.data_fim !== padrao.data_fim
         }
         onClear={() => escolher({ ...padrao, anv: undefined })}
         resultado={
            quantidade === undefined
               ? "Ver relatórios"
               : `Ver ${contar(quantidade, ["relatório", "relatórios"])}`
         }
      >
         <div
            role="group"
            aria-label="Período"
            className="flex flex-col gap-1.5 text-xs text-slate-600 md:flex-row md:items-center md:gap-2"
         >
            <span aria-hidden className="font-semibold">
               Período
            </span>
            <div className="flex items-center gap-2">
               {data("data_ini", "Data inicial")}
               <span aria-hidden className="max-md:hidden">
                  a
               </span>
               {data("data_fim", "Data final")}
            </div>
         </div>
      </ListFilters>
   );
}
