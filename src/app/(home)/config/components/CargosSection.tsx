"use client";

import { useRef, useState } from "react";
import { HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";
import { useAuth } from "@/app/context/auth";
import { useToast } from "@/app/context/toast";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useCargos, useSetCargo, useDeleteCargo } from "@/hooks/queries";
import {
   CARGOS,
   linhaAssinatura,
   type Cargo,
   type CargoTitular,
} from "services/routes/config";
import { ApiError } from "services/Api";
import type { UserPublic } from "services/routes/users";
import { SearchUser } from "../../users/components/searchUser";

// Rótulo do cargo enquanto não há titular (o `label` autoritativo vem do
// backend junto do titular — aqui só nomeamos a linha vazia).
const CARGO_TITULOS: Record<Cargo, string> = {
   comandante: "Comandante",
   "chefe-operacoes": "Chefe de Operações",
};

const mensagemDe = (err: unknown) =>
   err instanceof ApiError ? err.message : "Ocorreu um erro inesperado";

export function CargosSection() {
   const { push } = useToast();
   const { activeOrg } = useAuth();
   const { data, isError, isFetching, refetch } = useCargos(activeOrg);
   const setMutation = useSetCargo(activeOrg);
   const deleteMutation = useDeleteCargo(activeOrg);

   // Cargo cujo titular está sendo escolhido (abre o modal de busca)
   const [editando, setEditando] = useState<Cargo | null>(null);
   const [removendo, setRemovendo] = useState<CargoTitular | null>(null);
   const [perguntando, setPerguntando] = useState(false);
   const removeu = useRef(false);

   // A busca de usuários já vem escopada pela org ativa (o backend filtra por
   // User.unidade), então não há como escolher militar de outra unidade aqui.
   async function handleSelectUser(user: UserPublic) {
      if (!editando || setMutation.isPending) return;
      try {
         await setMutation.mutateAsync({ cargo: editando, userId: user.id });
         push({ type: "success", message: "Titular definido!" });
         // Recusado, a janela fica aberta para escolher de novo
         setEditando(null);
      } catch (err) {
         console.error("setCargo failed", err);
         push({ type: "error", message: mensagemDe(err) });
      }
   }

   async function remover() {
      try {
         await deleteMutation.mutateAsync(removendo!.cargo);
         removeu.current = true;
         push({ type: "success", message: "Titular removido!" });
      } catch (err) {
         console.error("deleteCargo failed", err);
         push({ type: "error", message: mensagemDe(err) });
      }
      setPerguntando(false);
   }

   return (
      <section className="overflow-clip rounded border border-slate-200 bg-white shadow-sm">
         <div className="border-b border-slate-200 px-3.5 py-3">
            <h2 className="text-sm font-semibold text-slate-900">
               Cargos que assinam
            </h2>
            <p className="text-xs text-slate-500">
               Saem no rodapé da Ordem de Missão, com posto e nome do cadastro.
            </p>
         </div>

         {/* Refetch que falhou com os titulares em tela: mantém e avisa */}
         {isError && data && (
            <StaleNotice
               className="m-2"
               message="Não foi possível atualizar os cargos"
               onRetry={refetch}
               retrying={isFetching}
            />
         )}

         {!data && isError ? (
            // Falha sem dado: listar "Não definido" faria o admin achar que
            // os cargos estão vagos (e redefini-los por cima)
            <ErrorState
               embedded
               compact
               title="Não foi possível carregar os cargos"
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : (
            <div role={data ? undefined : "status"}>
               {!data && <span className="sr-only">Carregando cargos…</span>}
               <ul className="divide-y divide-slate-100">
                  {CARGOS.map((cargo) => {
                     if (!data) {
                        return (
                           <li
                              key={cargo}
                              aria-hidden
                              className="flex items-center gap-2 px-3.5 py-2"
                           >
                              <div className="flex-1 space-y-1">
                                 <Skeleton className="h-3 w-24" />
                                 <Skeleton className="h-4 w-4/5 max-w-56" />
                              </div>
                              <Skeleton className="h-8 w-8 sm:w-20" />
                              <Skeleton className="size-8" />
                           </li>
                        );
                     }
                     const titular = data.find((c) => c.cargo === cargo);
                     // O nome completo é exigido ao definir o titular, mas o
                     // cadastro pode ser esvaziado depois — nesse caso não há
                     // assinatura possível e a OM fica bloqueada. Sinalizar aqui,
                     // que é onde o admin resolve.
                     const assinatura = titular && linhaAssinatura(titular);
                     const semNome =
                        titular &&
                        !assinatura &&
                        `${titular.user.nome_guerra.toUpperCase()} — sem nome completo cadastrado`;
                     const nome = CARGO_TITULOS[cargo];
                     const acao = titular ? "Trocar" : "Definir";
                     return (
                        <li
                           key={cargo}
                           className="flex items-center gap-2 px-3.5 py-2"
                        >
                           <div className="min-w-0 flex-1 text-xs">
                              <p className="text-slate-500">{nome}</p>
                              {titular ? (
                                 <p
                                    className={
                                       semNome
                                          ? "truncate font-semibold text-red-600"
                                          : "truncate font-semibold text-slate-900"
                                    }
                                    title={assinatura || semNome || undefined}
                                 >
                                    {assinatura || semNome}
                                 </p>
                              ) : (
                                 <p className="text-slate-500 italic">
                                    Não definido
                                 </p>
                              )}
                           </div>

                           <Button
                              id={`cargo-${cargo}`}
                              variant="outline"
                              size="xs"
                              className="max-sm:w-8 max-sm:px-0"
                              aria-label={`${acao} ${nome}`}
                              onClick={() => setEditando(cargo)}
                           >
                              <HiOutlinePencil aria-hidden />
                              <span className="max-sm:hidden">{acao}</span>
                           </Button>

                           {titular && (
                              <Button
                                 variant="outline"
                                 size="xs"
                                 className="w-8 border-red-200 px-0 text-red-700 hover:bg-red-50"
                                 aria-label={`Remover ${nome}`}
                                 title="Remover"
                                 onClick={() => {
                                    removeu.current = false;
                                    setRemovendo(titular);
                                    setPerguntando(true);
                                 }}
                              >
                                 <HiOutlineTrash aria-hidden />
                              </Button>
                           )}
                        </li>
                     );
                  })}
               </ul>
            </div>
         )}

         <ConfirmModal
            show={perguntando}
            title={
               removendo
                  ? `Remover o ${CARGO_TITULOS[removendo.cargo]}?`
                  : "Remover titular?"
            }
            description={
               removendo && (
                  <p>
                     <strong className="uppercase">
                        {removendo.user.nome_completo ||
                           removendo.user.nome_guerra}
                     </strong>{" "}
                     deixa de assinar. A Ordem de Missão não pode ser exportada
                     até definir outro titular.
                  </p>
               )
            }
            icon={HiOutlineTrash}
            confirmButtonText="Remover"
            isLoading={deleteMutation.isPending}
            onClose={() => setPerguntando(false)}
            onConfirm={remover}
            // A lixeira some com a remoção: o foco vai para o "Definir".
            finalFocus={() =>
               !removeu.current ||
               document.getElementById(`cargo-${removendo!.cargo}`)
            }
         />

         <SearchUser
            show={editando !== null}
            setShow={(show) => {
               if (!show) setEditando(null);
            }}
            setUser={handleSelectUser}
            manterAberto
            salvando={setMutation.isPending}
         />
      </section>
   );
}
