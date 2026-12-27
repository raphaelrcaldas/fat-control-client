"use client";

import { useRef, useState } from "react";
import { HiOutlinePencil } from "react-icons/hi";
import { useToast } from "@/app/context/toast";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/spinner";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { getFuncColors } from "@/constants/tripulantes/funcoes";
import {
   useFuncoes,
   useFuncoesCatalogo,
   useSetFuncoesOrg,
} from "@/hooks/queries";
import { cn } from "@/lib/utils";

/**
 * Funções que a unidade opera.
 *
 * O catálogo (código, rótulo, cor, posições a bordo) é de sistema; aqui a
 * unidade marca o que opera e, se quiser, dá outro nome à função. É esse
 * conjunto que o cadastro de tripulante, a escala e os quadrinhos oferecem —
 * e que o backend valida na escrita.
 *
 * Trocar de organização tem de remontar o componente (`key`): o que não foi
 * salvo é de uma unidade só.
 */
export function FuncoesSection() {
   const { push } = useToast();
   const {
      data: catalogo,
      isError: catalogoErro,
      isFetching: fetchingCatalogo,
      refetch: refetchCatalogo,
   } = useFuncoesCatalogo(false);
   const {
      funcoes: operadas,
      isLoading: loadingOperadas,
      isError: operadasErro,
      refetch: refetchOperadas,
   } = useFuncoes();
   const salvar = useSetFuncoesOrg();

   // Só o que o admin mexeu; o resto acompanha o servidor, e uma releitura no
   // meio da edição não desfaz as marcas.
   const [marcas, setMarcas] = useState<Record<string, boolean>>({});
   const [nomes, setNomes] = useState<Record<string, string>>({});
   const [renomeando, setRenomeando] = useState<string | null>(null);
   const secaoRef = useRef<HTMLElement>(null);
   const gravando = useRef(false);

   // Falha sem dado: sem o catálogo a lista some, e sem as operadas o form
   // parte de "nenhuma marcada" — salvar assim apagaria as funções da unidade.
   const bloqueado = (catalogoErro && !catalogo) || operadasErro;
   const carregando = !catalogo || loadingOperadas;
   const tentarDeNovo = () => {
      if (catalogoErro) refetchCatalogo();
      if (operadasErro) refetchOperadas();
   };

   const linhas = (catalogo ?? []).map((func) => {
      const operada = operadas.find((f) => f.cod === func.cod);
      const nomeOperado = operada?.nome.trim() ?? "";
      const gravado = nomeOperado === func.nome ? "" : nomeOperado;
      const marcada = marcas[func.cod] ?? !!operada;
      const nome = nomes[func.cod] ?? gravado;
      const custom = nome.trim() === func.nome ? "" : nome.trim();
      return {
         func,
         marcada,
         nome,
         custom,
         mudou: marcada !== !!operada || (marcada && custom !== gravado),
      };
   });
   const alterado = !bloqueado && !carregando && linhas.some((l) => l.mudou);

   /** A barra some: sem isto o foco cairia no `body`. */
   function descartar() {
      secaoRef.current?.focus({ preventScroll: true });
      setMarcas({});
      setNomes({});
      setRenomeando(null);
   }

   async function handleSalvar() {
      if (gravando.current) return;
      gravando.current = true;
      try {
         // A ordem do catálogo é a canônica; a unidade só escolhe o conjunto.
         await salvar.mutateAsync(
            linhas
               .filter((l) => l.marcada)
               .map(({ func, custom }, i) => ({
                  cod: func.cod,
                  nome_custom: custom || null,
                  ordem: i + 1,
               }))
         );
         push({ type: "success", message: "Funções da unidade atualizadas" });
         descartar();
      } catch (err) {
         push({
            type: "error",
            message:
               err instanceof Error
                  ? err.message
                  : "Erro ao salvar as funções da unidade",
         });
      } finally {
         gravando.current = false;
      }
   }

   return (
      <section
         ref={secaoRef}
         tabIndex={-1}
         aria-labelledby="funcoes-titulo"
         className="overflow-clip rounded border border-slate-200 bg-white shadow-sm outline-none"
      >
         <div className="border-b border-slate-200 px-3.5 py-3">
            <h2
               id="funcoes-titulo"
               className="text-sm font-semibold text-slate-900"
            >
               Funções operadas
            </h2>
            <p className="text-xs text-slate-500">
               Valem no cadastro de tripulante, na escala e nos quadrinhos.
               Função com tripulante ativo não pode ser desmarcada.
            </p>
         </div>

         {(catalogoErro || operadasErro) && !bloqueado && (
            <StaleNotice
               className="m-2"
               message="Não foi possível atualizar as funções"
               onRetry={tentarDeNovo}
               retrying={fetchingCatalogo}
            />
         )}

         {bloqueado ? (
            <ErrorState
               embedded
               compact
               title="Não foi possível carregar as funções da unidade"
               onRetry={tentarDeNovo}
               retrying={fetchingCatalogo}
            />
         ) : carregando ? (
            <div role="status">
               <span className="sr-only">Carregando funções…</span>
               <ul aria-hidden className="divide-y divide-slate-100">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                     <li key={i} className="flex gap-2.5 px-3.5 py-2.5">
                        <Skeleton className="size-5" />
                        <Skeleton className="h-5 w-9" />
                        <Skeleton className="h-5 w-48" />
                     </li>
                  ))}
               </ul>
            </div>
         ) : (
            <fieldset disabled={salvar.isPending} className="min-w-0">
               <ul className="divide-y divide-slate-100">
                  {linhas.map(({ func, marcada, nome, custom }) => (
                     <li
                        key={func.cod}
                        className="flex min-h-10 flex-wrap items-center gap-x-2.5 gap-y-1.5 px-3.5 py-1.5"
                     >
                        <Checkbox
                           id={`func-${func.cod}`}
                           checked={marcada}
                           onCheckedChange={(valor) => {
                              setMarcas((m) => ({ ...m, [func.cod]: valor }));
                              setRenomeando(null);
                           }}
                        />
                        <label
                           htmlFor={`func-${func.cod}`}
                           className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-xs"
                        >
                           <span
                              className={cn(
                                 "w-9 shrink-0 rounded py-0.5 text-center font-mono font-bold uppercase",
                                 getFuncColors(func.cor).badge
                              )}
                           >
                              {func.cod}
                           </span>
                           <span className="min-w-0 sm:flex sm:items-baseline sm:gap-2">
                              <span
                                 className={cn(
                                    "block truncate font-semibold",
                                    marcada
                                       ? "text-slate-900"
                                       : "text-slate-500"
                                 )}
                                 title={custom || func.nome}
                              >
                                 {custom || func.nome}
                              </span>
                              <span className="block text-slate-500">
                                 {custom && `${func.nome} no catálogo · `}
                                 {func.posicoes.map((p) => p.cod).join(" · ") ||
                                    "sem posição a bordo"}
                              </span>
                           </span>
                        </label>

                        {!marcada ? null : renomeando === func.cod ? (
                           <div
                              // No celular o campo ganha a linha inteira.
                              className="flex w-full items-center justify-end gap-2 sm:w-auto"
                              // Sair do campo não o fecha: a linha encolheria
                              // antes do clique, que cairia fora do alvo.
                              onKeyDown={(e) => {
                                 const confirma =
                                    e.key === "Enter" &&
                                    e.target instanceof HTMLInputElement;
                                 if (!confirma && e.key !== "Escape") return;
                                 e.preventDefault();
                                 setRenomeando(null);
                                 requestAnimationFrame(() =>
                                    document
                                       .getElementById(`renomear-${func.cod}`)
                                       ?.focus()
                                 );
                              }}
                           >
                              {custom && (
                                 <Button
                                    variant="ghost"
                                    size="xs"
                                    className="order-2 h-7 px-2 sm:order-none"
                                    onClick={() => {
                                       setNomes((n) => ({
                                          ...n,
                                          [func.cod]: "",
                                       }));
                                       secaoRef.current
                                          ?.querySelector<HTMLInputElement>(
                                             "input[type=text]"
                                          )
                                          ?.focus();
                                    }}
                                 >
                                    Usar o do catálogo
                                 </Button>
                              )}
                              <Input
                                 type="text"
                                 autoFocus
                                 aria-label={`Nome de ${func.nome} nesta unidade`}
                                 placeholder={func.nome}
                                 maxLength={40}
                                 className="min-w-0 flex-1 py-1 sm:w-52 sm:flex-none"
                                 value={nome}
                                 onChange={(e) =>
                                    setNomes((n) => ({
                                       ...n,
                                       [func.cod]: e.target.value,
                                    }))
                                 }
                              />
                           </div>
                        ) : (
                           <Button
                              id={`renomear-${func.cod}`}
                              variant="ghost"
                              size="xs"
                              className="h-7 max-sm:w-8 max-sm:px-0"
                              aria-label={`Renomear ${custom || func.nome}`}
                              onClick={() => setRenomeando(func.cod)}
                           >
                              <HiOutlinePencil aria-hidden />
                              <span className="max-sm:hidden">Renomear</span>
                           </Button>
                        )}
                     </li>
                  ))}
               </ul>
            </fieldset>
         )}

         {alterado && (
            <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-3.5 py-2.5">
               <p role="status" className="mr-auto text-xs text-slate-700">
                  Alterações não salvas
               </p>
               <Button
                  variant="outline"
                  size="sm"
                  disabled={salvar.isPending}
                  onClick={descartar}
               >
                  Descartar
               </Button>
               <Button
                  size="sm"
                  disabled={salvar.isPending}
                  aria-busy={salvar.isPending}
                  onClick={handleSalvar}
               >
                  {salvar.isPending && <Spinner />}
                  {salvar.isPending ? "Salvando…" : "Salvar"}
               </Button>
            </div>
         )}
      </section>
   );
}
