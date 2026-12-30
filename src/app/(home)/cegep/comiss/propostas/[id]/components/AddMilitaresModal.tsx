"use client";

import { useRef, useState } from "react";
import clsx from "clsx";
import { FaCheckCircle, FaRegCircle } from "react-icons/fa";
import { IoMdSearch } from "react-icons/io";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { StaleNotice } from "@/components/ui/StaleNotice";
import useDebouncedValue from "@/hooks/useDebouncedValue";
import { useUserSearch } from "@/hooks/queries";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import type { UserPublic } from "services/routes/users";

const MIN_CHARS = 2;

interface AddMilitaresModalProps {
   show: boolean;
   onClose: () => void;
   /** Militares já presentes no cenário ativo. */
   selecionadosIds: Set<number>;
   /** Alterna o militar no cenário; o modal permanece aberto. */
   onToggle: (user: UserPublic, selecionado: boolean) => void;
   /**
    * Militares cuja remuneração está sendo buscada. Entrar no cenário é
    * assíncrono (a linha nasce com o valor real do militar), então cada item
    * precisa mostrar que a ação está em curso.
    */
   buscandoRemunIds: ReadonlySet<number>;
   /** Militares com comissionamento aberto — avisa, não bloqueia. */
   conflitosIds: Set<number>;
   /**
    * A lista de comissionamentos abertos falhou: sem ela o aviso "Comiss.
    * aberto" some em silêncio, e a ausência não pode passar por "sem conflito".
    */
   conflitosIndisponiveis?: boolean;
   cenarioNome: string;
}

/**
 * Busca e alterna militares no cenário. Diferente do `SearchUser` comum, aqui
 * o modal fica aberto: montar um cenário é adicionar vários de uma vez.
 */
export function AddMilitaresModal({
   show,
   onClose,
   selecionadosIds,
   onToggle,
   buscandoRemunIds,
   conflitosIds,
   conflitosIndisponiveis = false,
   cenarioNome,
}: AddMilitaresModalProps) {
   const [query, setQuery] = useState("");
   const searchInputRef = useRef<HTMLInputElement>(null);
   const debounced = useDebouncedValue(query, 350);
   const term = debounced.trim();
   const hasQuery = term.length >= MIN_CHARS;

   // A busca lê GET /users/, que exige `users.view`
   const { hasPerm } = usePermBased();
   const podeBuscar = hasPerm("users", "view");
   const { data, isFetching, isError, refetch } = useUserSearch(
      podeBuscar ? term : ""
   );
   const users = data?.items ?? [];
   const loading = isFetching && hasQuery;
   // A busca traz só os primeiros: quando há mais, a tela diz.
   const total = data?.total ?? users.length;

   function fechar() {
      setQuery("");
      onClose();
   }

   return (
      <Dialog open={show} onOpenChange={fechar}>
         <DialogContent initialFocus={searchInputRef}>
            <DialogHeader>
               <DialogTitle>Adicionar militares</DialogTitle>
               <DialogDescription>{cenarioNome}</DialogDescription>
            </DialogHeader>
            <DialogBody className="space-y-2 max-md:p-4">
               <div className="relative">
                  <Input
                     ref={searchInputRef}
                     icon={IoMdSearch}
                     aria-label="Buscar militar pelo nome"
                     placeholder="Digite o nome do militar"
                     value={query}
                     onChange={(e) => setQuery(e.target.value)}
                     autoComplete="off"
                  />
                  {loading && (
                     <Spinner className="text-primary absolute top-1/2 right-3 -mt-2" />
                  )}
               </div>

               {/* Atualização que falhou com o resultado do termo em mãos */}
               {hasQuery && isError && data && (
                  <StaleNotice
                     message="Não foi possível atualizar a busca"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               )}

               {!podeBuscar ? (
                  <Aviso>Seu perfil não permite buscar militares</Aviso>
               ) : !hasQuery ? (
                  <Aviso>Digite ao menos {MIN_CHARS} letras</Aviso>
               ) : isError && !data ? (
                  <Aviso erro>Erro ao buscar militares. Tente novamente.</Aviso>
               ) : loading && users.length === 0 ? (
                  <ResultadosSkeleton />
               ) : users.length === 0 ? (
                  <Aviso>Nenhum militar encontrado com esse nome</Aviso>
               ) : (
                  <div
                     className={clsx(
                        "space-y-2 transition-opacity duration-200",
                        isFetching && "opacity-50"
                     )}
                  >
                     <p role="status" className="text-xs text-slate-500">
                        {total > users.length
                           ? `Mostrando ${users.length} de ${total} militares. Refine a busca para ver os demais.`
                           : users.length === 1
                             ? "1 militar encontrado"
                             : `${users.length} militares encontrados`}
                     </p>
                     <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto border-y border-slate-100">
                        {users.map((user) => {
                           const selecionado = selecionadosIds.has(user.id);
                           const buscando = buscandoRemunIds.has(user.id);
                           return (
                              <li key={user.id}>
                                 <button
                                    type="button"
                                    aria-pressed={selecionado}
                                    aria-busy={buscando}
                                    // Só o item em voo espera, e sem `disabled`,
                                    // que jogaria o foco no body.
                                    aria-disabled={buscando}
                                    onClick={() => {
                                       if (buscando) return;
                                       onToggle(user, !selecionado);
                                    }}
                                    className={clsx(
                                       "focus-visible:ring-primary flex w-full items-center gap-3 px-1 py-2.5 text-left transition-colors ring-inset hover:bg-slate-50 focus:outline-none focus-visible:ring-2",
                                       buscando && "cursor-wait"
                                    )}
                                 >
                                    {buscando ? (
                                       <>
                                          <Spinner className="text-primary" />
                                          <span className="sr-only">
                                             Buscando remuneração
                                          </span>
                                       </>
                                    ) : selecionado ? (
                                       <FaCheckCircle
                                          aria-hidden
                                          className="text-primary-600 size-4 shrink-0"
                                       />
                                    ) : (
                                       <FaRegCircle
                                          aria-hidden
                                          className="size-4 shrink-0 text-slate-300"
                                       />
                                    )}
                                    <span className="flex-1 text-xs font-medium text-slate-700 uppercase">
                                       {user.p_g} {user.quadro} {user.esp}{" "}
                                       {user.nome_guerra}
                                    </span>
                                    {conflitosIds.has(user.id) && (
                                       <span
                                          title="Já possui comissionamento aberto"
                                          className="shrink-0 text-xs font-medium text-amber-700"
                                       >
                                          Comiss. aberto
                                       </span>
                                    )}
                                 </button>
                              </li>
                           );
                        })}
                     </ul>
                  </div>
               )}

               {conflitosIndisponiveis && (
                  <p role="status" className="text-xs text-red-700">
                     Não foi possível verificar os comissionamentos abertos: o
                     aviso &ldquo;Comiss. aberto&rdquo; pode estar incompleto.
                  </p>
               )}

               <p className="text-xs text-slate-500">
                  {selecionadosIds.size} militar
                  {selecionadosIds.size !== 1 ? "es" : ""} em {cenarioNome}. As
                  linhas nascem com a remuneração cadastrada do militar — ajuste
                  valores e exercícios clicando na linha da tabela.
               </p>
            </DialogBody>
         </DialogContent>
      </Dialog>
   );
}

// Larguras fixas para variar as linhas sem flicker/hydration mismatch.
const SKELETON_WIDTHS = ["w-48", "w-40", "w-56", "w-44", "w-52", "w-36"];

function ResultadosSkeleton() {
   return (
      <div role="status">
         <span className="sr-only">Buscando militares…</span>
         <div aria-hidden className="space-y-2">
            <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
            <ul className="divide-y divide-slate-100 border-y border-slate-100">
               {SKELETON_WIDTHS.map((w, i) => (
                  <li key={i} className="flex items-center gap-3 px-1 py-2.5">
                     <div className="size-4 shrink-0 animate-pulse rounded-full bg-slate-200" />
                     <div
                        className={clsx(
                           "h-4 animate-pulse rounded bg-slate-200",
                           w
                        )}
                     />
                  </li>
               ))}
            </ul>
         </div>
      </div>
   );
}

function Aviso({
   erro,
   children,
}: {
   erro?: boolean;
   children: React.ReactNode;
}) {
   return (
      <p
         className={clsx(
            "py-3 text-center text-xs",
            erro ? "text-red-700" : "text-slate-500"
         )}
      >
         {children}
      </p>
   );
}
