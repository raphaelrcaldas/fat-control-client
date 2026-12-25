"use client";

import { useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { HiFilter, HiSearch, HiX } from "react-icons/hi";
import { postoGradRecords } from "services/routes/postos";
import { OPER_LABELS } from "@/constants/tripulantes";
import { useFuncoes } from "@/hooks/queries";
import { MultiSelect } from "@/components/ui/multi-select";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { SegmentedControl } from "@/components/SegmentedControl";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import type { FuncType, OperType } from "../types/trip.types";

type TripFilterState = {
   name: string;
   p_g: string[];
   func: FuncType[];
   oper: OperType[];
   active: boolean;
};

type TripFiltersProps = {
   /** O que a tela mostra: busca digitada e escolhas ainda não comitadas. */
   filters: TripFilterState;
   updateFilter: (key: string, value: string[] | boolean | string) => void;
   onClear: () => void;
   hasActiveFilters: boolean;
   /** Botão que fecha o painel do celular: "Ver 23 tripulantes". */
   resultado: string;
   /** Só na 1ª carga (sem dado); no refetch fica habilitado, senão a busca perde o foco a cada tecla. */
   disabled?: boolean;
};

const operOptions = Object.entries(OPER_LABELS).map(([value, label]) => ({
   value: value as OperType,
   label,
}));

export function TripFilters({
   filters,
   updateFilter,
   onClear,
   hasActiveFilters,
   resultado,
   disabled = false,
}: TripFiltersProps) {
   const { funcoes, labelShort } = useFuncoes();
   const compacto = useAbaixoDe("md");
   // Siglas até `xl`: é o que deixa a busca legível na mesma linha.
   const siglas = useAbaixoDe("xl");

   // Busca (rascunho) e posto/função/operacionalidade/recorte: os valores de
   // `filters` já são os exibidos — a escolha, do seletor ou do chip, aparece
   // na hora, nos controles e nos chips, e o valor da URL só chega quando a
   // navegação comita (ver `useTripList`). O próximo valor parte do exibido,
   // então dois chips removidos antes do commit acumulam.
   const pgSel = filters.p_g;
   const funcSel = filters.func;
   const operSel = filters.oper;

   const postoLabel = (short: string) =>
      postoGradRecords.find((p) => p.short === short)?.mid ?? short;

   // O recorte Ativos/Inativos entra na conta: fechado o painel, o badge e
   // a unica pista de que a lista nao esta no padrao.
   const advancedCount =
      pgSel.length + funcSel.length + operSel.length + (filters.active ? 0 : 1);
   const verRef = useRef<HTMLButtonElement>(null);
   const [painelAberto, setPainelAberto] = useState(false);

   const chips = [
      ...pgSel.map((v) => ({
         key: "p_g" as const,
         value: v,
         label: postoLabel(v),
      })),
      ...funcSel.map((v) => ({
         key: "func" as const,
         value: v,
         label: labelShort(v),
      })),
      ...operSel.map((v) => ({
         key: "oper" as const,
         value: v,
         label: OPER_LABELS[v] ?? v,
      })),
   ];

   function removeChip({ key, value }: (typeof chips)[number]) {
      const atual: string[] = filters[key];
      updateFilter(
         key,
         atual.filter((v) => v !== value)
      );
   }

   // No celular o campo tem a linha toda: o nome inteiro cabe.
   const curto = siglas && !compacto;

   const campos = (
      <>
         <MultiSelect
            label="Posto/Graduação"
            placeholder={curto ? "P/G" : undefined}
            options={postoGradRecords.map((posto) => ({
               value: posto.short,
               label: posto.mid,
            }))}
            selected={pgSel}
            onChange={(v) => updateFilter("p_g", v)}
            disabled={disabled}
            className="md:w-26 xl:w-40"
         />
         <MultiSelect
            label="Função"
            options={funcoes.map((f) => ({
               value: f.cod,
               label: f.nome_curto,
            }))}
            selected={funcSel}
            onChange={(v) => updateFilter("func", v)}
            disabled={disabled}
            className="md:w-28 xl:w-36"
         />
         <MultiSelect
            label="Operacionalidade"
            placeholder={curto ? "Oper." : undefined}
            options={operOptions}
            selected={operSel}
            onChange={(v) => updateFilter("oper", v)}
            disabled={disabled}
            className="md:w-25 xl:w-44"
         />
         {/* `SegmentedControl` não tem `disabled`: o `fieldset` cuida. */}
         <fieldset disabled={disabled} className="min-w-0 disabled:opacity-50">
            <SegmentedControl
               sizing="sm"
               options={[
                  { label: "Ativos", value: "true" },
                  { label: "Inativos", value: "false" },
               ]}
               value={String(filters.active) as "true" | "false"}
               onChange={(value) => updateFilter("active", value === "true")}
               ariaLabel="Situação do tripulante"
               className="w-full md:w-auto"
            />
         </fieldset>
      </>
   );

   return (
      <div className="space-y-3 border-b border-slate-200 p-3">
         <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
               <Input
                  icon={HiSearch}
                  type="search"
                  aria-label="Buscar tripulante"
                  placeholder="Buscar por trigrama ou nome..."
                  value={filters.name}
                  onChange={(e) => updateFilter("name", e.target.value)}
                  disabled={disabled}
               />
            </div>
            {compacto ? (
               <Button
                  variant="outline"
                  className="h-[34px] gap-1 text-xs"
                  onClick={() => setPainelAberto(true)}
                  disabled={disabled}
               >
                  <HiFilter />
                  Filtros
                  {advancedCount > 0 && <Badge>{advancedCount}</Badge>}
               </Button>
            ) : (
               campos
            )}
         </div>

         <Dialog open={compacto && painelAberto} onOpenChange={setPainelAberto}>
            <DialogContent>
               <DialogHeader>
                  <DialogTitle>Filtros</DialogTitle>
               </DialogHeader>
               <DialogBody className="space-y-3">{campos}</DialogBody>
               <DialogFooter>
                  <Button
                     variant="outline"
                     size="sm"
                     onClick={() => {
                        onClear();
                        // O botão se desabilita: sem isto o foco cairia fora.
                        verRef.current?.focus();
                     }}
                     disabled={!hasActiveFilters}
                  >
                     Limpar
                  </Button>
                  <Button
                     ref={verRef}
                     size="sm"
                     onClick={() => setPainelAberto(false)}
                  >
                     {resultado}
                  </Button>
               </DialogFooter>
            </DialogContent>
         </Dialog>

         {!compacto && hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-1.5">
               {chips.map((chip) => (
                  <button
                     key={`${chip.key}-${chip.value}`}
                     type="button"
                     onClick={() => removeChip(chip)}
                     disabled={disabled}
                     aria-label={`Remover filtro ${chip.label}`}
                     title={`Remover filtro ${chip.label}`}
                     className="focus-visible:outline-primary-600 group inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 py-1 pr-1.5 pl-2 text-xs leading-5 font-medium text-slate-700 transition-colors outline-none hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-[2px] focus-visible:outline-offset-[2px] focus-visible:[outline-style:solid]"
                  >
                     {chip.label}
                     <HiX className="h-3 w-3 text-slate-400 group-hover:text-slate-700" />
                  </button>
               ))}
               <button
                  type="button"
                  onClick={onClear}
                  disabled={disabled}
                  className="focus-visible:outline-primary-600 rounded px-2 py-1 text-xs leading-5 font-medium text-slate-500 underline-offset-2 outline-none hover:text-slate-800 hover:underline focus-visible:outline-[2px] focus-visible:outline-offset-[2px] focus-visible:[outline-style:solid]"
               >
                  Limpar filtros
               </button>
            </div>
         )}
      </div>
   );
}
