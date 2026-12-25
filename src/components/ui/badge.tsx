import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Etiqueta na cor da organização. */
export function Badge({ className, ...props }: ComponentProps<"span">) {
   return (
      <span
         data-slot="badge"
         className={cn(
            "bg-primary-100 text-primary-800 inline-flex h-fit items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold",
            className
         )}
         {...props}
      />
   );
}
