import type { ComponentProps } from "react";
import { HiChevronDown } from "react-icons/hi";
import { cn } from "@/lib/utils";
import { CAMPO } from "./input";

/** `<select>` nativo: aceita `{...register("campo")}` e abre o seletor do
 *  próprio celular. `className` vai no `<select>`; a largura é do pai. */
export function NativeSelect({
   className,
   ...props
}: ComponentProps<"select">) {
   return (
      <div className="relative">
         <select
            data-slot="native-select"
            // `bg-none`: o plugin do Flowbite desenha outra seta.
            className={cn(CAMPO, "appearance-none bg-none pr-8", className)}
            {...props}
         />
         <HiChevronDown
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-gray-500"
         />
      </div>
   );
}
