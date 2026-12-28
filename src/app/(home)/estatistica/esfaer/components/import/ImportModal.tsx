"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import { HiOutlineUpload } from "react-icons/hi";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { useEsfAerImport } from "../../hooks/useEsfAerImport";
import { parseEsfAerData } from "../../utils";
import { ImportPreviewTable } from "./ImportPreviewTable";
import { ImportResultModal } from "./ImportResultModal";
import { LineNumberedTextarea } from "./LineNumberedTextarea";

export function ImportModal({
   show,
   setShow,
   anoRef,
}: {
   show: boolean;
   setShow: (v: boolean) => void;
   anoRef: number;
}) {
   const [texto, setTexto] = useState("");
   const [pergunta, setPergunta] = useState<"enviar" | "descartar" | null>(
      null
   );
   const campoRef = useRef<HTMLTextAreaElement>(null);
   const { importResult, setImportResult, isPending, enviar } =
      useEsfAerImport(anoRef);

   // A conferência roda sozinha, em segundo plano; enquanto está atrasada em
   // relação ao texto, não há o que enviar.
   const conferido = useDeferredValue(texto);
   const { rows, errors } = useMemo(
      () => parseEsfAerData(conferido),
      [conferido]
   );
   const n = rows.length;
   const linhas = n === 1 ? "1 linha" : `${n} linhas`;
   const podeEnviar = conferido === texto && n > 0 && errors.length === 0;
   const comTexto = !!texto.trim();

   const fechar = () => {
      setPergunta(null);
      setTexto("");
      setShow(false);
   };

   const pedirParaFechar = () => {
      if (comTexto) setPergunta("descartar");
      else fechar();
   };

   const confirmarEnvio = async () => {
      if (await enviar(rows)) fechar();
      // Falhou: o texto fica para corrigir.
      else setPergunta(null);
   };

   return (
      <>
         <Dialog
            open={show}
            onOpenChange={pedirParaFechar}
            dismissible={!isPending}
            closeOnOutsideClick={!comTexto}
         >
            <DialogContent size="7xl" initialFocus={campoRef}>
               <DialogHeader className="px-4 py-3 md:px-5">
                  <DialogTitle>Importar esforço aéreo · {anoRef}</DialogTitle>
               </DialogHeader>
               <DialogBody className="space-y-3 p-4 text-xs md:px-5">
                  <div className="space-y-1.5">
                     <label
                        htmlFor="esfaer-colagem"
                        className="block font-semibold text-slate-600"
                     >
                        Dados copiados da SAGEM
                     </label>
                     <LineNumberedTextarea
                        ref={campoRef}
                        id="esfaer-colagem"
                        placeholder="Cole aqui a tabela copiada (colunas separadas por TAB)"
                        value={texto}
                        onChange={(e) => setTexto(e.target.value)}
                     />
                  </div>

                  {errors.length > 0 ? (
                     <Alert tone="danger">
                        <p className="font-semibold">
                           {errors.length === 1
                              ? "1 problema"
                              : `${errors.length} problemas`}{" "}
                           na colagem. Corrija e cole de novo.
                        </p>
                        <ul
                           tabIndex={0}
                           aria-label="Problemas da colagem"
                           className="mt-1.5 max-h-40 space-y-1 overflow-auto"
                        >
                           {errors.map((erro) => (
                              <li key={erro.linha}>
                                 {erro.linha > 0
                                    ? `Linha ${erro.linha}`
                                    : "Importação"}
                                 : {erro.motivo}
                                 {erro.conteudo && (
                                    <span className="block truncate font-mono">
                                       {erro.conteudo}
                                    </span>
                                 )}
                              </li>
                           ))}
                        </ul>
                     </Alert>
                  ) : n > 0 ? (
                     <>
                        <p role="status" className="font-medium text-green-700">
                           {linhas} {n === 1 ? "pronta" : "prontas"} para
                           importar
                        </p>
                        <ImportPreviewTable rows={rows} />
                     </>
                  ) : (
                     conferido.trim() && (
                        <p role="status" className="text-slate-600">
                           Nenhuma linha de dados na colagem.
                        </p>
                     )
                  )}
               </DialogBody>
               <DialogFooter className="justify-between px-4 max-md:*:flex-none md:px-5">
                  <Button
                     variant="outline"
                     size="sm"
                     className="h-[34px]"
                     onClick={pedirParaFechar}
                     disabled={isPending}
                  >
                     Cancelar
                  </Button>
                  <Button
                     size="sm"
                     className="h-[34px]"
                     onClick={() => setPergunta("enviar")}
                     disabled={!podeEnviar || isPending}
                  >
                     <HiOutlineUpload aria-hidden />
                     {podeEnviar ? `Importar ${linhas}` : "Importar"}
                  </Button>
               </DialogFooter>

               <ConfirmModal
                  show={pergunta === "enviar"}
                  tone="default"
                  title="Importar esforço aéreo"
                  confirmButtonText="Importar"
                  isLoading={isPending}
                  onClose={() => setPergunta(null)}
                  onConfirm={confirmarEnvio}
                  description={
                     <>
                        <strong>{n}</strong>{" "}
                        {n === 1
                           ? "registro será importado"
                           : "registros serão importados"}{" "}
                        para o ano <strong>{anoRef}</strong>. Esta ação pode
                        sobrescrever dados existentes. Esforço que não veio na
                        colagem tem a alocação zerada.
                     </>
                  }
               />
               <ConfirmModal
                  show={pergunta === "descartar"}
                  title="Descartar dados colados?"
                  description="O texto colado será apagado."
                  confirmButtonText="Descartar"
                  cancelButtonText="Continuar"
                  onClose={() => setPergunta(null)}
                  onConfirm={fechar}
               />
            </DialogContent>
         </Dialog>

         <ImportResultModal
            result={importResult}
            onClose={() => setImportResult(null)}
         />
      </>
   );
}
