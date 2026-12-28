import { HiCheck } from "react-icons/hi";
import { DateFilterInput } from "@/components/DateFilterInput";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Field } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/Skeleton";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { cn } from "@/lib/utils";
import { todayIso } from "utils/dateHandler";
import type { useEscalaFilters } from "../hooks/useEscalaFilters";

const ROTULO = "text-xs font-semibold text-foreground";

export function EscalaFilters({
   filtros,
   mudar,
   gravarData,
   fecharPeriodo,
   consultaTipos,
   grupos,
   grupo,
   semTipos,
   funcoes,
   semFuncoes,
   tentandoFuncoes,
   tentarFuncoes,
}: ReturnType<typeof useEscalaFilters>) {
   const { date_start, date_end, tipo_quad_id, funcs, sort } = filtros;

   return (
      <div className="grid gap-3 rounded border border-slate-200 bg-white p-3 shadow-sm md:grid-cols-[18.5rem_10rem_minmax(0,1fr)]">
         <div role="group" aria-label="Período" className="space-y-2">
            <span aria-hidden className={cn(ROTULO, "block leading-4")}>
               Período
            </span>
            <div className="flex items-center gap-2 text-xs text-slate-600">
               <label className="min-w-0 flex-1" onBlur={fecharPeriodo}>
                  <span className="sr-only">Início</span>
                  <DateFilterInput
                     id="escala-inicio"
                     value={date_start}
                     min={todayIso()}
                     aoConcluir
                     onCommit={(v) => gravarData("date_start", v)}
                  />
               </label>
               <span aria-hidden>até</span>
               <label className="min-w-0 flex-1">
                  <span className="sr-only">Fim</span>
                  <DateFilterInput
                     id="escala-fim"
                     value={date_end}
                     min={todayIso()}
                     aoConcluir
                     onCommit={(v) => gravarData("date_end", v)}
                  />
               </label>
            </div>
         </div>

         <Field
            id="escala-quadrinho"
            // O campo fechado mostra só o tipo, e "PRETO" existe em mais de um
            // grupo.
            label={
               <>
                  Quadrinho
                  {grupo && (
                     <span className="font-normal text-slate-600 capitalize">
                        {" "}
                        · {grupo.long}
                     </span>
                  )}
               </>
            }
         >
            <NativeSelect
               value={tipo_quad_id ?? ""}
               disabled={!grupos}
               onChange={(e) =>
                  mudar({ tipo_quad_id: Number(e.target.value) || null })
               }
            >
               <option value="">Selecione</option>
               {grupos?.map(({ short, long, types }) => (
                  <optgroup key={short} label={long.toUpperCase()}>
                     {types.map((tipo) => (
                        <option key={tipo.id} value={tipo.id}>
                           {tipo.long.toUpperCase()}
                        </option>
                     ))}
                  </optgroup>
               ))}
            </NativeSelect>
         </Field>

         <div className="space-y-2 md:justify-self-end">
            <span aria-hidden className={cn(ROTULO, "block leading-4")}>
               Ordem
            </span>
            <SegmentedControl
               sizing="sm"
               ariaLabel="Ordem"
               options={[
                  { label: "Quadrinhos", value: "quads_asc" },
                  { label: "Horas de voo", value: "horas_voo" },
               ]}
               value={sort}
               onChange={(v) => mudar({ sort: v })}
            />
         </div>

         {semTipos && (
            <StaleNotice
               role="alert"
               className="md:col-span-full"
               message="Não foi possível carregar os quadrinhos"
               onRetry={consultaTipos.refetch}
               retrying={consultaTipos.isFetching}
            />
         )}

         <div
            role="group"
            aria-label="Funções"
            className="space-y-2 md:col-span-full"
         >
            <span aria-hidden className={cn(ROTULO, "block leading-4")}>
               Funções
            </span>
            {semFuncoes ? (
               <StaleNotice
                  role="alert"
                  message="Não foi possível carregar as funções"
                  onRetry={tentarFuncoes}
                  retrying={tentandoFuncoes}
               />
            ) : funcoes.isLoading ? (
               <div role="status" className="flex flex-wrap gap-1.5">
                  <span className="sr-only">Carregando funções</span>
                  {Array.from({ length: 5 }, (_, i) => (
                     <Skeleton key={i} className="h-[30px] w-20" />
                  ))}
               </div>
            ) : (
               <div className="flex flex-wrap gap-1.5">
                  {funcoes.principais.map(({ cod, nome_curto }) => {
                     const escolhida = funcs.includes(cod);
                     return (
                        <button
                           key={cod}
                           type="button"
                           aria-pressed={escolhida}
                           onClick={() =>
                              mudar({
                                 // Na ordem do cadastro, e não na dos cliques.
                                 funcs: funcoes.principais
                                    .map((f) => f.cod)
                                    .filter((c) =>
                                       c === cod
                                          ? !escolhida
                                          : funcs.includes(c)
                                    ),
                              })
                           }
                           className={cn(
                              "focus-visible:outline-primary-600 inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs leading-5 font-medium outline-none focus-visible:outline-[2px] focus-visible:outline-offset-2 focus-visible:[outline-style:solid]",
                              escolhida
                                 ? funcoes.colors(cod).badge
                                 : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                           )}
                        >
                           {escolhida && <HiCheck aria-hidden />}
                           {nome_curto}
                        </button>
                     );
                  })}
               </div>
            )}
         </div>
      </div>
   );
}
