"use client";

import { useRef, type KeyboardEvent, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import {
   DndContext,
   MouseSensor,
   TouchSensor,
   closestCenter,
   useSensor,
   useSensors,
   type Modifier,
} from "@dnd-kit/core";
import {
   SortableContext,
   arrayMove,
   horizontalListSortingStrategy,
   useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { HiX } from "react-icons/hi";
import { MdDragIndicator } from "react-icons/md";
import { cn } from "@/lib/utils";
import type { ExportColumn } from "./exportTypes";

const LINHAS = [0, 1, 2];

/** So na horizontal e sem sair da linha: passando do fim, a coluna aumentaria a
 *  area de rolagem, e a rolagem automatica nunca pararia. */
const dentroDaLinha: Modifier = ({
   transform,
   draggingNodeRect: coluna,
   containerNodeRect: linha,
}) => {
   const { x } = transform;
   if (!coluna || !linha) return { ...transform, y: 0 };
   const min = linha.left - coluna.left;
   const max = linha.right - coluna.right;
   return { ...transform, x: Math.min(Math.max(x, min), max), y: 0 };
};

interface ColumnsTableProps<T> {
   columns: ExportColumn<T>[];
   onReorder: (keys: string[]) => void;
   onRemove: (key: string) => void;
   onDraggingChange: (dragging: boolean) => void;
}

/**
 * A planilha como ela vai sair, com militares FICTICIOS: nao expoe dado de
 * ninguem e dispensa buscar PII antes da hora. O zebrado espelha o do .xlsx.
 *
 * E tambem onde se ordena: arrastando o titulo (no dedo, segurando antes) ou
 * com as setas do teclado.
 */
export function ColumnsTable<T>({
   columns,
   onReorder,
   onRemove,
   onDraggingChange,
}: ColumnsTableProps<T>) {
   const caixaRef = useRef<HTMLDivElement>(null);
   const keys = columns.map((c) => c.key);

   // No dedo, `delay` e nao distancia: sem ele o arrasto disputa o gesto com a
   // rolagem lateral da tabela.
   const sensors = useSensors(
      useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
      useSensor(TouchSensor, {
         activationConstraint: { delay: 200, tolerance: 8 },
      })
   );

   const mover = (de: number, para: number) => {
      if (de < 0 || para < 0 || para >= keys.length || de === para) return;
      onReorder(arrayMove(keys, de, para));
   };

   const moverPelaSeta = (e: KeyboardEvent<HTMLElement>, i: number) => {
      const passo = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!passo || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const botao = e.currentTarget;
      flushSync(() => mover(i, i + passo));
      botao.scrollIntoView({ block: "nearest", inline: "nearest" });
   };

   // O botao clicado sai da tela com a coluna: o foco vai antes para o vizinho.
   const remover = (e: MouseEvent<HTMLElement>, key: string) => {
      const botoes = [
         ...caixaRef.current!.querySelectorAll<HTMLElement>("[data-remover]"),
      ];
      const i = botoes.indexOf(e.currentTarget);
      (botoes[i + 1] ?? botoes[i - 1] ?? caixaRef.current)?.focus();
      onRemove(key);
   };

   return (
      <DndContext
         sensors={sensors}
         collisionDetection={closestCenter}
         modifiers={[dentroDaLinha]}
         onDragStart={() => onDraggingChange(true)}
         onDragCancel={() => onDraggingChange(false)}
         onDragEnd={({ active, over }) => {
            onDraggingChange(false);
            if (over)
               mover(
                  keys.indexOf(String(active.id)),
                  keys.indexOf(String(over.id))
               );
         }}
      >
         <SortableContext items={keys} strategy={horizontalListSortingStrategy}>
            <div
               ref={caixaRef}
               role="region"
               aria-label="Como a planilha vai sair"
               tabIndex={0}
               className="scroll-rail focus-visible:ring-primary overflow-x-auto rounded border border-slate-300 outline-hidden focus-visible:ring-2"
            >
               <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead>
                     <tr>
                        {columns.map((c, i) => (
                           <Titulo
                              key={c.key}
                              column={c}
                              posicao={`${i + 1} de ${columns.length}`}
                              onKeyDown={(e) => moverPelaSeta(e, i)}
                              onRemove={(e) => remover(e, c.key)}
                           />
                        ))}
                     </tr>
                  </thead>
                  <tbody>
                     {LINHAS.map((linha) => (
                        <tr key={linha} className="bg-white even:bg-slate-50">
                           {columns.map((c) => (
                              <Celula key={c.key} id={c.key}>
                                 {c.samples?.[linha] ?? "—"}
                              </Celula>
                           ))}
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         </SortableContext>
      </DndContext>
   );
}

/** Deslocamento da coluna, igual no titulo e nas celulas dela. `Translate`, e
 *  nao `Transform`, que deformaria colunas de larguras diferentes. */
function useColuna(id: string) {
   const { setNodeRef, listeners, transform, transition, isDragging } =
      useSortable({ id });
   return {
      listeners,
      celula: {
         ref: setNodeRef,
         style: { transform: CSS.Translate.toString(transform), transition },
      },
      arrastada: isDragging && "bg-primary-100 relative z-10",
   };
}

function Titulo<T>({
   column,
   posicao,
   onKeyDown,
   onRemove,
}: {
   column: ExportColumn<T>;
   posicao: string;
   onKeyDown: (e: KeyboardEvent<HTMLElement>) => void;
   onRemove: (e: MouseEvent<HTMLElement>) => void;
}) {
   const { listeners, celula, arrastada } = useColuna(column.key);
   return (
      <th
         {...celula}
         aria-label={column.label}
         className={cn(
            "border-r border-slate-200 bg-slate-100 px-2 py-1 font-semibold last:border-r-0",
            arrastada
         )}
      >
         <div className="flex items-center gap-1">
            <button
               type="button"
               aria-label={`Mover ${column.label} com as setas, ${posicao}`}
               onKeyDown={onKeyDown}
               className="focus-visible:ring-primary flex min-h-[24px] flex-1 cursor-grab touch-manipulation items-center gap-1 rounded outline-hidden select-none focus-visible:ring-2 active:cursor-grabbing"
               {...listeners}
            >
               <MdDragIndicator
                  aria-hidden
                  className="-ml-1 size-4 shrink-0 text-slate-400"
               />
               {column.label}
            </button>
            {!column.required && (
               <button
                  type="button"
                  data-remover
                  aria-label={`Tirar ${column.label}`}
                  onClick={onRemove}
                  className="focus-visible:ring-primary grid size-[24px] shrink-0 place-items-center rounded text-slate-500 outline-hidden hover:bg-red-50 hover:text-red-600 focus-visible:ring-2"
               >
                  <HiX aria-hidden className="size-3.5" />
               </button>
            )}
         </div>
      </th>
   );
}

function Celula({ id, children }: { id: string; children: string }) {
   const { celula, arrastada } = useColuna(id);
   return (
      <td
         {...celula}
         className={cn(
            "border-r border-slate-100 bg-inherit px-2 py-1.5 text-slate-700 last:border-r-0",
            arrastada
         )}
      >
         {children}
      </td>
   );
}
