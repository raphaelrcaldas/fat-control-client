import clsx from "clsx";
import { Checkbox, Label } from "flowbite-react";
import { CIRCULO_OPTIONS } from "../helpers/soldoHelpers";

interface SoldosFiltersProps {
   circulo: string;
   onCirculoChange: (value: string) => void;
   onlyActive: boolean;
   onOnlyActiveChange: (value: boolean) => void;
   disabled?: boolean;
}

export default function SoldosFilters({
   circulo,
   onCirculoChange,
   onlyActive,
   onOnlyActiveChange,
   disabled,
}: SoldosFiltersProps) {
   return (
      <div className="flex flex-wrap items-center gap-3.5">
         <div className="flex flex-wrap gap-2">
            {CIRCULO_OPTIONS.map((option) => (
               <button
                  key={option.value}
                  type="button"
                  onClick={() => onCirculoChange(option.value)}
                  disabled={disabled}
                  className={clsx(
                     "rounded border px-3.5 py-2 text-xs font-medium transition-colors",
                     circulo === option.value
                        ? "border-slate-300 bg-slate-100 text-slate-700"
                        : "border-slate-200 bg-white text-gray-600 hover:bg-gray-50"
                  )}
               >
                  {option.label}
               </button>
            ))}
         </div>

         <div className="flex items-center gap-2 rounded border border-slate-200 bg-white px-3.5 py-2">
            <Checkbox
               id="onlyActive"
               checked={onlyActive}
               onChange={(e) => onOnlyActiveChange(e.target.checked)}
               disabled={disabled}
               color="dark"
            />
            <Label htmlFor="onlyActive" className="cursor-pointer text-xs">
               Somente vigentes
            </Label>
         </div>
      </div>
   );
}
