import { useMemo } from "react";
import { Label, Select } from "flowbite-react";
import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useQuadsTypes } from "@/hooks/queries/useQuads";
import type { EscalaFiltersState } from "../../types";

const ELIGIBLE_GROUPS = new Set(["sobr", "nasc", "local", "inter"]);

interface QuadTipoSelectProps {
   value: EscalaFiltersState;
   onChange: (next: EscalaFiltersState) => void;
   disabled?: boolean;
}

export function QuadTipoSelect({
   value,
   onChange,
   disabled = false,
}: QuadTipoSelectProps) {
   const { data, isLoading, isFetching, errorUpdateCount, refetch } =
      useQuadsTypes();
   const quadsType = data ?? [];
   // Não `isError`: sem dado, ele volta a `false` durante a nova tentativa.
   const semTipos = !data && errorUpdateCount > 0;

   const eligibleGroups = useMemo(
      () => quadsType.filter((g) => ELIGIBLE_GROUPS.has(g.short)),
      [data]
   );

   return (
      <>
         <div className="md:col-span-3">
            <Label
               htmlFor="esc-tipo"
               className="text-[10px] font-bold tracking-widest text-slate-600 uppercase"
            >
               Quadrinho
            </Label>
            <Select
               id="esc-tipo"
               sizing="sm"
               theme={CAMPO_COMPACTO}
               value={value.tipo_quad_id ?? ""}
               onChange={(e) =>
                  onChange({
                     ...value,
                     tipo_quad_id: e.target.value
                        ? parseInt(e.target.value, 10)
                        : null,
                  })
               }
               disabled={disabled || isLoading || semTipos}
            >
               <option value="">— Selecionar —</option>
               {eligibleGroups.map((group) => (
                  <optgroup key={group.id} label={group.long.toUpperCase()}>
                     {group.types.map((t) => (
                        <option key={t.id} value={t.id}>
                           {t.long.toUpperCase()}
                        </option>
                     ))}
                  </optgroup>
               ))}
            </Select>
         </div>
         {/* Linha própria da grade: na coluna do campo o texto não cabe. */}
         {semTipos && (
            <StaleNotice
               message="Falha ao carregar os tipos"
               onRetry={refetch}
               retrying={isFetching}
               className="md:order-last md:col-span-full"
            />
         )}
      </>
   );
}
