"use client";

import { DateFilterInput } from "@/components/DateFilterInput";
import { ListFilters } from "@/components/lista/ListFilters";
import { NativeSelect } from "@/components/ui/native-select";
import type { OperTipo } from "services/routes/ops/operacoes";
import { isoDateToString } from "utils/dateHandler";
import type { useOperacoesFilters } from "../hooks/useOperacoesFilters";
import { TIPOS } from "../schemas/operacaoSchema";

export function OperacoesFilters({
   filtros,
   resultado,
}: {
   filtros: ReturnType<typeof useOperacoesFilters>;
   resultado: string;
}) {
   const {
      padrao,
      daUrl,
      exibido,
      escolher,
      busca,
      setBusca,
      gravarData,
      tirarFiltro,
      limpar,
   } = filtros;

   const chips = (
      [
         ["tipo", TIPOS.find((t) => t.value === exibido.tipo)?.label ?? ""],
         ["date_start", `De ${isoDateToString(exibido.date_start)}`],
         ["date_end", `Até ${isoDateToString(exibido.date_end)}`],
      ] as const
   )
      .filter(([chave]) => exibido[chave] !== padrao[chave])
      .map(([key, label]) => ({
         key,
         label,
         onRemove: () => tirarFiltro(key),
      }));

   return (
      <ListFilters
         className="border-0 p-0"
         busca={{
            label: "Buscar operação",
            // A API procura no nome e no documento de referência.
            placeholder: "Nome ou documento",
            value: busca,
            onChange: setBusca,
         }}
         chips={chips}
         onClear={() => limpar()}
         resultado={resultado}
      >
         <div className="md:w-40">
            <NativeSelect
               aria-label="Tipo"
               value={exibido.tipo}
               onChange={(e) =>
                  escolher({
                     ...exibido,
                     tipo: e.target.value as OperTipo | "",
                  })
               }
            >
               <option value="">Todos os tipos</option>
               {TIPOS.map((t) => (
                  <option key={t.value} value={t.value}>
                     {t.label}
                  </option>
               ))}
            </NativeSelect>
         </div>
         {/* A 320px os dois campos não cabem lado a lado: o segundo desce. */}
         <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <label className="min-w-25 flex-1 md:w-34 md:flex-none">
               <span className="sr-only">De</span>
               <DateFilterInput
                  id="operacoes-de"
                  value={exibido.date_start}
                  // Limites pela URL: pelo exibido mudariam no meio do clique
                  // que troca de campo.
                  max={daUrl.date_end}
                  onCommit={(v) => gravarData("date_start", v)}
               />
            </label>
            <span aria-hidden className="max-[379px]:hidden">
               até
            </span>
            <label className="min-w-25 flex-1 md:w-34 md:flex-none">
               <span className="sr-only">Até</span>
               <DateFilterInput
                  id="operacoes-ate"
                  value={exibido.date_end}
                  min={daUrl.date_start}
                  onCommit={(v) => gravarData("date_end", v)}
               />
            </label>
         </div>
      </ListFilters>
   );
}
