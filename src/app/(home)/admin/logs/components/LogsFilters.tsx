"use client";

import { DateFilterInput } from "@/components/DateFilterInput";
import { ListFilters } from "@/components/lista/ListFilters";
import { NativeSelect } from "@/components/ui/native-select";
import { isoDateToString } from "utils/dateHandler";
import { ACAO_PADRAO, TODAS, useLogsFilters } from "../hooks/useLogsFilters";
import { OPCOES_DE_ACAO } from "./acoes";

const CAMPO_COM_NOME =
   "flex items-center gap-1.5 text-xs text-slate-600 max-md:flex-col max-md:items-stretch";

export function LogsFilters({
   filtros,
   resultado,
}: {
   filtros: ReturnType<typeof useLogsFilters>;
   resultado: string;
}) {
   const { acao, inicio, fim } = filtros;
   const nomeDaAcao =
      acao === TODAS
         ? "Todas as ações"
         : OPCOES_DE_ACAO.find((o) => o.value === acao)?.label;
   const foraDoPadrao = acao !== ACAO_PADRAO;

   const chips = [
      foraDoPadrao && {
         key: "acao",
         label: nomeDaAcao,
         onRemove: () => filtros.setAcao(ACAO_PADRAO),
      },
      inicio && {
         key: "inicio",
         label: `De ${isoDateToString(inicio)}`,
         onRemove: () => filtros.removerData("start"),
      },
      fim && {
         key: "fim",
         label: `Até ${isoDateToString(fim)}`,
         onRemove: () => filtros.removerData("end"),
      },
   ].filter(Boolean) as { key: string; label: string; onRemove: () => void }[];

   return (
      <ListFilters
         busca={{
            label: "Buscar militar",
            placeholder: "Buscar militar por nome",
            value: filtros.busca,
            onChange: filtros.setBusca,
         }}
         chips={chips}
         onClear={filtros.limpar}
         resultado={resultado}
         resumo={
            foraDoPadrao ? (acao === TODAS ? "Todas" : nomeDaAcao) : undefined
         }
      >
         <label className={CAMPO_COM_NOME}>
            <span className="md:sr-only">Ação</span>
            <span className="md:w-44">
               <NativeSelect
                  aria-label="Ação"
                  value={acao}
                  onChange={(e) => filtros.setAcao(e.target.value)}
               >
                  <option value={TODAS}>Todas as ações</option>
                  {OPCOES_DE_ACAO.map(({ value, label }) => (
                     <option key={value} value={value}>
                        {label}
                     </option>
                  ))}
               </NativeSelect>
            </span>
         </label>
         <label className={CAMPO_COM_NOME}>
            De
            <span className="md:w-34">
               <DateFilterInput
                  id="logs-inicio"
                  value={inicio}
                  // Limites pela URL: pelo exibido mudariam no meio do clique
                  // que troca de campo, e ele perderia o foco.
                  max={filtros.urlPeriodo.end || undefined}
                  onCommit={(v) => filtros.gravarData("start", v)}
               />
            </span>
         </label>
         <label className={CAMPO_COM_NOME}>
            Até
            <span className="md:w-34">
               <DateFilterInput
                  id="logs-fim"
                  value={fim}
                  min={filtros.urlPeriodo.start || undefined}
                  onCommit={(v) => filtros.gravarData("end", v)}
               />
            </span>
         </label>
      </ListFilters>
   );
}
