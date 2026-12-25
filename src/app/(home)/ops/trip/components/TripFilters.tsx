"use client";

import { useState } from "react";
import clsx from "clsx";
import { Badge, Button, TextInput } from "flowbite-react";
import { HiFilter, HiSearch, HiX } from "react-icons/hi";
import { postoGradRecords } from "services/routes/postos";
import { OPER_LABELS } from "@/constants/tripulantes";
import { useFuncoes } from "@/hooks/queries";
import { MultiSelect } from "@/components/MultiSelect";
import { SegmentedControl } from "@/components/SegmentedControl";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import type { FuncType, OperType } from "../types/trip.types";
import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";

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
   /** Só na 1ª carga (sem dado); no refetch fica habilitado, senão a busca perde o foco a cada tecla. */
   disabled?: boolean;
};

/** Um chip por valor selecionado, removível no próprio chip. */
type Chip = { key: string; value: string; label: string };

export function TripFilters({
   filters,
   updateFilter,
   onClear,
   hasActiveFilters,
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

   // O recorte Ativos/Inativos entra na conta: fechado o disclosure, o badge e
   // a unica pista de que a lista nao esta no padrao.
   const advancedCount =
      pgSel.length + funcSel.length + operSel.length + (filters.active ? 0 : 1);
   const [filtersOpen, setFiltersOpen] = useState(advancedCount > 0);

   const chips: Chip[] = [
      ...pgSel.map((v) => ({
         key: "p_g",
         value: v,
         label: postoLabel(v),
      })),
      ...funcSel.map((v) => ({
         key: "func",
         value: v,
         label: labelShort(v),
      })),
      ...operSel.map((v) => ({
         key: "oper",
         value: v,
         label: OPER_LABELS[v] ?? v,
      })),
   ];

   function removeChip({ key, value }: Chip) {
      if (key === "p_g")
         updateFilter(
            "p_g",
            pgSel.filter((v) => v !== value)
         );
      else if (key === "func")
         updateFilter(
            "func",
            funcSel.filter((v) => v !== value)
         );
      else if (key === "oper")
         updateFilter(
            "oper",
            operSel.filter((v) => v !== value)
         );
   }

   return (
      <div className="space-y-3 border-b border-slate-200 p-3">
         <div className="flex flex-col md:flex-row md:items-center md:gap-3">
            <div className="flex gap-3 md:min-w-0 md:flex-1">
               <div className="flex-1">
                  <TextInput
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                     icon={HiSearch}
                     type="search"
                     aria-label="Buscar tripulante"
                     placeholder="Buscar por trigrama ou nome..."
                     value={filters.name}
                     onChange={(e) => updateFilter("name", e.target.value)}
                     disabled={disabled}
                  />
               </div>
               {/* `h-auto`: estica até a altura da busca, ao lado. */}
               <Button
                  color="light"
                  className="h-auto shrink-0 text-xs md:hidden"
                  onClick={() => setFiltersOpen((open) => !open)}
                  disabled={disabled}
                  aria-expanded={filtersOpen}
                  aria-controls="trip-filters"
               >
                  <HiFilter className="mr-1 h-4 w-4" />
                  Filtros
                  {advancedCount > 0 && (
                     <Badge color="primary" className="ml-1.5">
                        {advancedCount}
                     </Badge>
                  )}
               </Button>
            </div>

            {/* Selects — recolhíveis no mobile, inline no desktop.
                A altura anima por `grid-template-rows` (0fr → 1fr), e não por
                `max-height`: com `max-height` a duração vira função de um
                palpite de altura, e sobra ou falta tempo no fim do curso. */}
            <div
               id="trip-filters"
               className={clsx(
                  "grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none md:contents",
                  filtersOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
               )}
            >
               <div className="overflow-hidden md:contents">
                  {/* `inert` so no mobile: no desktop `filtersOpen` e falso e
                      mesmo assim os filtros estao visiveis (`md:contents`). */}
                  <div
                     inert={compacto && !filtersOpen}
                     className="flex flex-col gap-3 pt-3 md:contents"
                  >
                     {/* `MultiSelect` e `SegmentedControl` não têm prop
                         `disabled`: o `fieldset disabled` desabilita os botões
                         e radios de dentro. */}
                     <fieldset
                        disabled={disabled}
                        className="w-full min-w-0 disabled:opacity-50 md:w-26 xl:w-40"
                     >
                        <MultiSelect
                           sizing="sm"
                           options={postoGradRecords.map((posto) => ({
                              value: posto.short,
                              // No celular o campo tem a linha toda.
                              label:
                                 siglas && !compacto
                                    ? posto.short.toUpperCase()
                                    : posto.mid,
                           }))}
                           selected={pgSel}
                           onChange={(v) => updateFilter("p_g", v)}
                           resumido={siglas}
                           placeholder={
                              siglas && !compacto ? "P/G" : "Posto/Graduação"
                           }
                        />
                     </fieldset>

                     {/* No celular os dois cabem lado a lado porque o rótulo vira
                   o próprio código (PIL, IN) — é assim que eles aparecem na
                   lista, então não há o que decifrar. */}
                     <div className="flex gap-3 md:contents">
                        <fieldset
                           disabled={disabled}
                           className="min-w-0 flex-1 disabled:opacity-50 md:w-28 md:flex-none xl:w-36"
                        >
                           <MultiSelect
                              sizing="sm"
                              options={funcoes.map((f) => ({
                                 value: f.cod,
                                 label: siglas
                                    ? f.cod.toUpperCase()
                                    : f.nome_curto,
                              }))}
                              selected={funcSel}
                              onChange={(v) => updateFilter("func", v)}
                              resumido={siglas}
                              placeholder="Função"
                           />
                        </fieldset>

                        <fieldset
                           disabled={disabled}
                           className="min-w-0 flex-1 disabled:opacity-50 md:w-25 md:flex-none xl:w-44"
                        >
                           <MultiSelect
                              sizing="sm"
                              options={Object.entries(OPER_LABELS).map(
                                 ([key, value]) => ({
                                    value: key,
                                    label: siglas ? key.toUpperCase() : value,
                                 })
                              )}
                              selected={operSel}
                              onChange={(v) => updateFilter("oper", v)}
                              resumido={siglas}
                              placeholder={
                                 siglas ? "Oper." : "Operacionalidade"
                              }
                           />
                        </fieldset>
                     </div>

                     {/* Ativos/Inativos e recorte do conjunto, nao acao — ver o
                SegmentedControl. Vive dentro do disclosure: no mobile uma
                linha so para ele custava a altura de dois cartoes da lista. */}
                     <fieldset
                        disabled={disabled}
                        className="w-full min-w-0 self-start disabled:opacity-50 md:w-auto"
                     >
                        <SegmentedControl
                           sizing="sm"
                           options={[
                              { label: "Ativos", value: "true" },
                              { label: "Inativos", value: "false" },
                           ]}
                           value={String(filters.active) as "true" | "false"}
                           onChange={(value) =>
                              updateFilter("active", value === "true")
                           }
                           ariaLabel="Situação do tripulante"
                           className="w-full md:w-auto"
                        />
                     </fieldset>
                  </div>
               </div>
            </div>
         </div>

         {(chips.length > 0 || hasActiveFilters) && (
            <div className="hidden flex-wrap items-center gap-1.5 md:flex">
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
               {hasActiveFilters && (
                  <button
                     type="button"
                     onClick={onClear}
                     disabled={disabled}
                     className="focus-visible:outline-primary-600 rounded px-2 py-1 text-xs leading-5 font-medium text-slate-500 underline-offset-2 outline-none hover:text-slate-800 hover:underline focus-visible:outline-[2px] focus-visible:outline-offset-[2px] focus-visible:[outline-style:solid]"
                  >
                     Limpar filtros
                  </button>
               )}
            </div>
         )}
      </div>
   );
}
