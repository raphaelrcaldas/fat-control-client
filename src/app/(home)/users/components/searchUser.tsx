import {
   Modal,
   ModalHeader,
   ModalBody,
   TextInput,
   Spinner,
} from "flowbite-react";
import { useMemo, useRef, useState } from "react";
import { FaCheckCircle, FaSearch } from "react-icons/fa";
import { IoMdSearch } from "react-icons/io";
import { HiOutlineUserGroup, HiExclamationCircle } from "react-icons/hi";
import useDebouncedValue from "@/hooks/useDebouncedValue";
import { useUserSearch } from "@/hooks/queries";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import type { UserPublic } from "services/routes/users";
import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { StaleNotice } from "@/components/ui/StaleNotice";

const MIN_CHARS = 2;

export function SearchUser({
   show,
   setShow,
   setUser,
   userIdsIgnr,
   manterAberto = false,
   salvando = false,
}: {
   show: boolean;
   setShow: (show: boolean) => void;
   setUser: (user: UserPublic) => void;
   userIdsIgnr?: number[];
   /** Quem chama fecha a janela, depois que o servidor aceitar a escolha. */
   manterAberto?: boolean;
   /** Escolha sendo gravada: a janela não fecha nem aceita outra. */
   salvando?: boolean;
}) {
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

   // Disponíveis primeiro, já cadastrados ao fim.
   const users = useMemo(() => {
      const items = data?.items ?? [];
      if (!userIdsIgnr?.length) return items;
      const ignr = new Set(userIdsIgnr);
      return [
         ...items.filter((u) => !ignr.has(u.id)),
         ...items.filter((u) => ignr.has(u.id)),
      ];
   }, [data, userIdsIgnr]);

   const loading = isFetching && hasQuery;

   // Fechada por quem chama, sem passar por `onClose`
   if (!show && query) setQuery("");

   function onClose() {
      if (salvando) return;
      setQuery("");
      setShow(false);
   }

   function onSetUser(user: UserPublic) {
      if (salvando) return;
      setUser(user);
      if (!manterAberto) onClose();
   }

   return (
      <Modal
         size="md"
         show={show}
         onClose={onClose}
         dismissible={!salvando}
         initialFocus={searchInputRef}
      >
         <ModalHeader>
            <span className="block text-base sm:text-lg">Buscar Militar</span>
         </ModalHeader>
         <ModalBody>
            <div className="space-y-3">
               {/* Campo de busca — busca automática conforme digita */}
               <div className="relative">
                  <TextInput
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                     ref={searchInputRef}
                     icon={IoMdSearch}
                     placeholder="Digite o nome do militar"
                     value={query}
                     onChange={(e) => setQuery(e.target.value)}
                     onKeyDown={(e) => {
                        if (
                           e.key.length === 1 &&
                           !e.key.match(/[a-zA-ZÀ-ÿ\s]/)
                        ) {
                           e.preventDefault();
                        }
                     }}
                     autoComplete="off"
                  />
                  {(loading || salvando) && (
                     <div className="absolute inset-y-0 right-3 flex items-center">
                        <Spinner size="sm" color="primary" />
                     </div>
                  )}
               </div>

               {/* Atualização que falhou com o resultado do termo em mãos. Termo
                   novo que falha não traz o anterior: o placeholder só vale
                   enquanto a busca está em voo */}
               {hasQuery && isError && data && (
                  <StaleNotice
                     message="Não foi possível atualizar a busca"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               )}

               {/* Painel de resultados */}
               <div className="h-70 overflow-y-auto rounded border border-slate-200 bg-slate-50">
                  {!podeBuscar ? (
                     <EmptyState
                        icon={
                           <HiExclamationCircle className="size-10 opacity-25" />
                        }
                        text="Seu perfil não permite buscar militares"
                     />
                  ) : !hasQuery ? (
                     <EmptyState
                        icon={<FaSearch className="size-10 opacity-25" />}
                        text={`Digite ao menos ${MIN_CHARS} letras para buscar`}
                     />
                  ) : isError && !data ? (
                     <EmptyState
                        icon={
                           <HiExclamationCircle className="size-10 text-red-400" />
                        }
                        text="Erro ao buscar militares. Tente novamente."
                     />
                  ) : loading && users.length === 0 ? (
                     <SearchUserSkeleton />
                  ) : users.length === 0 ? (
                     <EmptyState
                        icon={
                           <HiExclamationCircle className="size-10 opacity-25" />
                        }
                        text="Nenhum militar encontrado com esse nome"
                     />
                  ) : (
                     <div
                        className={`transition-opacity duration-200 ${
                           isFetching || salvando ? "opacity-50" : "opacity-100"
                        }`}
                     >
                        <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-500">
                           <HiOutlineUserGroup className="size-4" />
                           <span>
                              {users.length} militar
                              {users.length !== 1 ? "es" : ""} encontrado
                              {users.length !== 1 ? "s" : ""}
                           </span>
                        </div>
                        <ul className="divide-y divide-slate-100">
                           {users.map((user) => {
                              const disabled = userIdsIgnr?.includes(user.id);
                              return (
                                 <li key={user.id}>
                                    <button
                                       type="button"
                                       disabled={disabled}
                                       onClick={() => onSetUser(user)}
                                       className="group enabled:hover:bg-primary-50 flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                       <FaCheckCircle
                                          className={`size-4 shrink-0 ${
                                             disabled
                                                ? "text-slate-300"
                                                : "text-primary-500 group-hover:text-primary-700"
                                          }`}
                                       />
                                       <span className="group-hover:text-primary-900 flex-1 text-xs font-medium text-slate-700 uppercase">
                                          {user.posto.short} {user.quadro}{" "}
                                          {user.esp} {user.nome_guerra}
                                       </span>
                                       {disabled && (
                                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-500">
                                             Já cadastrado
                                          </span>
                                       )}
                                    </button>
                                 </li>
                              );
                           })}
                        </ul>
                     </div>
                  )}
               </div>
            </div>
         </ModalBody>
      </Modal>
   );
}

// Larguras fixas para variar as linhas sem flicker/hydration mismatch.
const SKELETON_WIDTHS = ["w-48", "w-40", "w-56", "w-44", "w-52", "w-36"];

/** Skeleton que espelha a lista de resultados (header de contagem + linhas). */
function SearchUserSkeleton() {
   return (
      <div role="status">
         <span className="sr-only">Buscando militares…</span>
         <div
            aria-hidden
            className="sticky top-0 z-10 flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2"
         >
            <div className="size-4 animate-pulse rounded-full bg-slate-200" />
            <div className="h-3 w-32 animate-pulse rounded bg-slate-200" />
         </div>
         <ul className="divide-y divide-slate-100">
            {SKELETON_WIDTHS.map((w, i) => (
               <li key={i} className="flex items-center gap-3 px-3.5 py-2.5">
                  <div className="size-4 shrink-0 animate-pulse rounded-full bg-slate-200" />
                  <div
                     className={`h-3.5 animate-pulse rounded bg-slate-200 ${w}`}
                  />
               </li>
            ))}
         </ul>
      </div>
   );
}

function EmptyState({ icon, text }: { icon: React.ReactNode; text: string }) {
   return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center text-slate-400">
         {icon}
         <span className="text-xs">{text}</span>
      </div>
   );
}
