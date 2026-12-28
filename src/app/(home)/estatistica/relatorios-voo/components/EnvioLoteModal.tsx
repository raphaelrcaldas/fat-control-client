"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { HiUpload, HiX } from "react-icons/hi";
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
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useAllAeronaves } from "@/hooks/queries/useAeronaves";
import {
   useEnviarRelatorio,
   useInvalidarRelatoriosVoo,
} from "@/hooks/queries/useRelatoriosVoo";
import { cn } from "@/lib/utils";
import { ApiError } from "services/Api";
import {
   formatDiaSemana,
   formatDateFull,
   isDataIsoValida,
   todayIso,
} from "utils/dateHandler";
import { formatSize } from "utils/formatSize";
import { executarComLimite } from "../utils/relatorios";

const LIMITE_BYTES = 10 * 1024 * 1024;
const SIMULTANEOS = 2;

type Estado =
   | "pronto"
   | "incompleto"
   | "invalido"
   | "enviando"
   | "enviado"
   | "recusado"
   | "falhou";

interface Linha {
   chave: string;
   file: File;
   anv: string;
   data: string;
   estado: Estado;
   mensagem: string;
}

function avaliar(l: Linha): Linha {
   if (!l.file.name.toLowerCase().endsWith(".pdf"))
      return { ...l, estado: "invalido", mensagem: "Só PDF é aceito" };
   if (l.file.size > LIMITE_BYTES)
      return { ...l, estado: "invalido", mensagem: "Maior que 10 MB" };
   if (!l.anv || !l.data)
      return {
         ...l,
         estado: "incompleto",
         mensagem: "Falta aeronave ou dia",
      };
   // "27/12/26" digitado vira o ano 0026, e aeronave e dia não se corrigem depois.
   if (!isDataIsoValida(l.data))
      return { ...l, estado: "incompleto", mensagem: "Dia inválido" };
   if (l.data > todayIso())
      return { ...l, estado: "incompleto", mensagem: "Dia no futuro" };
   return { ...l, estado: "pronto", mensagem: "Pronto" };
}

const COR: Record<Estado, string> = {
   pronto: "text-green-700",
   incompleto: "text-amber-700",
   invalido: "text-red-700",
   enviando: "text-slate-600",
   enviado: "text-green-700",
   recusado: "text-red-700",
   falhou: "text-red-700",
};

interface Props {
   aberto: boolean;
   onFechar: () => void;
   /** Recebe o foco se o botão que abriu a janela saiu da tela. */
   areaRef: RefObject<HTMLElement | null>;
}

export function EnvioLoteModal({ aberto, onFechar, areaRef }: Props) {
   const [linhas, setLinhas] = useState<Linha[]>([]);
   const [enviando, setEnviando] = useState(false);
   const [descartando, setDescartando] = useState(false);
   const input = useRef<HTMLInputElement>(null);
   const enviar = useEnviarRelatorio();
   const invalidar = useInvalidarRelatoriosVoo();
   const frota = useAllAeronaves({ is_sim: false });
   const abriu = useRef<Element | null>(null);

   // Soltar um PDF fora da área tracejada faria o navegador abri-lo na própria
   // aba e perder o lote. O `onDrop` da área roda antes, na bolha.
   useEffect(() => {
      if (!aberto) return;
      abriu.current = document.activeElement;
      const bloquear = (e: DragEvent) => e.preventDefault();
      window.addEventListener("dragover", bloquear);
      window.addEventListener("drop", bloquear);
      return () => {
         window.removeEventListener("dragover", bloquear);
         window.removeEventListener("drop", bloquear);
      };
   }, [aberto]);

   const atualizar = (chave: string, mudanca: Partial<Linha>) =>
      setLinhas((ls) =>
         ls.map((l) => (l.chave === chave ? { ...l, ...mudanca } : l))
      );

   const adicionar = (files: FileList | null) => {
      if (!files) return;
      const novas = Array.from(files).map((file, i) =>
         avaliar({
            chave: `${file.name}-${file.size}-${Date.now()}-${i}`,
            file,
            anv: "",
            data: "",
            estado: "incompleto",
            mensagem: "",
         })
      );
      setLinhas((ls) => [...ls, ...novas]);
      if (input.current) input.current.value = "";
   };

   const editar = (chave: string, campo: "anv" | "data", valor: string) =>
      setLinhas((ls) =>
         ls.map((l) =>
            l.chave === chave ? avaliar({ ...l, [campo]: valor }) : l
         )
      );

   const prontas = linhas.filter(
      (l) => l.estado === "pronto" || l.estado === "falhou"
   );

   const enviarTodas = async () => {
      setEnviando(true);
      await executarComLimite(prontas, SIMULTANEOS, async (l) => {
         atualizar(l.chave, { estado: "enviando", mensagem: "Enviando…" });
         try {
            const r = await enviar.mutateAsync({
               file: l.file,
               anv: l.anv,
               data: l.data,
            });
            atualizar(l.chave, {
               estado: "enviado",
               mensagem: `Enviado como ${r.file_path.split("/").pop()}`,
            });
         } catch (e) {
            const erro = e as ApiError;
            const existente = erro.errors as {
               anv?: string;
               data?: string;
            } | null;
            // Sem status (rede) ou 5xx é transitória: a API roda Ghostscript
            // em 512 MB. O resto é recusa, e só muda mudando a linha.
            if (erro.status == null || erro.status >= 500) {
               atualizar(l.chave, {
                  estado: "falhou",
                  mensagem: "Falhou — tente de novo",
               });
            } else {
               atualizar(l.chave, {
                  estado: "recusado",
                  mensagem:
                     erro.status === 409 && existente?.anv && existente?.data
                        ? `Já enviado como ${existente.anv} · ${formatDiaSemana(existente.data)}`
                        : erro.message,
               });
            }
         }
      });
      setEnviando(false);
      invalidar();
   };

   const descartar = () => {
      setDescartando(false);
      setLinhas([]);
      onFechar();
   };

   const fechar = () => {
      const porEnviar = linhas.some((l) =>
         ["pronto", "incompleto", "falhou"].includes(l.estado)
      );
      if (porEnviar) setDescartando(true);
      else descartar();
   };

   return (
      <Dialog
         open={aberto}
         onOpenChange={fechar}
         dismissible={!enviando}
         closeOnOutsideClick={linhas.length === 0}
      >
         <DialogContent
            size="3xl"
            finalFocus={() => abriu.current?.isConnected || areaRef.current}
         >
            <DialogHeader className="px-4 py-3 md:px-5">
               <DialogTitle>Enviar relatórios</DialogTitle>
            </DialogHeader>
            <DialogBody className="space-y-3 p-4 text-xs md:px-5">
               <input
                  ref={input}
                  type="file"
                  accept="application/pdf,.pdf"
                  multiple
                  className="hidden"
                  aria-label="Escolher PDFs"
                  onChange={(e) => adicionar(e.target.files)}
               />
               <button
                  type="button"
                  aria-disabled={enviando}
                  onClick={() => {
                     if (!enviando) input.current?.click();
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                     e.preventDefault();
                     if (!enviando) adicionar(e.dataTransfer.files);
                  }}
                  className="border-primary-300 bg-primary-50 text-primary-800 focus-visible:ring-primary w-full rounded border-2 border-dashed p-4 outline-hidden focus-visible:ring-2 aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
               >
                  <span className="pointer-coarse:hidden">
                     <strong>Arraste os PDFs</strong> ou clique para escolher
                  </span>
                  <strong className="hidden pointer-coarse:inline">
                     Toque para escolher os PDFs
                  </strong>{" "}
                  · até 10 MB cada
               </button>
               <p className="text-slate-600">
                  Confira aeronave e dia: depois de enviados, só excluindo e
                  enviando de novo.
               </p>

               {frota.isError && !frota.data && (
                  <StaleNotice
                     message="Não foi possível carregar as aeronaves"
                     onRetry={frota.refetch}
                     retrying={frota.isFetching}
                  />
               )}

               <ul aria-label="Arquivos do lote">
                  {linhas.map((l) => {
                     const nome = l.file.name;
                     const enviado = l.estado === "enviado";
                     return (
                        <li
                           key={l.chave}
                           className="grid grid-cols-[minmax(0,1fr)_28px] items-center gap-x-3 gap-y-2 border-t border-slate-200 py-2.5 md:grid-cols-[minmax(0,1fr)_252px_28px]"
                        >
                           <div className="min-w-0">
                              <p className="flex gap-1.5">
                                 <span
                                    title={nome}
                                    className="truncate font-semibold text-slate-900"
                                 >
                                    {nome}
                                 </span>
                                 <span className="shrink-0 text-slate-600">
                                    {formatSize(l.file.size)}
                                 </span>
                              </p>
                              <p
                                 role="status"
                                 title={l.mensagem}
                                 className={cn(
                                    "truncate font-medium",
                                    COR[l.estado]
                                 )}
                              >
                                 <span className="sr-only">{nome}: </span>
                                 {l.mensagem}
                              </p>
                           </div>
                           {enviado ? (
                              <span className="text-slate-600 max-md:col-span-2">
                                 {l.anv} · {formatDateFull(l.data)}
                              </span>
                           ) : (
                              l.estado !== "invalido" && (
                                 // Trava o lote inteiro: a fila é um retrato
                                 // do clique em "Enviar".
                                 <div className="grid grid-cols-2 gap-2 max-md:col-span-2 max-md:row-start-2 md:grid-cols-[110px_134px]">
                                    <NativeSelect
                                       aria-label={`Aeronave de ${nome}`}
                                       value={l.anv}
                                       disabled={enviando}
                                       onChange={(e) =>
                                          editar(l.chave, "anv", e.target.value)
                                       }
                                    >
                                       <option value="">Selecione</option>
                                       {frota.data?.map((a) => (
                                          <option
                                             key={a.matricula}
                                             value={a.matricula}
                                          >
                                             {a.matricula}
                                          </option>
                                       ))}
                                    </NativeSelect>
                                    <Input
                                       type="date"
                                       aria-label={`Dia do voo de ${nome}`}
                                       max={todayIso()}
                                       value={l.data}
                                       disabled={enviando}
                                       onChange={(e) =>
                                          editar(
                                             l.chave,
                                             "data",
                                             e.target.value
                                          )
                                       }
                                    />
                                 </div>
                              )
                           )}
                           {!enviado && (
                              <Button
                                 variant="ghost"
                                 size="icon"
                                 className="col-start-2 row-start-1 size-7 md:col-start-3"
                                 aria-label={`Remover ${nome} do lote`}
                                 title="Remover do lote"
                                 disabled={enviando}
                                 onClick={() =>
                                    setLinhas((ls) =>
                                       ls.filter((x) => x.chave !== l.chave)
                                    )
                                 }
                              >
                                 <HiX aria-hidden />
                              </Button>
                           )}
                        </li>
                     );
                  })}
               </ul>
            </DialogBody>
            <DialogFooter className="justify-between px-4 max-md:*:flex-none md:px-5">
               <Button
                  variant="outline"
                  size="sm"
                  className="h-[34px]"
                  onClick={fechar}
                  disabled={enviando}
               >
                  Fechar
               </Button>
               <Button
                  size="sm"
                  className="h-[34px]"
                  onClick={enviarTodas}
                  disabled={enviando || prontas.length === 0}
                  aria-busy={enviando}
               >
                  {enviando ? <Spinner /> : <HiUpload aria-hidden />}
                  {enviando
                     ? "Enviando…"
                     : prontas.length > 0 &&
                         prontas.every((l) => l.estado === "falhou")
                       ? `Reenviar ${prontas.length}`
                       : `Enviar ${prontas.length}`}
               </Button>
            </DialogFooter>
            <ConfirmModal
               show={descartando}
               title="Descartar arquivos?"
               description="Os arquivos que ainda não foram enviados sairão do lote."
               onClose={() => setDescartando(false)}
               onConfirm={descartar}
               confirmButtonText="Descartar"
               cancelButtonText="Continuar"
            />
         </DialogContent>
      </Dialog>
   );
}
