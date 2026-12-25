"use client";

import { Fragment } from "react";
import { Select } from "@base-ui/react/select";
import { HiCheck, HiChevronDown, HiSearch } from "react-icons/hi";
import { cn } from "@/lib/utils";
import { Badge } from "./badge";
import { useDentroDeDialog } from "./dialog";
import { Input } from "./input";

/** Lista curta se lê de uma vez: o campo de busca só atrapalharia. */
const MINIMO_PARA_BUSCA = 9;

type MultiSelectProps<T extends string> = {
   options: { value: T; label: string }[];
   selected: T[];
   onChange: (values: T[]) => void;
   /** Nome do filtro: texto do campo vazio e nome acessível. */
   label: string;
   /** Texto do campo vazio, quando o nome inteiro não cabe. */
   placeholder?: string;
   disabled?: boolean;
   /** Vai no campo; é por aqui que se dá a largura. */
   className?: string;
};

/** Seletor de várias opções. Uma escolha mostra o nome dela; várias, o nome do
 *  filtro e a contagem. Com 9 opções ou mais, a lista ganha busca. */
export function MultiSelect<T extends string>({
   options,
   selected,
   onChange,
   label,
   placeholder = label,
   disabled,
   className,
}: MultiSelectProps<T>) {
   const dentroDeDialog = useDentroDeDialog();
   const comBusca = options.length >= MINIMO_PARA_BUSCA;
   const Raiz = comBusca ? Select.FilterProvider : Fragment;
   // Catálogo ainda carregando: o próprio valor no lugar do nome.
   const nomes = selected.map(
      (v) => options.find((o) => o.value === v)?.label ?? v
   );
   const texto = nomes.length === 1 ? nomes[0] : placeholder;

   return (
      <Raiz>
         <Select.Root
            multiple
            // Sem travar o resto da tela: um clique já abre o filtro vizinho.
            modal={false}
            items={options}
            value={selected}
            onValueChange={onChange}
            disabled={disabled}
         >
            <Select.Trigger
               aria-label={[label, ...nomes].join(", ")}
               title={nomes.join(", ") || label}
               className={cn(
                  "text-foreground focus-visible:ring-primary flex h-[34px] w-full min-w-0 items-center justify-between gap-2 rounded border px-2 text-xs focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden data-disabled:cursor-not-allowed data-disabled:opacity-50",
                  nomes.length > 0
                     ? "border-primary-300 bg-primary-50 hover:bg-primary-100"
                     : "border-input bg-background text-gray-500 hover:bg-gray-50",
                  className
               )}
            >
               <span className="truncate">{texto}</span>
               {nomes.length > 1 && (
                  <Badge className="bg-primary ml-auto text-white">
                     {nomes.length}
                  </Badge>
               )}
               <HiChevronDown
                  aria-hidden
                  className="size-4 shrink-0 text-gray-500"
               />
            </Select.Trigger>
            <Select.Portal>
               {dentroDeDialog && (
                  <Select.Backdrop
                     data-slot="multi-select-backdrop"
                     className="fixed inset-0 z-50"
                  />
               )}
               <Select.Positioner
                  sideOffset={4}
                  align="start"
                  alignItemWithTrigger={false}
                  className="z-50"
               >
                  <Select.Popup
                     aria-label={label}
                     className="border-input bg-popover text-popover-foreground flex max-h-[min(var(--available-height),--spacing(80))] min-w-[max(var(--anchor-width),--spacing(44))] flex-col rounded border text-xs shadow-xl outline-hidden transition-opacity duration-100 data-starting-style:opacity-0 motion-reduce:transition-none"
                  >
                     {comBusca && (
                        <div className="border-border border-b p-2">
                           <Select.Input
                              aria-label={`Buscar em ${label}`}
                              placeholder="Buscar…"
                              render={<Input icon={HiSearch} />}
                           />
                        </div>
                     )}
                     {comBusca && (
                        <Select.Empty className="text-muted-foreground px-3 py-4 text-center empty:hidden">
                           Nada encontrado
                        </Select.Empty>
                     )}
                     <Select.List
                        aria-label={label}
                        className="min-h-0 overflow-y-auto py-1 outline-hidden"
                     >
                        {options.map((o) => (
                           <Select.Item
                              key={o.value}
                              value={o.value}
                              className="group data-selected:text-primary-700 flex cursor-pointer items-center gap-2.5 px-3 py-2 outline-hidden select-none data-highlighted:bg-gray-100 data-highlighted:shadow-[inset_2px_0_0_var(--color-primary-600)] data-selected:font-medium"
                           >
                              <span
                                 aria-hidden
                                 className="border-input bg-background group-data-selected:border-primary group-data-selected:bg-primary grid size-5 shrink-0 place-items-center rounded border text-white"
                              >
                                 <Select.ItemIndicator>
                                    <HiCheck className="size-4" />
                                 </Select.ItemIndicator>
                              </span>
                              <Select.ItemText>{o.label}</Select.ItemText>
                           </Select.Item>
                        ))}
                     </Select.List>
                     {selected.length > 0 && (
                        <button
                           type="button"
                           onClick={() => onChange([])}
                           className="border-border text-muted-foreground hover:text-foreground border-t px-3 py-2 text-left font-medium hover:bg-gray-50 focus-visible:bg-gray-100 focus-visible:outline-hidden"
                        >
                           Limpar
                        </button>
                     )}
                  </Select.Popup>
               </Select.Positioner>
            </Select.Portal>
         </Select.Root>
      </Raiz>
   );
}
