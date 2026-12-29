"use client";

import { Fragment, useState, type AriaAttributes } from "react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { HiCheck, HiChevronDown, HiSearch } from "react-icons/hi";
import { cn } from "@/lib/utils";
import { Badge } from "./badge";
import { useDentroDeDialog } from "./dialog";
import { Input } from "./input";

/** Lista curta se lê de uma vez: o campo de busca só atrapalharia. */
const MINIMO_PARA_BUSCA = 9;

type SeletorProps<T extends string> = AriaAttributes & {
   id?: string;
   /** `cor`: bolinha antes do nome, na lista aberta. */
   options: { value: T; label: string; cor?: string }[];
   /** Nome do campo: texto quando vazio e nome acessível. */
   label: string;
   /** Texto do campo vazio, quando o nome inteiro não cabe. */
   placeholder?: string;
   disabled?: boolean;
   /** Vai no campo; é por aqui que se dá a largura. */
   className?: string;
};

type MultiSelectProps<T extends string> = SeletorProps<T> & {
   selected: T[];
   onChange: (values: T[]) => void;
};

/** Seletor de várias opções. Uma escolha mostra o nome dela; várias, o nome do
 *  filtro e a contagem. Com 9 opções ou mais, a lista ganha busca. */
export function MultiSelect<T extends string>(props: MultiSelectProps<T>) {
   return <Seletor {...props} />;
}

/** Seletor de uma opção só, vazio com `""`. Escolher de novo troca; "Limpar", no
 *  fim da lista, esvazia (`semLimpar`: campo obrigatório, só troca). */
export function Select<T extends string>({
   value,
   onChange,
   ...props
}: SeletorProps<T> & {
   value: T | "";
   onChange: (value: T | "") => void;
   semLimpar?: boolean;
}) {
   return (
      <Seletor
         {...props}
         unico
         selected={value ? [value] : []}
         onChange={(v) => onChange(v[0] ?? "")}
      />
   );
}

function Seletor<T extends string>({
   options,
   selected,
   onChange,
   label,
   placeholder = label,
   disabled,
   className,
   unico = false,
   semLimpar = false,
   ...props
}: MultiSelectProps<T> & { unico?: boolean; semLimpar?: boolean }) {
   const dentroDeDialog = useDentroDeDialog();
   const [aberto, setAberto] = useState(false);
   const comBusca = options.length >= MINIMO_PARA_BUSCA;
   const Raiz = comBusca ? SelectPrimitive.FilterProvider : Fragment;
   // Catálogo ainda carregando: o próprio valor no lugar do nome.
   const nomes = selected.map(
      (v) => options.find((o) => o.value === v)?.label ?? v
   );
   const texto = nomes.length === 1 ? nomes[0] : placeholder;

   return (
      // `autoHighlight`: depois de buscar, Enter escolhe o primeiro resultado.
      <Raiz {...(comBusca && { autoHighlight: true })}>
         <SelectPrimitive.Root
            multiple={!unico}
            // Sem travar o resto da tela: um clique já abre o filtro vizinho.
            modal={false}
            open={aberto}
            onOpenChange={setAberto}
            items={options}
            value={unico ? (selected[0] ?? null) : selected}
            onValueChange={(v: T | T[] | null) =>
               onChange(Array.isArray(v) ? v : v ? [v] : [])
            }
            disabled={disabled}
         >
            <SelectPrimitive.Trigger
               {...props}
               aria-label={[label, ...nomes].join(", ")}
               title={nomes.join(", ") || label}
               className={cn(
                  "text-foreground focus-visible:ring-primary flex h-[34px] w-full min-w-0 items-center justify-between gap-2 rounded border px-2 text-xs focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden aria-invalid:border-red-500 data-disabled:cursor-not-allowed data-disabled:opacity-50",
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
            </SelectPrimitive.Trigger>
            <SelectPrimitive.Portal>
               {dentroDeDialog && (
                  <SelectPrimitive.Backdrop
                     data-slot="select-backdrop"
                     className="fixed inset-0 z-50"
                  />
               )}
               <SelectPrimitive.Positioner
                  sideOffset={4}
                  align="start"
                  alignItemWithTrigger={false}
                  className="z-50"
               >
                  <SelectPrimitive.Popup
                     aria-label={label}
                     className="border-input bg-popover text-popover-foreground flex max-h-[min(var(--available-height),--spacing(80))] min-w-[max(var(--anchor-width),--spacing(44))] flex-col rounded border text-xs shadow-xl outline-hidden transition-opacity duration-100 data-starting-style:opacity-0 motion-reduce:transition-none"
                  >
                     {comBusca && (
                        <div className="border-border border-b p-2">
                           <SelectPrimitive.Input
                              aria-label={`Buscar em ${label}`}
                              placeholder="Buscar…"
                              render={<Input icon={HiSearch} />}
                           />
                        </div>
                     )}
                     {comBusca && (
                        <SelectPrimitive.Empty className="text-muted-foreground px-3 py-4 text-center empty:hidden">
                           Nada encontrado
                        </SelectPrimitive.Empty>
                     )}
                     <SelectPrimitive.List
                        aria-label={label}
                        className="min-h-0 overflow-y-auto py-1 outline-hidden"
                     >
                        {options.map((o) => (
                           <SelectPrimitive.Item
                              key={o.value}
                              value={o.value}
                              className="group data-selected:text-primary-700 flex cursor-pointer items-center gap-2.5 px-3 py-2 outline-hidden select-none data-highlighted:bg-gray-100 data-highlighted:shadow-[inset_2px_0_0_var(--color-primary-600)] data-selected:font-medium"
                           >
                              <span
                                 aria-hidden
                                 className={cn(
                                    "grid size-5 shrink-0 place-items-center",
                                    !unico &&
                                       "border-input bg-background group-data-selected:border-primary group-data-selected:bg-primary rounded border text-white"
                                 )}
                              >
                                 <SelectPrimitive.ItemIndicator>
                                    <HiCheck className="size-4" />
                                 </SelectPrimitive.ItemIndicator>
                              </span>
                              {o.cor && (
                                 <span
                                    aria-hidden
                                    className="size-2 shrink-0 rounded-full"
                                    style={{ backgroundColor: o.cor }}
                                 />
                              )}
                              <SelectPrimitive.ItemText>
                                 {o.label}
                              </SelectPrimitive.ItemText>
                           </SelectPrimitive.Item>
                        ))}
                     </SelectPrimitive.List>
                     {selected.length > 0 && !semLimpar && (
                        <button
                           type="button"
                           onClick={() => {
                              onChange([]);
                              if (unico) setAberto(false);
                           }}
                           className="border-border text-muted-foreground hover:text-foreground border-t px-3 py-2 text-left font-medium hover:bg-gray-50 focus-visible:bg-gray-100 focus-visible:outline-hidden"
                        >
                           Limpar
                        </button>
                     )}
                  </SelectPrimitive.Popup>
               </SelectPrimitive.Positioner>
            </SelectPrimitive.Portal>
         </SelectPrimitive.Root>
      </Raiz>
   );
}
