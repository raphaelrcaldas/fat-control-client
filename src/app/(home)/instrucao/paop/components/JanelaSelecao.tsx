import { useRef, useState, type ReactNode } from "react";
import { HiSearch } from "react-icons/hi";

import { useToast } from "@/app/context/toast";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/spinner";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { nomeContem } from "@/utils/buscaNome";
import { useMarcacoes } from "../hooks/useMarcacoes";
import { EstadoPlanoAviso, type EstadoPlano } from "./EstadoPlanoAviso";

export interface ItemSelecao {
   id: number;
   /** Nome da caixa para o leitor de tela. */
   nome: string;
   /** Onde a busca procura. */
   termos: (string | null | undefined)[];
   /** Marcado sem poder sair. */
   travado?: boolean;
   conteudo: ReactNode;
}

export interface GrupoSelecao {
   titulo: string;
   itens: ItemSelecao[];
}

/**
 * Janela em que se marca o conjunto que passa a valer: os subprogramas do plano
 * ou os matriculados num deles. Montada só enquanto aberta.
 */
export function JanelaSelecao({
   titulo,
   descricao,
   size,
   busca: placeholder,
   nome,
   semItens,
   semResultado,
   consulta,
   grupos,
   marcaGrupo = false,
   noPlano,
   fixos,
   contagem,
   plano,
   salvar,
   salvo,
   falha,
   onClose,
}: {
   titulo: string;
   descricao: string;
   size?: "md" | "xl";
   busca: string;
   /** Do que é a lista, com artigo: "os tripulantes". */
   nome: string;
   semItens: string;
   semResultado: string;
   /** De onde vêm as opções. */
   consulta: {
      data?: unknown;
      isError: boolean;
      isFetching: boolean;
      refetch: () => unknown;
   };
   grupos: GrupoSelecao[];
   /** Cada grupo tem a sua caixa e diz quantos dos seus estão marcados. */
   marcaGrupo?: boolean;
   /** O conjunto gravado, como a tela o leu. */
   noPlano: number[];
   fixos?: number[];
   /** Depois do total no rodapé: "no plano", "matriculados". */
   contagem: (total: number) => string;
   plano: EstadoPlano;
   /** `atuais` é o conjunto sobre o qual a lista foi calculada. */
   salvar: (marcados: number[], atuais: number[]) => Promise<unknown>;
   salvo: string;
   falha: string;
   onClose: () => void;
}) {
   const { push } = useToast();
   const { marcados, alterado, alternar } = useMarcacoes(noPlano, fixos);
   const [busca, setBusca] = useState("");
   const [gravando, setGravando] = useState(false);
   const [descartando, setDescartando] = useState(false);
   // O segundo de dois cliques chega antes de o botão desabilitar.
   const enviando = useRef(false);
   const buscaRef = useRef<HTMLInputElement>(null);
   const { data, isError, isFetching, refetch } = consulta;
   const carregado = data !== undefined;
   const marcado = (id: number) => marcados.includes(id);
   const incluir = marcados.filter((id) => !noPlano.includes(id)).length;
   const tirar = noPlano.filter((id) => !marcado(id)).length;
   const visiveis = grupos
      .map((g) => ({
         ...g,
         vistos: g.itens.filter((i) => nomeContem(busca, ...i.termos)),
      }))
      .filter((g) => g.vistos.length > 0);

   const fechar = () => (alterado ? setDescartando(true) : onClose());

   async function gravar() {
      if (enviando.current) return;
      enviando.current = true;
      setGravando(true);
      try {
         await salvar(marcados, noPlano);
         push({ type: "success", message: salvo });
         onClose();
      } catch (err: unknown) {
         push({
            type: "error",
            message: err instanceof Error ? err.message : falha,
         });
         setGravando(false);
         enviando.current = false;
      }
   }

   return (
      <Dialog open onOpenChange={fechar} dismissible={!gravando}>
         <DialogContent
            size={size}
            // No celular, abriria o teclado por cima da lista.
            initialFocus={() => innerWidth < 768 || buscaRef.current}
         >
            <DialogHeader className="px-5 py-3.5">
               <DialogTitle className="sm:text-base">{titulo}</DialogTitle>
               <DialogDescription>{descricao}</DialogDescription>
            </DialogHeader>
            <div className="border-b border-slate-200 px-3.5 py-2.5">
               <Input
                  ref={buscaRef}
                  icon={HiSearch}
                  type="search"
                  aria-label={placeholder}
                  placeholder={placeholder}
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
               />
            </div>
            <DialogBody className="h-[55dvh] p-0">
               {isError && carregado && (
                  <StaleNotice
                     message="Lista desatualizada"
                     onRetry={refetch}
                     retrying={isFetching}
                     className="m-2"
                  />
               )}
               {!carregado ? (
                  isError ? (
                     <ErrorState
                        embedded
                        compact
                        title={`Não foi possível carregar ${nome}`}
                        onRetry={refetch}
                        retrying={isFetching}
                     />
                  ) : (
                     <div role="status">
                        <span className="sr-only">Carregando {nome}…</span>
                        <div aria-hidden className="divide-y divide-slate-100">
                           {Array.from({ length: 6 }, (_, i) => (
                              <div
                                 key={i}
                                 className="flex items-center gap-3 px-3.5 py-2"
                              >
                                 <Skeleton className="size-5 shrink-0" />
                                 <Skeleton className="h-4 flex-1" />
                              </div>
                           ))}
                        </div>
                     </div>
                  )
               ) : visiveis.length === 0 ? (
                  <p className="p-6 text-center text-xs text-slate-500">
                     {busca.trim() ? semResultado : semItens}
                  </p>
               ) : (
                  visiveis.map(({ titulo, itens, vistos }) => {
                     // A caixa do grupo vale para o que a busca mostra.
                     const todos = vistos.every((i) => marcado(i.id));
                     const livres = vistos.filter((i) => !i.travado);
                     const Cabecalho = marcaGrupo ? "label" : "div";
                     return (
                        <section key={titulo} aria-label={titulo}>
                           <Cabecalho className="flex min-h-[24px] items-center gap-3 border-y border-slate-200 bg-gray-50 px-3.5 py-2 text-xs font-semibold text-slate-700">
                              {marcaGrupo && (
                                 <Checkbox
                                    aria-label={`Marcar todos de ${titulo}`}
                                    checked={todos}
                                    indeterminate={
                                       !todos &&
                                       vistos.some((i) => marcado(i.id))
                                    }
                                    disabled={gravando || livres.length === 0}
                                    onCheckedChange={(v) =>
                                       livres
                                          .filter((i) => marcado(i.id) !== v)
                                          .forEach((i) => alternar(i.id))
                                    }
                                 />
                              )}
                              <span>
                                 {titulo}{" "}
                                 <span className="font-normal text-slate-600 tabular-nums">
                                    {marcaGrupo
                                       ? `${itens.filter((i) => marcado(i.id)).length} de ${itens.length}`
                                       : itens.length}
                                 </span>
                              </span>
                           </Cabecalho>
                           <ul className="divide-y divide-slate-100">
                              {vistos.map((i) => (
                                 <li key={i.id}>
                                    <label className="flex items-center gap-3 px-3.5 py-2 text-xs">
                                       <Checkbox
                                          aria-label={i.nome}
                                          checked={marcado(i.id)}
                                          disabled={gravando || i.travado}
                                          onCheckedChange={() => alternar(i.id)}
                                       />
                                       {i.conteudo}
                                    </label>
                                 </li>
                              ))}
                           </ul>
                        </section>
                     );
                  })
               )}
            </DialogBody>
            <DialogFooter className="items-center gap-2 max-md:*:flex-none">
               <div className="mr-auto min-w-0 max-md:flex-1!">
                  <p role="status" className="text-xs text-slate-600">
                     <b className="text-slate-900 tabular-nums">
                        {marcados.length}
                     </b>{" "}
                     {contagem(marcados.length)}
                     {incluir > 0 && ` · ${incluir} a incluir`}
                     {tirar > 0 && ` · ${tirar} a tirar`}
                  </p>
                  <EstadoPlanoAviso plano={plano} />
               </div>
               <Button
                  variant="outline"
                  size="sm"
                  disabled={gravando}
                  onClick={fechar}
               >
                  Cancelar
               </Button>
               <Button
                  size="sm"
                  disabled={
                     gravando || !alterado || !carregado || !plano.atualizado
                  }
                  aria-busy={gravando}
                  onClick={gravar}
               >
                  {gravando && <Spinner />}
                  {gravando ? "Salvando…" : "Salvar"}
               </Button>
            </DialogFooter>
            <ConfirmModal
               show={descartando}
               title="Descartar alterações?"
               description="O que você mudou será perdido."
               confirmButtonText="Descartar"
               cancelButtonText="Continuar editando"
               onClose={() => setDescartando(false)}
               onConfirm={onClose}
            />
         </DialogContent>
      </Dialog>
   );
}
