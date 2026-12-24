"use client";

import { useState } from "react";
import { Button } from "flowbite-react";
import { HiOutlinePencil, HiOutlineTrash, HiOutlineUser } from "react-icons/hi";
import { useAuth } from "@/app/context/auth";
import { useToast } from "@/app/context/toast";
import { useCargos, useSetCargo, useDeleteCargo } from "@/hooks/queries";
import {
   CARGOS,
   linhaAssinatura,
   type Cargo,
   type CargoTitular,
} from "services/routes/config";
import type { UserPublic } from "services/routes/users";
import { SearchUser } from "../../users/components/searchUser";

// Rótulo do cargo enquanto não há titular (o `label` autoritativo vem do
// backend junto do titular — aqui só nomeamos a linha vazia).
const CARGO_TITULOS: Record<Cargo, string> = {
   comandante: "Comandante",
   "chefe-operacoes": "Chefe de Operações",
};

export function CargosSection() {
   const { push } = useToast();
   const { activeOrg } = useAuth();

   const {
      data: cargosData,
      isLoading,
      isError,
      isFetching,
      refetch,
   } = useCargos(activeOrg);
   const cargos = cargosData ?? [];
   const setMutation = useSetCargo(activeOrg);
   const deleteMutation = useDeleteCargo(activeOrg);

   // Cargo cujo titular está sendo escolhido (abre o modal de busca)
   const [editando, setEditando] = useState<Cargo | null>(null);

   const busy = setMutation.isPending || deleteMutation.isPending;

   // A busca de usuários já vem escopada pela org ativa (o backend filtra por
   // User.unidade), então não há como escolher militar de outra unidade aqui.
   async function handleSelectUser(user: UserPublic) {
      if (!editando) return;
      try {
         const result = await setMutation.mutateAsync({
            cargo: editando,
            userId: user.id,
         });
         push(
            result.ok
               ? { type: "success", message: "Titular definido!" }
               : {
                    type: "error",
                    message: result.message || "Erro ao definir o titular",
                 }
         );
      } catch (err) {
         console.error("setCargo failed", err);
         push({ type: "error", message: "Ocorreu um erro inesperado" });
      } finally {
         setEditando(null);
      }
   }

   async function handleRemove(cargo: Cargo) {
      try {
         const result = await deleteMutation.mutateAsync(cargo);
         push(
            result.ok
               ? { type: "success", message: "Titular removido!" }
               : {
                    type: "error",
                    message: result.message || "Erro ao remover o titular",
                 }
         );
      } catch (err) {
         console.error("deleteCargo failed", err);
         push({ type: "error", message: "Ocorreu um erro inesperado" });
      }
   }

   return (
      <section className="space-y-2 rounded border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4">
         <div>
            <h2 className="text-xs font-semibold text-slate-700">
               Cargos que assinam
            </h2>
            <p className="text-xs text-slate-500">
               Titulares impressos no rodapé dos documentos oficiais (Ordem de
               Missão). Posto e nome são lidos do cadastro do militar na hora da
               geração — uma promoção se propaga sozinha.
            </p>
         </div>

         {isLoading ? (
            <CargosSkeleton />
         ) : isError && !cargosData ? (
            // Falha sem dado: listar "Não definido" faria o admin achar que
            // os cargos estão vagos (e redefini-los por cima)
            <div
               role="alert"
               className="space-y-3 rounded border border-red-300 bg-red-50 p-3.5"
            >
               <p className="text-xs text-red-800">
                  Erro ao carregar os cargos. Por favor, tente novamente.
               </p>
               <Button
                  color="light"
                  size="xs"
                  onClick={() => refetch()}
                  disabled={isFetching}
               >
                  Tentar novamente
               </Button>
            </div>
         ) : (
            <>
               {/* Refetch que falhou com os titulares em tela: mantém e avisa */}
               {isError && (
                  <p
                     role="status"
                     className="flex items-center gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500"
                  >
                     <span className="min-w-0 flex-1 truncate">
                        Não foi possível atualizar os cargos
                     </span>
                     <button
                        type="button"
                        onClick={() => refetch()}
                        disabled={isFetching}
                        className="min-h-[24px] shrink-0 font-semibold text-slate-900 underline underline-offset-2 disabled:opacity-50"
                     >
                        Tentar novamente
                     </button>
                  </p>
               )}
               <ul className="divide-y divide-slate-100 rounded border border-slate-200">
                  {CARGOS.map((cargo) => {
                     const titular: CargoTitular | undefined = cargos.find(
                        (c) => c.cargo === cargo
                     );
                     // O nome completo é exigido ao definir o titular, mas o
                     // cadastro pode ser esvaziado depois — nesse caso não há
                     // assinatura possível e a OM fica bloqueada. Sinalizar aqui,
                     // que é onde o admin resolve.
                     const assinatura = titular
                        ? linhaAssinatura(titular)
                        : null;
                     return (
                        <li
                           key={cargo}
                           className="flex items-center gap-3 px-3.5 py-2.5"
                        >
                           <div className="bg-primary-50 text-primary-600 ring-primary-100 grid size-8 shrink-0 place-items-center rounded-md ring-1 ring-inset">
                              <HiOutlineUser className="size-4" />
                           </div>

                           <div className="min-w-0 flex-1">
                              <p className="text-xs font-medium text-slate-500">
                                 {CARGO_TITULOS[cargo]}
                              </p>
                              {assinatura ? (
                                 <p
                                    className="truncate text-xs font-semibold text-slate-800"
                                    title={assinatura}
                                 >
                                    {assinatura}
                                 </p>
                              ) : titular ? (
                                 <p
                                    className="truncate text-xs font-semibold text-red-600"
                                    title={`${titular.user.nome_guerra.toUpperCase()} — sem nome completo cadastrado`}
                                 >
                                    {titular.user.nome_guerra.toUpperCase()} —
                                    sem nome completo cadastrado
                                 </p>
                              ) : (
                                 <p className="text-xs text-slate-400 italic">
                                    Não definido
                                 </p>
                              )}
                           </div>

                           <Button
                              size="xs"
                              className="h-7 px-2"
                              color="light"
                              disabled={busy}
                              onClick={() => setEditando(cargo)}
                           >
                              <HiOutlinePencil className="mr-1 size-3.5" />
                              {titular ? "Trocar" : "Definir"}
                           </Button>

                           {titular && (
                              <Button
                                 size="xs"
                                 className="h-7 px-2"
                                 color="red"
                                 disabled={busy}
                                 onClick={() => handleRemove(cargo)}
                              >
                                 <HiOutlineTrash className="size-3.5" />
                              </Button>
                           )}
                        </li>
                     );
                  })}
               </ul>
            </>
         )}

         <SearchUser
            show={editando !== null}
            setShow={(show) => {
               if (!show) setEditando(null);
            }}
            setUser={handleSelectUser}
         />
      </section>
   );
}

function CargosSkeleton() {
   return (
      <div role="status">
         <span className="sr-only">Carregando cargos…</span>
         <ul
            aria-hidden
            className="divide-y divide-slate-100 rounded border border-slate-200"
         >
            {CARGOS.map((cargo) => (
               <li
                  key={cargo}
                  className="flex items-center gap-3 px-3.5 py-2.5"
               >
                  <div className="size-8 shrink-0 animate-pulse rounded-md bg-slate-200" />
                  <div className="flex-1 space-y-1.5">
                     <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
                     <div className="h-4 w-56 animate-pulse rounded bg-slate-200" />
                  </div>
                  <div className="h-7 w-16 animate-pulse rounded bg-slate-200" />
               </li>
            ))}
         </ul>
      </div>
   );
}
