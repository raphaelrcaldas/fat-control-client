import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { CAMPO } from "./input";

/** Texto de várias linhas, com a aparência do `Input`. */
export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
   return (
      <textarea
         data-slot="textarea"
         className={cn(CAMPO, className)}
         {...props}
      />
   );
}
