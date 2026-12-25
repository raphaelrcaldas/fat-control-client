"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { ExportColumn, SubgroupTone } from "./exportTypes";

const SEM_GRUPO = "Outras colunas";

/** Fundo do subgrupo. Classes literais: o Tailwind so gera o que esta escrito. */
const TONS: Record<SubgroupTone, string> = {
   green: "bg-green-100/70",
   amber: "bg-amber-100/70",
   red: "bg-red-100/70",
};

interface ColumnPickerProps<T> {
   /** Só as opcionais: as fixas não têm o que escolher. */
   columns: ExportColumn<T>[];
   checked: Set<string>;
   onSetMany: (keys: string[], value: boolean) => void;
}

/**
 * Colunas opcionais por grupo, na ordem do catalogo. A caixa do grupo marca ou
 * desmarca todas as dele.
 *
 * As trilhas sao as mesmas em todos os grupos, para as caixas de um cairem
 * exatamente abaixo das do outro.
 */
export function ColumnPicker<T>({
   columns,
   checked,
   onSetMany,
}: ColumnPickerProps<T>) {
   const baseId = useId();
   const grupos = [...new Set(columns.map((c) => c.group ?? SEM_GRUPO))];

   return (
      <div className="space-y-1.5">
         {grupos.map((nome, i) => {
            const doGrupo = columns.filter(
               (c) => (c.group ?? SEM_GRUPO) === nome
            );
            const keys = doGrupo.map((c) => c.key);
            const marcadas = keys.filter((k) => checked.has(k)).length;
            const todas = marcadas === keys.length;
            const grupoId = `${baseId}-grupo-${i}`;
            return (
               <div
                  key={nome}
                  role="group"
                  aria-label={nome}
                  className="grid rounded border border-slate-200 md:grid-cols-[200px_1fr]"
               >
                  <Label
                     htmlFor={grupoId}
                     className="flex min-h-9 cursor-pointer items-center gap-2 border-slate-200 bg-slate-50 px-3 font-semibold max-md:border-b md:border-r"
                  >
                     <Checkbox
                        id={grupoId}
                        checked={todas}
                        indeterminate={marcadas > 0 && !todas}
                        onCheckedChange={() => onSetMany(keys, !todas)}
                     />
                     {nome}
                     <span
                        aria-hidden
                        className="ml-auto font-normal text-slate-500 tabular-nums"
                     >
                        {marcadas} de {keys.length}
                     </span>
                  </Label>
                  <div className="grid grid-cols-2 gap-y-1 px-2 py-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                     {doGrupo.map((column) => {
                        const id = `${baseId}-col-${column.key}`;
                        return (
                           <Label
                              key={column.key}
                              htmlFor={id}
                              className={cn(
                                 "flex min-h-7 cursor-pointer items-center gap-2 px-1 text-slate-700 hover:text-slate-900",
                                 column.subgroupTone &&
                                    TONS[column.subgroupTone]
                              )}
                           >
                              <Checkbox
                                 id={id}
                                 checked={checked.has(column.key)}
                                 onCheckedChange={(marcar) =>
                                    onSetMany([column.key], marcar)
                                 }
                              />
                              {column.label}
                           </Label>
                        );
                     })}
                  </div>
               </div>
            );
         })}
      </div>
   );
}
