"use client";

import { useEffect, useRef, useState } from "react";
import { HiPencil, HiPlus, HiSearch, HiTrash } from "react-icons/hi";
import { cn } from "@/lib/utils";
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
import { useToast } from "@/app/context/toast";
import { EtiquetaChip } from "@/components/etiqueta/EtiquetaChip";
import {
   EtiquetaForm,
   type EtiquetaRascunho,
} from "@/components/etiqueta/EtiquetaForm";
import { corSugerida } from "@/components/etiqueta/paletaEtiquetas";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { nomeContem, normalizar } from "@/utils/buscaNome";

/** Etiqueta já gravada, de qualquer catálogo (ordem ou missão). */
export interface EtiquetaDoCatalogo {
   id: number;
   nome: string;
   cor: string;
   descricao?: string | null;
}

export interface EtiquetaDados {
   nome: string;
   cor: string;
   descricao: string | null;
}

type EtiquetaManagerProps = {
   onClose: () => void;
   labels: EtiquetaDoCatalogo[];
   /** Estado da consulta do catálogo: sem ele, "0 etiquetas" é mentira. */
   labelsLoading?: boolean;
   labelsError?: boolean;
   labelsFetching?: boolean;
   onRetry: () => void;
   podeCriar: boolean;
   podeEditar: boolean;
   podeExcluir: boolean;
   /** As gravações rejeitam na falha; a janela avisa. */
   criar: (dados: EtiquetaDados) => Promise<unknown>;
   atualizar: (id: number, dados: EtiquetaDados) => Promise<unknown>;
   excluir: (id: number) => Promise<unknown>;
   salvando: boolean;
   excluindo: boolean;
   onLabelDeleted?: (id: number) => void;
   /** Onde a etiqueta excluída deixa de aparecer. */
   avisoExclusao: string;
};

/** O que está aberto na lista: a criação, a edição de uma etiqueta ou nada. */
type Aberto = "nova" | EtiquetaDoCatalogo | null;

const FORM_VAZIO: EtiquetaRascunho = { nome: "", cor: "", descricao: "" };

const rascunhoDe = (etiqueta: EtiquetaDoCatalogo): EtiquetaRascunho => ({
   nome: etiqueta.nome,
   cor: etiqueta.cor,
   descricao: etiqueta.descricao || "",
});

const ACAO_LINHA =
   "focus-visible:ring-primary grid size-[28px] place-items-center rounded text-slate-500 transition-colors focus-visible:ring-2 focus-visible:outline-hidden disabled:opacity-40";

// Montado só enquanto aberto: o formulário morre ao fechar
export function EtiquetaManager({
   onClose,
   labels,
   labelsLoading = false,
   labelsError = false,
   labelsFetching = false,
   onRetry,
   podeCriar,
   podeEditar,
   podeExcluir,
   criar,
   atualizar,
   excluir,
   salvando: isSaving,
   excluindo,
   onLabelDeleted,
   avisoExclusao,
}: EtiquetaManagerProps) {
   const { push: pushToast } = useToast();

   const [aberto, setAberto] = useState<Aberto>(null);
   const [busca, setBusca] = useState("");
   const [deleting, setDeleting] = useState<EtiquetaDoCatalogo | null>(null);
   const [formData, setFormData] = useState(FORM_VAZIO);
   // Como o formulário abriu: diz se há o que descartar
   const [inicial, setInicial] = useState(FORM_VAZIO);
   const janelaRef = useRef<HTMLDivElement>(null);
   const nomeRef = useRef<HTMLInputElement>(null);
   const buscaRef = useRef<HTMLInputElement>(null);
   const listRef = useRef<HTMLUListElement>(null);
   const novaRef = useRef<HTMLButtonElement>(null);

   const isLoading = isSaving || excluindo;

   const criando = aberto === "nova";
   // Excluída por outra pessoa no meio da edição, ela segue aberta: o digitado
   // não some, e o salvar mostra a recusa da API
   const editing =
      aberto === null || aberto === "nova"
         ? null
         : (labels.find((l) => l.id === aberto.id) ?? aberto);
   const nome = formData.nome.trim();
   // O backend não recusa nome repetido; duas etiquetas iguais seriam
   // indistinguíveis no filtro e no documento. Acento não distingue, como na
   // busca
   // Só acusa o nome que mudou: repetidas de antes continuam editáveis.
   const nomeMudou = nome.toLowerCase() !== editing?.nome.trim().toLowerCase();
   const nomeDuplicado =
      nomeMudou &&
      labels.some(
         (l) =>
            l.id !== editing?.id &&
            normalizar(l.nome.trim()) === normalizar(nome)
      );
   const alterado =
      (criando || editing !== null) &&
      JSON.stringify(formData) !== JSON.stringify(inicial);
   const podeSalvar =
      !!nome && !nomeDuplicado && !isLoading && (!editing || alterado);
   // O que fazer se a pessoa aceitar descartar: fechar ou abrir outra
   const [descarte, setDescarte] = useState<{
      alvo?: EtiquetaDoCatalogo | "nova";
   } | null>(null);
   // A etiqueta em edição fica na lista mesmo fora da busca: escondê-la
   // esconderia o que foi digitado
   const achadas = labels.filter((l) => nomeContem(busca, l.nome, l.descricao));
   const visiveis = labels.filter(
      (l) => l.id === editing?.id || achadas.includes(l)
   );
   if (editing && !visiveis.some((l) => l.id === editing.id))
      visiveis.unshift(editing);
   const semResultado = labels.length > 0 && achadas.length === 0;
   const semCatalogo = labels.length === 0 && (labelsLoading || labelsError);
   const fechar = () => (alterado ? setDescarte({}) : onClose());

   const abrir = (alvo: EtiquetaDoCatalogo | "nova") => {
      const rascunho =
         alvo === "nova"
            ? { ...FORM_VAZIO, cor: corSugerida(labels) }
            : rascunhoDe(alvo);
      setInicial(rascunho);
      // Busca sem resultado: o texto digitado já é o nome da nova
      setFormData(
         alvo === "nova" && semResultado
            ? { ...rascunho, nome: busca.trim().toUpperCase().slice(0, 100) }
            : rascunho
      );
      setAberto(alvo);
   };
   const pedirAbrir = (alvo: EtiquetaDoCatalogo | "nova") =>
      alterado ? setDescarte({ alvo }) : abrir(alvo);

   // O formulário fechado leva o foco junto: ele volta a quem o abriu. Só depois
   // do envio, que deixa esses botões desabilitados
   const focoAoFechar = useRef<Aberto>(null);
   const fecharForm = () => {
      focoAoFechar.current = aberto;
      setAberto(null);
   };
   useEffect(() => {
      const origem = focoAoFechar.current;
      if (aberto !== null || origem === null || isSaving) return;
      focoAoFechar.current = null;
      const linha = listRef.current?.querySelector<HTMLElement>(
         `[data-etiqueta="${origem === "nova" ? origem : origem.id}"] button`
      );
      (linha ?? novaRef.current ?? buscaRef.current)?.focus();
   }, [aberto, isSaving]);

   const handleSave = async () => {
      if (!podeSalvar) return;
      const data = {
         nome,
         cor: formData.cor,
         // Opcional em branco viaja como null, nunca ""
         descricao: formData.descricao.trim() || null,
      };

      try {
         if (editing) {
            await atualizar(editing.id, data);
         } else {
            await criar(data);
            // Com a busca ligada, a recém-criada poderia ficar escondida
            setBusca("");
         }
         pushToast({
            type: "success",
            title: "Sucesso",
            message: editing ? "Etiqueta atualizada" : "Etiqueta criada",
         });
         fecharForm();
      } catch (error) {
         console.error("Erro ao salvar etiqueta:", error);
         pushToast({
            type: "error",
            title: "Erro",
            message:
               error instanceof Error
                  ? error.message
                  : "Erro ao salvar etiqueta. Tente novamente.",
         });
      }
   };

   // A linha excluída some com o botão que abriu a pergunta: o foco vai à
   // vizinha, ou à barra do topo quando não sobra nenhuma
   const vizinhaRef = useRef<number>(undefined);
   const excluiuRef = useRef(false);
   const focoAposExcluir = () => {
      if (!excluiuRef.current) return true;
      excluiuRef.current = false;
      // Com formulário aberto, o primeiro botão da vizinha pode ser o Cancelar
      return (
         nomeRef.current ??
         listRef.current?.querySelector<HTMLElement>(
            `[data-etiqueta="${vizinhaRef.current}"] button:enabled`
         ) ??
         novaRef.current ??
         buscaRef.current ??
         true
      );
   };

   const handleConfirmDelete = async () => {
      if (!deleting) return;
      const id = deleting.id;
      const posicao = visiveis.findIndex((l) => l.id === id);

      try {
         await excluir(id);
         vizinhaRef.current = (visiveis[posicao + 1] ?? visiveis[posicao - 1])
            ?.id;
         excluiuRef.current = true;
         onLabelDeleted?.(id);
         pushToast({
            type: "success",
            title: "Sucesso",
            message: "Etiqueta excluída",
         });
      } catch (error) {
         console.error("Erro ao excluir etiqueta:", error);
         pushToast({
            type: "error",
            title: "Erro",
            message:
               error instanceof Error
                  ? error.message
                  : "Erro ao excluir etiqueta. Tente novamente.",
         });
      } finally {
         setDeleting(null);
      }
   };

   const formulario = (
      <EtiquetaForm
         nova={criando}
         valor={formData}
         onChange={setFormData}
         nomeDuplicado={nomeDuplicado}
         podeSalvar={podeSalvar}
         salvando={isSaving}
         onSalvar={handleSave}
         onCancelar={fecharForm}
         nomeRef={nomeRef}
      />
   );

   return (
      <Dialog
         open
         onOpenChange={fechar}
         dismissible={!isLoading}
         closeOnOutsideClick={!alterado}
      >
         {/* Foco na janela, e não na busca: no celular o teclado cobriria a
             lista. Altura fixa: buscar e abrir o formulário não mexem nela */}
         <DialogContent
            ref={janelaRef}
            size="xl"
            className="h-[85dvh] md:h-[640px]"
            initialFocus={janelaRef}
         >
            <DialogHeader className="px-5 py-3.5">
               <DialogTitle className="sm:text-base">
                  Gerenciar etiquetas
               </DialogTitle>
            </DialogHeader>
            <div className="border-border flex items-center gap-2 border-b px-5 py-3">
               <div className="min-w-0 flex-1">
                  <Input
                     ref={buscaRef}
                     type="search"
                     icon={HiSearch}
                     aria-label="Buscar etiqueta"
                     placeholder="Buscar etiqueta"
                     value={busca}
                     onChange={(e) => setBusca(e.target.value)}
                     // O primeiro Esc limpa a busca; o seguinte fecha a janela
                     onKeyDown={(e) => {
                        if (e.key !== "Escape" || !busca) return;
                        e.preventDefault();
                        e.stopPropagation();
                        setBusca("");
                     }}
                  />
               </div>
               {podeCriar && (
                  <Button
                     ref={novaRef}
                     size="sm"
                     // Recebe o foco quando o formulário fecha, e a recarga pode
                     // desabilitá-lo em seguida: assim o foco não se perde
                     focusableWhenDisabled
                     className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
                     // Sem a lista não dá para acusar nome repetido
                     disabled={criando || isSaving || semCatalogo}
                     onClick={() => pedirAbrir("nova")}
                  >
                     <HiPlus />
                     Nova etiqueta
                  </Button>
               )}
            </div>
            {labelsError && !semCatalogo && (
               <div className="px-5 py-3">
                  <StaleNotice onRetry={onRetry} retrying={labelsFetching} />
               </div>
            )}
            <DialogBody className="p-0">
               {criando && formulario}
               {labelsLoading ? (
                  <div role="status">
                     <span className="sr-only">Carregando etiquetas…</span>
                     <ul
                        aria-hidden
                        className="animate-pulse divide-y divide-slate-200"
                     >
                        {[0, 1, 2, 3, 4].map((i) => (
                           <li
                              key={i}
                              className="flex h-[45px] items-center gap-3 px-5"
                           >
                              <div className="h-[24px] w-24 rounded-full bg-slate-200 sm:mr-[94px]" />
                              <div className="hidden h-3 w-44 rounded bg-slate-100 sm:block" />
                           </li>
                        ))}
                     </ul>
                  </div>
               ) : semCatalogo ? (
                  <ErrorState
                     embedded
                     compact
                     title="Não foi possível carregar as etiquetas"
                     onRetry={onRetry}
                     retrying={labelsFetching}
                  />
               ) : (
                  <>
                     {visiveis.length > 0 && (
                        <ul ref={listRef} className="divide-y divide-slate-200">
                           {visiveis.map((label) => (
                              <li key={label.id} data-etiqueta={label.id}>
                                 {label.id === editing?.id ? (
                                    formulario
                                 ) : (
                                    <div className="flex items-center gap-3 px-5 py-2 hover:bg-slate-50">
                                       <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                                          <div className="flex min-w-0 sm:w-[190px] sm:shrink-0">
                                             {/* Sem a descrição (já ao lado), a
                                                 dica do chip mostra o nome */}
                                             <EtiquetaChip
                                                etiqueta={{
                                                   ...label,
                                                   descricao: null,
                                                }}
                                             />
                                          </div>
                                          {label.descricao && (
                                             <p
                                                className="min-w-0 truncate text-xs text-slate-600"
                                                title={label.descricao}
                                             >
                                                {label.descricao}
                                             </p>
                                          )}
                                       </div>
                                       <div className="flex shrink-0 gap-1">
                                          {podeEditar && (
                                             <button
                                                type="button"
                                                onClick={() =>
                                                   pedirAbrir(label)
                                                }
                                                disabled={isSaving}
                                                className={cn(
                                                   ACAO_LINHA,
                                                   "hover:bg-slate-200 hover:text-slate-900"
                                                )}
                                                title="Editar"
                                                aria-label={`Editar etiqueta ${label.nome}`}
                                             >
                                                <HiPencil className="size-4" />
                                             </button>
                                          )}
                                          {podeExcluir && (
                                             <button
                                                type="button"
                                                onClick={() =>
                                                   setDeleting(label)
                                                }
                                                disabled={isSaving}
                                                className={cn(
                                                   ACAO_LINHA,
                                                   "hover:bg-red-50 hover:text-red-700"
                                                )}
                                                title="Excluir"
                                                aria-label={`Excluir etiqueta ${label.nome}`}
                                             >
                                                <HiTrash className="size-4" />
                                             </button>
                                          )}
                                       </div>
                                    </div>
                                 )}
                              </li>
                           ))}
                        </ul>
                     )}
                     {(semResultado || (visiveis.length === 0 && !criando)) && (
                        <div className="space-y-3 px-5 py-12 text-center text-xs text-slate-600">
                           <p role="status" className="wrap-anywhere">
                              {semResultado
                                 ? `Nenhuma etiqueta com “${busca.trim()}”.`
                                 : "Nenhuma etiqueta cadastrada."}
                           </p>
                           {podeCriar && !criando && (
                              <Button
                                 variant="outline"
                                 size="xs"
                                 className="max-w-full"
                                 disabled={isSaving}
                                 onClick={() => pedirAbrir("nova")}
                              >
                                 <HiPlus />
                                 <span className="truncate">
                                    {semResultado
                                       ? `Criar ${busca.trim().toUpperCase()}`
                                       : "Criar a primeira"}
                                 </span>
                              </Button>
                           )}
                        </div>
                     )}
                  </>
               )}
            </DialogBody>
            <DialogFooter className="items-center max-md:*:flex-none">
               {!semCatalogo && (
                  <span className="mr-auto text-xs text-slate-600 tabular-nums">
                     {labels.length}{" "}
                     {labels.length === 1 ? "etiqueta" : "etiquetas"}
                  </span>
               )}
               <Button
                  variant="outline"
                  size="sm"
                  disabled={isLoading}
                  onClick={fechar}
               >
                  Fechar
               </Button>
            </DialogFooter>

            <ConfirmModal
               show={deleting !== null}
               onClose={() => setDeleting(null)}
               onConfirm={handleConfirmDelete}
               title="Excluir etiqueta"
               confirmButtonText="Sim, excluir"
               isLoading={excluindo}
               finalFocus={focoAposExcluir}
               description={
                  <>
                     {deleting && (
                        <span className="mb-3 flex">
                           <EtiquetaChip etiqueta={deleting} />
                        </span>
                     )}
                     {avisoExclusao}
                  </>
               }
            />
            <ConfirmModal
               show={descarte !== null}
               title="Descartar alterações?"
               description={
                  editing
                     ? "O que você mudou será perdido."
                     : "O que você preencheu será perdido."
               }
               onClose={() => setDescarte(null)}
               onConfirm={() => {
                  if (!descarte?.alvo) return onClose();
                  abrir(descarte.alvo);
                  setDescarte(null);
               }}
               finalFocus={nomeRef}
               confirmButtonText="Descartar"
               cancelButtonText="Continuar editando"
            />
         </DialogContent>
      </Dialog>
   );
}
