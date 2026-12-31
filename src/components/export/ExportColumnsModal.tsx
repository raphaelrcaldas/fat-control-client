"use client";

import { useEffect, useState } from "react";
import { HiDownload } from "react-icons/hi";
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
import { Label } from "@/components/ui/label";
import { todayDateStamp } from "@/../utils/dateHandler";
import type { ExportColumn } from "./exportTypes";
import { exportToXlsx } from "./exportToXlsx";
import { useColumnPrefs } from "./useColumnPrefs";
import { ColumnsTable } from "./ColumnsTable";
import { ColumnPicker } from "./ColumnPicker";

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

   const { optionalColumns, activeColumns, checked, setMany, setOrder } =
      useColumnPrefs(columns, show);

   const [fileName, setFileName] = useState("");
   const [arrastando, setArrastando] = useState(false);

   useEffect(() => {
      if (show) setFileName(`${fileBaseName}_${todayDateStamp()}`);
   }, [show, fileBaseName]);

   function handleExport() {
      onClose();
      gerar();
   }

   /** Segue depois da janela fechada; "Tentar de novo" repete o mesmo pedido. */
   async function gerar() {
      const safeName = fileName.trim() || fileBaseName;
      // Uma por execução: duas exportações do dia têm o mesmo nome.
      const key = `exportacao-${Date.now()}-${Math.random()}`;
      push({ key, type: "loading", title: "Gerando planilha…" });
      try {
         const precisaHidratar = activeColumns.some((c) => c.hydrated);
         const linhas = precisaHidratar && hydrate ? await hydrate(rows) : rows;

         await exportToXlsx({
            rows: linhas,
            columns: activeColumns,
            fileName: `${safeName.replace(/\.xlsx$/i, "")}.xlsx`,
            sheetName,
         });
         push({
            key,
            title: "Planilha gerada",
            message: `${rows.length} ${
               rows.length === 1 ? "registro exportado" : "registros exportados"
            }.`,
            type: "success",
         });
      } catch (err: unknown) {
         push({
            key,
            title: "Erro ao exportar",
            message:
               err instanceof Error
                  ? err.message
                  : "Não foi possível gerar a planilha.",
            type: "error",
            // Fica: some junto a única cópia das colunas escolhidas.
            duration: 0,
            acao: { rotulo: "Tentar de novo", onClick: gerar },
         });
      }
   }

   return (
      <Dialog
         open={show}
         onOpenChange={(_, detalhes) => {
            if (!arrastando) return onClose();
            // Esc no meio do arrasto cancela o arrasto, e nao a janela: a
            // tecla precisa seguir ate o dnd-kit, que a escuta no documento.
            detalhes.cancel();
            detalhes.allowPropagation();
         }}
      >
         <DialogContent size="7xl">
            <DialogHeader>
               <DialogTitle>Exportar planilha</DialogTitle>
               <DialogDescription>
                  {rows.length} {rows.length === 1 ? "registro" : "registros"}{" "}
                  no carrinho
               </DialogDescription>
            </DialogHeader>
            <DialogBody className="space-y-4 p-4 md:px-6">
               <section className="space-y-2">
                  <h3 className="text-xs font-semibold">Colunas adicionais</h3>
                  <ColumnPicker
                     columns={optionalColumns}
                     checked={checked}
                     onSetMany={setMany}
                  />
               </section>

               <section className="space-y-2">
                  <div className="text-xs text-slate-500">
                     <h3 className="text-foreground mr-2 inline font-semibold">
                        Como a planilha vai sair
                     </h3>
                     {activeColumns.length}{" "}
                     {activeColumns.length === 1 ? "coluna" : "colunas"}, com
                     dados de exemplo
                     <p>
                        Arraste o título de uma coluna para mudar a ordem (no
                        toque, segure antes). O × tira a coluna.
                     </p>
                  </div>
                  <ColumnsTable
                     columns={activeColumns}
                     onReorder={setOrder}
                     onRemove={(key) => setMany([key], false)}
                     onDraggingChange={setArrastando}
                  />
               </section>

               <div className="space-y-2">
                  <Label htmlFor="export-file-name" className="font-semibold">
                     Nome do arquivo
                  </Label>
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
               </div>
            </DialogBody>
            <DialogFooter>
               <Button variant="outline" size="sm" onClick={onClose}>
                  Cancelar
               </Button>
               <Button
                  size="sm"
                  onClick={handleExport}
                  disabled={rows.length === 0}
               >
                  <HiDownload aria-hidden />
                  Exportar planilha
               </Button>
            </DialogFooter>
         </DialogContent>
      </Dialog>
   );
}
