import type { ComponentProps, ReactNode } from "react";
import { HiChevronDown, HiChevronUp, HiSelector } from "react-icons/hi";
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

/** Cabeçalho que ordena a coluna. */
export function SortableHead({
   label,
   coluna,
   direction,
   onSort,
   className,
}: (
   | {
        label: string;
        /** Nome para leitor de tela, quando o rótulo se repete na tabela. */
        coluna?: string;
     }
   | { label: ReactNode; coluna: string }
) & {
   /** `null`: a lista não está ordenada por esta coluna. */
   direction: "asc" | "desc" | null;
   onSort: () => void;
   className?: string;
}) {
   const nome = coluna ?? (label as string);
   const Icon =
      direction === "asc"
         ? HiChevronUp
         : direction === "desc"
           ? HiChevronDown
           : HiSelector;
   return (
      <TableHead
         className={className}
         aria-sort={
            direction
               ? direction === "asc"
                  ? "ascending"
                  : "descending"
               : "none"
         }
      >
         <button
            type="button"
            onClick={onSort}
            aria-label={nome}
            title={`Ordenar por ${nome.toLowerCase()}`}
            className="focus-visible:outline-primary-600 -my-1 inline-flex min-h-6 items-center gap-1 rounded font-[inherit] uppercase outline-none hover:text-gray-900 focus-visible:outline-[2px] focus-visible:outline-offset-[2px] focus-visible:[outline-style:solid]"
         >
            {label}
            <Icon
               aria-hidden
               className={cn(
                  "size-4",
                  direction ? "text-primary-600" : "text-gray-400"
               )}
            />
         </button>
      </TableHead>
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
