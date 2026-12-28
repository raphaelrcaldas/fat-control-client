"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatDiaSemana } from "utils/dateHandler";
import { contar } from "utils/plural";
import type { RelatorioVoo } from "services/routes/estatistica/relatoriosVoo";

interface Props {
   grupos: { data: string; itens: RelatorioVoo[] }[];
   selecionado: number | null;
   onSelecionar: (id: number) => void;
}

export function RelatoriosLista({ grupos, selecionado, onSelecionar }: Props) {
   return (
      <div className="min-h-0 overflow-y-auto text-xs lg:rounded lg:border lg:border-slate-200 lg:bg-white lg:shadow-sm">
         {grupos.map(({ data, itens }) => (
            <section
               key={data}
               aria-label={formatDiaSemana(data)}
               className="group"
            >
               <div className="flex justify-between border-y border-slate-200 bg-slate-50 px-3.5 py-1.5 group-first:border-t-0">
                  <span className="font-semibold text-slate-800">
                     {formatDiaSemana(data)}
                  </span>
                  {itens.length > 1 && (
                     <span className="text-slate-600">
                        <span aria-hidden>{itens.length}</span>
                        <span className="sr-only">
                           {contar(itens.length, ["relatório", "relatórios"])}
                        </span>
                     </span>
                  )}
               </div>
               {itens.map((r) => (
                  <button
                     key={r.id}
                     type="button"
                     aria-current={r.id === selecionado || undefined}
                     onClick={() => onSelecionar(r.id)}
                     className={cn(
                        "focus-visible:ring-primary flex w-full items-center gap-3 border-b border-l-[3px] border-b-slate-100 py-2 pr-3.5 pl-[11px] text-left outline-hidden focus-visible:ring-2 focus-visible:ring-inset",
                        r.id === selecionado
                           ? "border-l-primary-600 bg-primary-50"
                           : "border-l-transparent hover:bg-slate-50"
                     )}
                  >
                     <span className="w-9 shrink-0 font-bold text-slate-900">
                        {r.anv}
                     </span>
                     <span className="min-w-0 flex-1">
                        <span
                           title={r.obs ?? undefined}
                           className={cn(
                              "block truncate",
                              r.obs
                                 ? "font-medium text-slate-900"
                                 : "text-slate-500"
                           )}
                        >
                           {r.obs || "Sem observação"}
                        </span>
                        <span className="block truncate text-slate-600">
                           {r.num_paginas !== null &&
                              `${contar(r.num_paginas, ["página", "páginas"])} · `}
                           <span className="uppercase">
                              {r.uploaded_by_p_g}
                           </span>{" "}
                           <span className="capitalize">
                              {r.uploaded_by_nome_guerra}
                           </span>
                        </span>
                     </span>
                     {r.seq > 1 && (
                        <Badge className="shrink-0 bg-slate-100 font-medium text-slate-700">
                           {r.seq}º do dia
                        </Badge>
                     )}
                  </button>
               ))}
            </section>
         ))}
      </div>
   );
}
