"use client";

import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import { cn } from "@/lib/utils";

/** Liga/desliga que vale na hora. Verde é "ligado" em qualquer organização; o
 *  texto ao lado diz o estado, porque a cor não basta. */
export function Switch({
   className,
   ...props
}: Omit<SwitchPrimitive.Root.Props, "className"> & { className?: string }) {
   return (
      <SwitchPrimitive.Root
         nativeButton
         render={<button type="button" />}
         data-slot="switch"
         className={cn(
            "focus-visible:ring-primary inline-flex h-6 w-10 shrink-0 items-center rounded-full bg-slate-500 p-0.5 outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[checked]:bg-green-600",
            className
         )}
         {...props}
      >
         <SwitchPrimitive.Thumb className="size-5 rounded-full bg-white shadow-sm transition-transform data-[checked]:translate-x-4" />
      </SwitchPrimitive.Root>
   );
}
