"use client";

import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "@/lib/utils";

const Popover = PopoverPrimitive.Root;
const PopoverTrigger = PopoverPrimitive.Trigger;

/** Balão preso ao botão que o abre. Precisa de `PopoverTitle` ou `aria-label`. */
function PopoverContent({
   className,
   side = "bottom",
   align = "center",
   sideOffset = 4,
   ...props
}: Omit<PopoverPrimitive.Popup.Props, "className"> &
   Pick<PopoverPrimitive.Positioner.Props, "side" | "align" | "sideOffset"> & {
      className?: string;
   }) {
   return (
      <PopoverPrimitive.Portal>
         <PopoverPrimitive.Positioner
            side={side}
            align={align}
            sideOffset={sideOffset}
            collisionPadding={8}
            className="z-50 data-anchor-hidden:hidden"
         >
            <PopoverPrimitive.Popup
               data-slot="popover-content"
               className={cn(
                  "bg-popover text-popover-foreground border-border max-h-(--available-height) max-w-(--available-width) overflow-y-auto rounded border text-xs shadow-lg outline-hidden transition-opacity duration-100 data-starting-style:opacity-0",
                  className
               )}
               {...props}
            />
         </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
   );
}

function PopoverTitle({
   className,
   ...props
}: Omit<PopoverPrimitive.Title.Props, "className"> & { className?: string }) {
   return (
      <PopoverPrimitive.Title
         data-slot="popover-title"
         className={cn("text-xs font-semibold", className)}
         {...props}
      />
   );
}

export { Popover, PopoverContent, PopoverTitle, PopoverTrigger };
