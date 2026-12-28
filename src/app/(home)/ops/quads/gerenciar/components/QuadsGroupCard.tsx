import type { ReactNode } from "react";
import { FaPlus } from "react-icons/fa6";
import { HiPencil, HiTrash } from "react-icons/hi";
import { Button } from "@/components/ui/button";
import { useFuncoes } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import type { QuadType, QuadTypeGroup } from "services/routes/quads";
import { contar } from "utils/plural";

/** Um grupo e seus quadrinhos, cada um numa linha. */
export function QuadsGroupCard({
   grupo,
   onNovo,
   onEditar,
   onExcluir,
}: {
   grupo: QuadTypeGroup;
   onNovo: () => void;
   /** Sem quadrinho: o próprio grupo. */
   onEditar: (quadrinho?: QuadType) => void;
   onExcluir: (quadrinho?: QuadType) => void;
}) {
   const { label, colors, ordem } = useFuncoes();

   return (
      <section className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
         <div className="flex items-center gap-2.5 border-b border-slate-200 bg-slate-50 px-3.5 py-1.5">
            <h2
               className="truncate text-sm font-semibold text-slate-900 capitalize"
               title={grupo.long}
            >
               {grupo.long}
            </h2>
            <span className="truncate text-xs text-slate-600 uppercase">
               {grupo.short}
            </span>
            <span className="shrink-0 text-xs text-slate-600 max-sm:hidden">
               · {contar(grupo.types.length, ["quadrinho", "quadrinhos"])}
            </span>
            <Acoes
               alvo={`grupo ${grupo.long}`}
               onEditar={() => onEditar()}
               onExcluir={() => onExcluir()}
            >
               <Button
                  variant="outline"
                  size="xs"
                  className="max-sm:w-8 max-sm:px-0"
                  aria-label={`Novo quadrinho em ${grupo.long}`}
                  onClick={onNovo}
               >
                  <FaPlus className="size-3" />
                  <span className="max-sm:hidden">Novo quadrinho</span>
               </Button>
            </Acoes>
         </div>

         {grupo.types.length === 0 ? (
            <p className="px-3.5 py-2.5 text-xs text-slate-600">
               Nenhum quadrinho neste grupo.
            </p>
         ) : (
            <ul className="divide-y divide-slate-200 text-xs">
               {grupo.types.map((tipo) => (
                  // A partir de `md`, colunas de largura fixa: alinham entre
                  // grupos.
                  <li
                     key={tipo.id}
                     className="flex items-center gap-2 px-3.5 py-1.5 md:py-1"
                  >
                     <div className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1 md:grid-cols-[13rem_7rem_minmax(0,1fr)] md:gap-x-4">
                        <span
                           className="truncate font-medium text-slate-900 uppercase"
                           title={tipo.long}
                        >
                           {tipo.long}
                        </span>
                        <span
                           className="truncate text-slate-600 uppercase"
                           title={tipo.short}
                        >
                           {tipo.short}
                        </span>
                        <span className="flex flex-wrap gap-1 max-md:col-span-2">
                           {tipo.funcs_list.length === 0 ? (
                              <span className="text-amber-700">
                                 Sem função: não aparece no quadro
                              </span>
                           ) : (
                              [...tipo.funcs_list]
                                 .sort((a, b) => ordem(a) - ordem(b))
                                 .map((func) => (
                                    <span
                                       key={func}
                                       title={label(func)}
                                       className={cn(
                                          "rounded border px-1 py-0.5 font-mono text-[11px] leading-4 font-semibold uppercase",
                                          colors(func).badge
                                       )}
                                    >
                                       {func}
                                    </span>
                                 ))
                           )}
                        </span>
                     </div>
                     <Acoes
                        alvo={`quadrinho ${tipo.long}`}
                        onEditar={() => onEditar(tipo)}
                        onExcluir={() => onExcluir(tipo)}
                     />
                  </li>
               ))}
            </ul>
         )}
      </section>
   );
}

function Acoes({
   alvo,
   onEditar,
   onExcluir,
   children,
}: {
   alvo: string;
   onEditar: () => void;
   onExcluir: () => void;
   children?: ReactNode;
}) {
   return (
      <div className="ml-auto flex shrink-0 items-center gap-1">
         {children}
         <Button
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label={`Editar ${alvo}`}
            onClick={onEditar}
         >
            <HiPencil />
         </Button>
         <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive size-8"
            aria-label={`Excluir ${alvo}`}
            onClick={onExcluir}
         >
            <HiTrash />
         </Button>
      </div>
   );
}
