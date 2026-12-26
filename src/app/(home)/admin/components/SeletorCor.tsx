import type { ComponentProps } from "react";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";

/** Seletor de cor, com a amostra da escolhida dentro do campo. */
export function SeletorCor({
   amostra,
   opcoes,
   ...props
}: ComponentProps<"select"> & {
   /** Classe de fundo da cor escolhida. */
   amostra: string;
   opcoes: { value: string; label: string }[];
}) {
   return (
      <div className="relative">
         <NativeSelect className="pl-8" {...props}>
            {opcoes.map(({ value, label }) => (
               <option key={value} value={value}>
                  {label}
               </option>
            ))}
         </NativeSelect>
         <span
            aria-hidden
            className={cn(
               "pointer-events-none absolute top-1/2 left-3 size-3 -translate-y-1/2 rounded-full",
               amostra
            )}
         />
      </div>
   );
}
