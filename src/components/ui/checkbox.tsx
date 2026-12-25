"use client";

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { HiCheck, HiMinus } from "react-icons/hi";
import { cn } from "@/lib/utils";

/** Caixa de 20px, em px (`docs/ai/rules/frontend.md`). */
export function Checkbox({
   className,
   indeterminate,
   ...props
}: Omit<CheckboxPrimitive.Root.Props, "className"> & { className?: string }) {
   return (
      <CheckboxPrimitive.Root
         nativeButton
         render={<button type="button" />}
         data-slot="checkbox"
         indeterminate={indeterminate}
         className={cn(
            "border-input focus-visible:ring-primary data-[checked]:border-primary data-[checked]:bg-primary data-[indeterminate]:border-primary data-[indeterminate]:bg-primary flex size-[20px] shrink-0 items-center justify-center rounded border bg-gray-100 text-white outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            className
         )}
         {...props}
      >
         <CheckboxPrimitive.Indicator>
            {indeterminate ? (
               <HiMinus className="size-4" />
            ) : (
               <HiCheck className="size-4" />
            )}
         </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
   );
}
