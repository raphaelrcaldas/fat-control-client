import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Tabela. O recuo lateral das células vem de `--cell-px` (24px por padrão):
 * para mudar o da tabela toda, `<Table className="[--cell-px:--spacing(3)]">`.
 */
export function Table({
   className,
   containerClassName,
   ...props
}: ComponentProps<"table"> & { containerClassName?: string }) {
   return (
      <div
         data-slot="table-container"
         className={cn("relative w-full overflow-x-auto", containerClassName)}
      >
         <table
            data-slot="table"
            className={cn("w-full text-left text-xs text-gray-500", className)}
            {...props}
         />
      </div>
   );
}

export function TableHeader({ className, ...props }: ComponentProps<"thead">) {
   return (
      <thead
         data-slot="table-header"
         className={cn("text-xs text-gray-700 uppercase", className)}
         {...props}
      />
   );
}

export function TableBody({ className, ...props }: ComponentProps<"tbody">) {
   return (
      <tbody
         data-slot="table-body"
         className={cn("divide-border divide-y", className)}
         {...props}
      />
   );
}

export function TableRow({ className, ...props }: ComponentProps<"tr">) {
   return (
      <tr
         data-slot="table-row"
         className={cn("bg-background", className)}
         {...props}
      />
   );
}

export function TableHead({ className, ...props }: ComponentProps<"th">) {
   return (
      <th
         data-slot="table-head"
         className={cn(
            "bg-gray-50 px-[var(--cell-px,--spacing(6))] py-2 whitespace-nowrap",
            className
         )}
         {...props}
      />
   );
}

export function TableCell({ className, ...props }: ComponentProps<"td">) {
   return (
      <td
         data-slot="table-cell"
         className={cn("px-[var(--cell-px,--spacing(6))] py-2", className)}
         {...props}
      />
   );
}
