import { useRef } from "react";
import { HiSearch } from "react-icons/hi";
import { minutesToTime } from "@/../utils/dateHandler";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { nomeContem } from "@/utils/buscaNome";
import type { HistPrograma } from "services/routes/estatistica/esfAer";
import { corDoGrupo } from "../utils";

export function Lista({
   programas,
   grupos,
   marcados,
   onMarcar,
   onLimpar,
   bloqueada,
   busca,
   onBusca,
   onLimparBusca,
}: {
   programas: HistPrograma[];
   grupos: string[];
   /** Cor da série de cada esforço marcado. */
   marcados: Map<number, string>;
   onMarcar: (id: number) => void;
   onLimpar: (() => void) | undefined;
   bloqueada: boolean;
   busca: string;
   onBusca: (valor: string) => void;
   onLimparBusca: () => void;
}) {
   const campoRef = useRef<HTMLInputElement>(null);
   const achados = programas.filter((p) =>
      nomeContem(busca, p.nome, p.descricao, p.grupo)
   );

   return (
      <section
         aria-label="Esforços"
         className="flex max-h-80 flex-col overflow-hidden rounded border border-slate-200 bg-white shadow-sm lg:sticky lg:top-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100dvh-var(--altura-topo)-(--spacing(4)))]"
      >
         <div className="space-y-2 p-2.5">
            <Input
               ref={campoRef}
               icon={HiSearch}
               type="search"
               aria-label="Buscar esforço"
               placeholder="Buscar esforço"
               value={busca}
               onChange={(e) => onBusca(e.target.value)}
            />
            {/* No celular não há gráfico, onde fica este botão. */}
            {onLimpar && marcados.size > 0 && (
               <Button
                  variant="outline"
                  size="sm"
                  className="h-[34px] w-full md:hidden"
                  onClick={() => {
                     onLimpar();
                     campoRef.current.focus();
                  }}
               >
                  Limpar seleção
               </Button>
            )}
         </div>
         <div className="min-h-0 flex-1 overflow-y-auto">
            {achados.length === 0 && (
               <div className="space-y-2 px-3 py-6 text-center text-xs text-slate-600">
                  <p className="wrap-anywhere">
                     Nenhum esforço encontrado para “{busca}”.
                  </p>
                  <Button
                     variant="outline"
                     size="xs"
                     onClick={() => {
                        onLimparBusca();
                        campoRef.current.focus();
                     }}
                  >
                     Limpar busca
                  </Button>
               </div>
            )}
            {grupos.map((grupo) => {
               const itens = achados
                  .filter((p) => p.grupo === grupo)
                  .sort(
                     (a, b) =>
                        Number(!a.atual) - Number(!b.atual) ||
                        a.nome.localeCompare(b.nome, "pt-BR")
                  );
               if (itens.length === 0) return null;
               return (
                  <div key={grupo} role="group" aria-label={grupo}>
                     <h2 className="sticky top-0 z-10 flex items-center gap-2 bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-900">
                        <span
                           aria-hidden
                           className="size-2 rounded-full"
                           style={{ backgroundColor: corDoGrupo(grupo) }}
                        />
                        {grupo}
                        {/* Total do grupo inteiro, mesmo sob busca. */}
                        <span className="ml-auto tabular-nums">
                           {minutesToTime(
                              programas
                                 .filter((p) => p.grupo === grupo)
                                 .reduce((soma, p) => soma + p.atual, 0)
                           )}
                        </span>
                     </h2>
                     {itens.map((p) => (
                        <label
                           key={p.esfaer_id}
                           title={p.descricao}
                           className={cn(
                              "flex min-h-[30px] cursor-pointer items-center gap-2 px-3 py-1 text-xs hover:bg-slate-50",
                              p.atual
                                 ? "font-medium text-slate-900"
                                 : "text-slate-500"
                           )}
                        >
                           <Checkbox
                              checked={marcados.has(p.esfaer_id)}
                              onCheckedChange={() => onMarcar(p.esfaer_id)}
                              disabled={bloqueada}
                           />
                           {marcados.has(p.esfaer_id) && (
                              <span
                                 aria-hidden
                                 data-cor={marcados.get(p.esfaer_id)}
                                 className="size-2 shrink-0 rounded-full"
                                 style={{
                                    backgroundColor: marcados.get(p.esfaer_id),
                                 }}
                              />
                           )}
                           <span className="min-w-0 flex-1 truncate">
                              {p.nome}
                           </span>
                           <span className="tabular-nums">
                              {minutesToTime(p.atual)}
                           </span>
                        </label>
                     ))}
                  </div>
               );
            })}
         </div>
      </section>
   );
}
