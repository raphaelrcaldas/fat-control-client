import type { ComponentProps } from "react";
import type { IconType } from "react-icons";
import { cn } from "@/lib/utils";

/** Aparência comum a `Input` e `NativeSelect`. Erro por `aria-invalid`. */
export const CAMPO =
   "block w-full min-w-0 appearance-none rounded border border-input bg-background p-2 text-xs text-foreground placeholder:text-gray-500 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-hidden disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-red-500 aria-invalid:bg-red-50 aria-invalid:text-red-900 aria-invalid:placeholder:text-red-700 aria-invalid:focus:border-red-700 aria-invalid:focus:ring-red-700";

/** Campo de texto. `className` vai no `<input>`. */
export function Input({
   className,
   icon: Icon,
   ...props
}: ComponentProps<"input"> & { icon?: IconType }) {
   const campo = (
      <input
         data-slot="input"
         className={cn(CAMPO, Icon && "pl-10", className)}
         // Sem limite, o campo de data aceita ano com seis dígitos.
         max={props.type === "date" ? "9999-12-31" : undefined}
         {...props}
      />
   );
   if (!Icon) return campo;
   return (
      <div className="relative">
         <Icon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-gray-500"
         />
         {campo}
      </div>
   );
}
