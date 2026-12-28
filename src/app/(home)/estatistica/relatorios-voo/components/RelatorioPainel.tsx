"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { HiDownload, HiExternalLink, HiTrash } from "react-icons/hi";
import { useToast } from "@/app/context/toast";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/input";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   useArquivoRelatorio,
   useAtualizarObservacao,
   useExcluirRelatorio,
} from "@/hooks/queries/useRelatoriosVoo";
import { cn } from "@/lib/utils";
import {
   urlDoArquivo,
   type RelatorioVoo,
} from "services/routes/estatistica/relatoriosVoo";
import {
   formatDateFull,
   formatDiaSemana,
   formatTimeUTC,
} from "utils/dateHandler";
import { formatSize } from "utils/formatSize";

interface Props {
   relatorio: RelatorioVoo;
   /** Abaixo de `lg`: janela no lugar do painel ao lado da lista. */
   compacto?: boolean;
   onFechar: () => void;
   onExcluido: () => void;
   /** Recebe o foco quando o botão que o teria de volta sai da tela. */
   areaRef?: RefObject<HTMLDivElement | null>;
}

export function RelatorioPainel({
   relatorio,
   compacto = false,
   onFechar,
   onExcluido,
   areaRef,
}: Props) {
   const { push } = useToast();
   const { hasPerm } = usePermBased();
   const podeEditar = hasPerm("estatistica.relatorios_voo", "update");
   const podeExcluir = hasPerm("estatistica.relatorios_voo", "delete");

   const arquivo = useArquivoRelatorio(relatorio.id);
   const salvarObs = useAtualizarObservacao();
   const excluir = useExcluirRelatorio();
   const [obs, setObs] = useState(relatorio.obs ?? "");
   const [confirmar, setConfirmar] = useState(false);
   const [abriu] = useState(() =>
      typeof document === "undefined" ? null : document.activeElement
   );
   // Último valor mandado à API. `relatorio.obs` e `isPending` chegam tarde:
   // Enter duplo, ou blur junto do fechamento, gravariam duas vezes.
   const ultimoEnviado = useRef(relatorio.obs);

   useEffect(() => {
      setObs(relatorio.obs ?? "");
      ultimoEnviado.current = relatorio.obs;
   }, [relatorio.obs]);

   const salvar = async () => {
      const valor = obs.trim() || null;
      if (!podeEditar || salvarObs.isPending) return;
      if (valor === ultimoEnviado.current) return;
      ultimoEnviado.current = valor;
      try {
         await salvarObs.mutateAsync({ id: relatorio.id, obs: valor });
         push({ message: "Observação salva", type: "success" });
      } catch (e) {
         ultimoEnviado.current = relatorio.obs;
         push({ title: "Erro", message: (e as Error).message, type: "error" });
      }
   };

   const baixar = async () => {
      try {
         window.location.href = await urlDoArquivo(relatorio.id, "attachment");
      } catch (e) {
         push({ title: "Erro", message: (e as Error).message, type: "error" });
      }
   };

   const confirmarExclusao = async () => {
      try {
         await excluir.mutateAsync(relatorio.id);
         push({ message: "Relatório excluído", type: "success" });
         setConfirmar(false);
         onExcluido();
      } catch (e) {
         push({ title: "Erro", message: (e as Error).message, type: "error" });
      }
   };

   const focarArea = () => {
      areaRef?.current?.focus({ preventScroll: true });
      return false;
   };

   // Excluído, o botão de volta (linha ou lixeira) ainda está na tela quando a
   // janela fecha, e sai logo depois.
   const excluindo = excluir.isPending || excluir.isSuccess;

   const nomeArquivo = relatorio.file_path.split("/").pop();
   const titulo = `${relatorio.anv} · ${formatDiaSemana(relatorio.data)}`;
   const doDia = relatorio.seq > 1 && (
      <Badge className="bg-slate-100 text-slate-700">
         {relatorio.seq}º do dia
      </Badge>
   );
   const enviadoEm = `${formatDateFull(relatorio.created_at)} ${formatTimeUTC(relatorio.created_at)}Z`;
   const paginas = relatorio.num_paginas
      ? ` · ${relatorio.num_paginas} pág.`
      : "";

   const dado = (rotulo: string, valor: string, classe?: string) => (
      <div className="min-w-0">
         <dt className="text-slate-600">{rotulo}</dt>
         <dd
            title={valor}
            className={cn("truncate font-semibold text-slate-900", classe)}
         >
            {valor}
         </dd>
      </div>
   );
   const dados = (
      <>
         {dado("Tamanho", formatSize(relatorio.file_size) + paginas)}
         <div className="min-w-0">
            <dt className="text-slate-600">Enviado por</dt>
            <dd
               title={`${relatorio.uploaded_by_p_g} ${relatorio.uploaded_by_nome_guerra}`}
               className="truncate font-semibold text-slate-900"
            >
               <span className="uppercase">{relatorio.uploaded_by_p_g}</span>{" "}
               <span className="capitalize">
                  {relatorio.uploaded_by_nome_guerra}
               </span>
            </dd>
         </div>
         {dado("Enviado em", enviadoEm)}
      </>
   );

   const observacao = (
      <label className="block min-w-50 flex-1 text-slate-600">
         <span className="mb-1 block">Observação</span>
         <Input
            value={obs}
            maxLength={500}
            disabled={!podeEditar}
            // `readOnly`, e não `disabled`, que tiraria o foco no Enter.
            readOnly={salvarObs.isPending}
            onChange={(e) => setObs(e.target.value)}
            onBlur={salvar}
            onKeyDown={(e) => e.key === "Enter" && salvar()}
         />
      </label>
   );

   // PDF que já abriu fica em tela; a falha em renovar a URL só avisa.
   const aviso = arquivo.isError && arquivo.data && (
      <StaleNotice
         className="m-2"
         message="Não foi possível atualizar o PDF"
         onRetry={arquivo.refetch}
         retrying={arquivo.isFetching}
      />
   );
   const falha = !arquivo.isLoading && !arquivo.data && (
      <ErrorState
         embedded
         compact
         title="Não foi possível abrir o PDF"
         onRetry={arquivo.refetch}
         retrying={arquivo.isFetching}
      />
   );

   const abrirPdf = (rotulo: string, variant: "default" | "outline") => (
      <a
         href={arquivo.data}
         target="_blank"
         rel="noopener noreferrer"
         aria-disabled={!arquivo.data}
         aria-label={rotulo}
         title={rotulo}
         className={buttonVariants({
            variant,
            size: "sm",
            className: cn(
               "h-[34px]",
               !arquivo.data && "pointer-events-none opacity-50"
            ),
         })}
      >
         <HiExternalLink aria-hidden />
         {/* Entre `lg` e `xl` o texto quebraria o cabeçalho do painel. */}
         <span className={cn(!compacto && "hidden xl:inline")}>{rotulo}</span>
      </a>
   );
   const botaoBaixar = (
      <Button
         variant="outline"
         size="sm"
         className="h-[34px]"
         onClick={baixar}
         title="Baixar"
      >
         <HiDownload aria-hidden />
         <span className={cn(!compacto && "sr-only xl:not-sr-only")}>
            Baixar
         </span>
      </Button>
   );

   const confirmacao = (
      <ConfirmModal
         show={confirmar}
         title="Excluir relatório"
         confirmButtonText="Excluir"
         isLoading={excluir.isPending}
         onClose={() => setConfirmar(false)}
         onConfirm={confirmarExclusao}
         finalFocus={() => (excluindo ? focarArea() : true)}
         description={
            <>
               O relatório da <strong>{relatorio.anv}</strong> de{" "}
               {formatDiaSemana(relatorio.data)} será apagado do arquivo e do
               armazenamento. Isso não pode ser desfeito.
            </>
         }
      />
   );

   if (compacto) {
      return (
         <Dialog
            open
            onOpenChange={() => {
               // Fechar tira o campo da tela sem passar pelo blur.
               salvar();
               onFechar();
            }}
         >
            <DialogContent
               finalFocus={() =>
                  !excluindo &&
                  abriu instanceof HTMLElement &&
                  abriu !== document.body &&
                  abriu.isConnected
                     ? abriu
                     : focarArea()
               }
            >
               <DialogHeader className="px-4 py-3">
                  <DialogTitle className="flex flex-wrap items-center gap-2">
                     {titulo}
                     {doDia}
                  </DialogTitle>
               </DialogHeader>
               <DialogBody className="space-y-3 p-4 text-xs">
                  {aviso}
                  {falha}
                  {arquivo.isLoading && (
                     <p role="status" className="sr-only">
                        Carregando PDF…
                     </p>
                  )}
                  <dl className="grid grid-cols-2 gap-3">
                     {dados}
                     {dado("Arquivo", nomeArquivo, "whitespace-normal")}
                  </dl>
                  {observacao}
               </DialogBody>
               <DialogFooter className="gap-2 px-4 max-md:*:flex-none">
                  {podeExcluir && (
                     <Button
                        variant="outline"
                        size="sm"
                        className="mr-auto h-[34px] text-red-700"
                        onClick={() => setConfirmar(true)}
                     >
                        <HiTrash aria-hidden />
                        Excluir
                     </Button>
                  )}
                  <div className="flex gap-2">
                     {botaoBaixar}
                     {abrirPdf("Abrir PDF", "default")}
                  </div>
               </DialogFooter>
               {confirmacao}
            </DialogContent>
         </Dialog>
      );
   }

   return (
      <section
         aria-label="Relatório selecionado"
         className="flex min-h-0 flex-col overflow-hidden rounded border border-slate-200 bg-white text-xs shadow-sm"
      >
         <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3.5 py-2">
            <div className="flex items-center gap-2">
               <h2
                  title={nomeArquivo}
                  className="text-base font-semibold text-slate-900"
               >
                  {titulo}
               </h2>
               {doDia}
            </div>
            <div className="flex items-center gap-1.5">
               {abrirPdf("Abrir em nova aba", "outline")}
               {botaoBaixar}
               {podeExcluir && (
                  <Button
                     variant="ghost"
                     size="icon"
                     className="size-[34px] hover:bg-red-50 hover:text-red-700"
                     aria-label="Excluir relatório"
                     title="Excluir relatório"
                     onClick={() => setConfirmar(true)}
                  >
                     <HiTrash aria-hidden />
                  </Button>
               )}
            </div>
         </div>

         {aviso}

         <div className={cn("min-h-60 flex-1", arquivo.data && "bg-slate-100")}>
            {arquivo.isLoading ? (
               <div
                  role="status"
                  className="h-full min-h-60 w-full animate-pulse bg-slate-200"
               >
                  <span className="sr-only">Carregando PDF…</span>
               </div>
            ) : (
               falha || (
                  // O anel de foco não alcança o visualizador do Chrome
                  // (`docs/ai/notes/ui-ux.md`).
                  <iframe
                     title={`Relatório ${relatorio.anv} ${relatorio.data}`}
                     src={`${arquivo.data}#navpanes=0&view=FitH`}
                     className="h-full w-full"
                  />
               )
            )}
         </div>

         <div className="flex shrink-0 flex-wrap items-end gap-x-5 gap-y-2.5 border-t border-slate-200 px-3.5 py-2.5">
            <dl className="flex gap-x-5">{dados}</dl>
            {observacao}
         </div>
         {confirmacao}
      </section>
   );
}
