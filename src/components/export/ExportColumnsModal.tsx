"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
   HiDownload,
   HiOutlineDocumentText,
   HiOutlineSwitchHorizontal,
   HiOutlineTable,
   HiOutlineViewBoards,
} from "react-icons/hi";
import {
   DndContext,
   DragOverlay,
   KeyboardSensor,
   PointerSensor,
   TouchSensor,
   closestCenter,
   useSensor,
   useSensors,
   type DragEndEvent,
   type DragStartEvent,
} from "@dnd-kit/core";
import {
   SortableContext,
   arrayMove,
   horizontalListSortingStrategy,
   sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { useToast } from "@/app/context/toast";
import { Button } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { todayDateStamp } from "@/../utils/dateHandler";
import type { ExportColumn } from "./exportTypes";
import { exportToXlsx } from "./exportToXlsx";
import { useColumnPrefs } from "./useColumnPrefs";
import { ColumnsPreviewTable } from "./ColumnsPreviewTable";
import { ColumnPicker } from "./ColumnPicker";
import { ExportSection } from "./ExportSection";
import { usePortalTarget } from "./usePortalTarget";
import { ColumnChipOverlay, SortableColumnChip } from "./SortableColumnChip";

interface ExportColumnsModalProps<T> {
   show: boolean;
   onClose: () => void;
   /** Linhas do carrinho, ja na ordem em que devem sair na planilha. */
   rows: T[];
   columns: ExportColumn<T>[];
   /** Base do nome do arquivo, sem data nem extensao. */
   fileBaseName: string;
   sheetName: string;
   /**
    * Busca o dado que a listagem nao carrega e devolve as linhas enriquecidas.
    *
    * Roda UMA vez, no clique de exportar, e so quando alguma coluna
    * `hydrated` foi escolhida — marcar gente no carrinho nao dispara
    * requisicao nenhuma. De quebra o dado sai fresco: o carrinho guarda o
    * retrato do instante em que a linha foi clicada, que pode ter varias
    * paginas de idade.
    */
   hydrate?: (rows: T[]) => Promise<T[]>;
}

export function ExportColumnsModal<T>({
   show,
   onClose,
   rows,
   columns,
   fileBaseName,
   sheetName,
   hydrate,
}: ExportColumnsModalProps<T>) {
   const { push } = useToast();
   const portalTarget = usePortalTarget();

   const {
      optionalColumns,
      activeColumns,
      checked,
      toggle,
      setMany,
      setOrder,
   } = useColumnPrefs(columns, show);

   const [fileName, setFileName] = useState("");
   const [isExporting, setIsExporting] = useState(false);
   /** Coluna erguida no momento; alimenta a copia do `DragOverlay`. */
   const [draggingKey, setDraggingKey] = useState<string | null>(null);

   useEffect(() => {
      if (show) setFileName(`${fileBaseName}_${todayDateStamp()}`);
   }, [show, fileBaseName]);

   // Mesma configuracao de sensores do editor de missao: no dedo o
   // TouchSensor precisa de `delay` (long press) e nao de distancia, senao a
   // rolagem vence a disputa pelo gesto e dispara `pointercancel`.
   const sensors = useSensors(
      useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
      useSensor(TouchSensor, {
         activationConstraint: { delay: 200, tolerance: 8 },
      }),
      // `sortableKeyboardCoordinates` e o que faz a seta pular para o item
      // vizinho; sem ele o KeyboardSensor anda em pixels e o `over` volta
      // sendo o proprio item arrastado.
      useSensor(KeyboardSensor, {
         coordinateGetter: sortableKeyboardCoordinates,
      })
   );

   const handleDragStart = useCallback((event: DragStartEvent) => {
      setDraggingKey(String(event.active.id));
   }, []);

   const handleDragEnd = useCallback(
      (event: DragEndEvent) => {
         const { active, over } = event;
         setDraggingKey(null);
         if (!over || active.id === over.id) return;
         const ids = activeColumns.map((c) => c.key);
         const from = ids.indexOf(String(active.id));
         const to = ids.indexOf(String(over.id));
         if (from < 0 || to < 0) return;
         setOrder(arrayMove(ids, from, to));
      },
      [activeColumns]
   );

   const draggingColumn = draggingKey
      ? activeColumns.find((c) => c.key === draggingKey)
      : undefined;

   async function handleExport() {
      setIsExporting(true);
      try {
         const safeName = fileName.trim() || fileBaseName;

         const precisaHidratar = activeColumns.some((c) => c.hydrated);
         const linhas = precisaHidratar && hydrate ? await hydrate(rows) : rows;

         await exportToXlsx({
            rows: linhas,
            columns: activeColumns,
            fileName: `${safeName.replace(/\.xlsx$/i, "")}.xlsx`,
            sheetName,
         });
         push({
            title: "Planilha gerada",
            message: `${rows.length} ${
               rows.length === 1 ? "registro exportado" : "registros exportados"
            }.`,
            type: "success",
         });
         onClose();
      } catch (err: unknown) {
         push({
            title: "Erro ao exportar",
            message:
               err instanceof Error
                  ? err.message
                  : "Não foi possível gerar a planilha.",
            type: "error",
         });
      } finally {
         setIsExporting(false);
      }
   }

   const totalOpcionais = optionalColumns.length;
   const opcionaisMarcadas = optionalColumns.filter((c) =>
      checked.has(c.key)
   ).length;
   const todasMarcadas =
      totalOpcionais > 0 && opcionaisMarcadas === totalOpcionais;

   return (
      <Dialog
         open={show}
         onOpenChange={(_, detalhes) => {
            if (!draggingKey) return onClose();
            // Esc no meio do arrasto cancela o arrasto, e nao a janela: a
            // tecla precisa seguir ate o dnd-kit, que a escuta no documento.
            detalhes.cancel();
            detalhes.allowPropagation();
         }}
         dismissible={!isExporting}
      >
         <DialogContent size="7xl">
            <DialogHeader>
               <DialogTitle>Exportar planilha</DialogTitle>
               <DialogDescription>
                  {rows.length} {rows.length === 1 ? "registro" : "registros"}{" "}
                  no carrinho
               </DialogDescription>
            </DialogHeader>
            <DialogBody className="space-y-2.5">
               {/* Escondida no dedo (`hidden sm:block`), e nao so encolhida:
                   reordenar por arrasto numa tira que ja rola na horizontal
                   disputa o gesto com a propria rolagem, e o long press de
                   200ms do TouchSensor e um caminho que ninguem descobre. No
                   mobile a planilha sai na ordem do catalogo. */}
               <ExportSection
                  index={0}
                  className="hidden sm:block"
                  icon={HiOutlineSwitchHorizontal}
                  title="Ordem das colunas"
                  hint="Arraste para remanejar — é nesta ordem que elas saem na planilha. As de cadeado entram sempre, mas a posição delas também pode mudar."
               >
                  <DndContext
                     sensors={sensors}
                     collisionDetection={closestCenter}
                     onDragStart={handleDragStart}
                     onDragEnd={handleDragEnd}
                     onDragCancel={() => setDraggingKey(null)}
                  >
                     {/* `horizontalList`, nao `rect`: a estrategia de grade
                         encaixa cada chip na VAGA do vizinho, e como os chips
                         tem larguras bem diferentes ela so consegue isso
                         deformando-os (scaleX). A de lista desloca todo mundo
                         pela largura do chip arrastado — encaixa exato, sem
                         escala e sem sobreposicao. Em troca ela exige uma
                         linha so: dai `flex-nowrap` + rolagem lateral. */}
                     <SortableContext
                        items={activeColumns.map((c) => c.key)}
                        strategy={horizontalListSortingStrategy}
                     >
                        {/* O `pb-3` e a folga que a barra de rolagem ocupa.
                            Onde ela e SOBREPOSTA (Firefox, macOS) ela e
                            pintada por cima do conteudo, e sem essa folga ela
                            cobria a base dos chips. `scroll-rail` so lhe da a
                            cor. */}
                        <ul className="scroll-rail flex flex-nowrap gap-1.5 overflow-x-auto pb-3">
                           {activeColumns.map((column) => (
                              <SortableColumnChip
                                 key={column.key}
                                 id={column.key}
                                 label={column.label}
                                 locked={column.required}
                              />
                           ))}
                        </ul>
                     </SortableContext>
                     {/* Portalizado para o <body>, e nao renderizado aqui:
                         o `DragOverlay` e `position: fixed`, e a secao que o
                         envolve tem `animate-enter` — uma animacao de
                         `transform` com fill `both` segue ATIVA depois de
                         terminar, e um ancestral com transform vira bloco
                         conteiner do fixed. Sem o portal a copia arrastada
                         aparecia deslocada, longe do ponteiro. Mesma armadilha
                         do `translate` residual do PageTransition, ver
                         `usePortalTarget`. */}
                     {portalTarget &&
                        createPortal(
                           <DragOverlay>
                              {draggingColumn && (
                                 <ColumnChipOverlay
                                    label={draggingColumn.label}
                                    locked={draggingColumn.required}
                                 />
                              )}
                           </DragOverlay>,
                           portalTarget
                        )}
                  </DndContext>
               </ExportSection>

               <ExportSection
                  index={1}
                  icon={HiOutlineViewBoards}
                  title="Colunas adicionais"
                  badge={`${opcionaisMarcadas} de ${totalOpcionais}`}
                  action={
                     <button
                        type="button"
                        onClick={() =>
                           setMany(
                              optionalColumns.map((c) => c.key),
                              !todasMarcadas
                           )
                        }
                        className="text-primary-600 hover:text-primary-700 shrink-0 rounded px-1 text-xs font-semibold hover:underline"
                     >
                        {todasMarcadas ? "Desmarcar todas" : "Marcar todas"}
                     </button>
                  }
               >
                  <ColumnPicker
                     columns={optionalColumns}
                     checked={checked}
                     onToggle={toggle}
                     onSetMany={setMany}
                  />
               </ExportSection>

               <ExportSection
                  index={2}
                  icon={HiOutlineTable}
                  title="Prévia"
                  badge={`${activeColumns.length} ${
                     activeColumns.length === 1 ? "coluna" : "colunas"
                  }`}
               >
                  <ColumnsPreviewTable columns={activeColumns} />
               </ExportSection>

               <ExportSection
                  index={3}
                  icon={HiOutlineDocumentText}
                  title="Nome do arquivo"
                  titleFor="export-file-name"
               >
                  <div className="flex">
                     <Input
                        id="export-file-name"
                        className="rounded-r-none"
                        value={fileName}
                        onChange={(e) => setFileName(e.target.value)}
                     />
                     <span className="border-input bg-muted flex items-center rounded-r border border-l-0 px-3 text-xs">
                        .xlsx
                     </span>
                  </div>
               </ExportSection>
            </DialogBody>
            <DialogFooter>
               <Button
                  variant="outline"
                  size="sm"
                  onClick={onClose}
                  disabled={isExporting}
               >
                  Cancelar
               </Button>
               <Button
                  size="sm"
                  onClick={handleExport}
                  disabled={isExporting || rows.length === 0}
                  aria-busy={isExporting}
               >
                  {isExporting ? <Spinner /> : <HiDownload aria-hidden />}
                  {isExporting ? "Gerando…" : "Exportar planilha"}
               </Button>
            </DialogFooter>
         </DialogContent>
      </Dialog>
   );
}
