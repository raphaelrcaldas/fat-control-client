"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button, Spinner } from "flowbite-react";
import { useUser, useUpdateUser, useDeleteUser } from "@/hooks/queries";
import { useToast } from "@/app/context/toast";
import { useAuth } from "@/app/context/auth";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { PermBased, usePermBased } from "@/app/(home)/hooks/usePermBased";
import { isNotFoundError } from "utils/apiErrors";
import { formatUserSaveError } from "../userErrors";
import { UserReadView } from "./components/UserReadView";
import { UserAudit } from "./components/UserAudit";
import { UserPromotions } from "./components/UserPromotions";
import { ResetPassword } from "./components/ResetPassword";
import { DeleteUserModal } from "./components/DeleteUserModal";
import { UserDetailSkeleton } from "./components/UserDetailSkeleton";
import clsx from "clsx";
import {
   HiUser,
   HiClipboardList,
   HiTrendingUp,
   HiKey,
   HiCheckCircle,
   HiXCircle,
} from "react-icons/hi";
import { MdDelete } from "react-icons/md";
import { DetailHeader } from "@/components/header/DetailHeader";
import { DetailUnavailable } from "@/components/header/DetailUnavailable";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PostoInsignia } from "@/components/posto/PostoInsignia";
import { Skeleton } from "@/components/ui/Skeleton";

const TABS = [
   { key: "dados", label: "Dados Cadastrais", icon: HiUser },
   { key: "promocoes", label: "Promoções", icon: HiTrendingUp },
   { key: "historico", label: "Histórico", icon: HiClipboardList },
   { key: "senha", label: "Redefinir Senha", icon: HiKey },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function UserDetailsPage() {
   const params = useParams<{ id: string }>();
   const router = useRouter();
   const userId = Number(params.id);
   const [showDeleteModal, setShowDeleteModal] = useState(false);

   const deleteUser = useDeleteUser();
   // Depois de excluir, o registro nao existe mais: `null` desliga a query
   // (`enabled: !!id`) e poupa um GET condenado ao 404 na fracao de segundo
   // ate o redirecionamento.
   const {
      data: user,
      isLoading,
      isError,
      error,
      isFetching,
      refetch,
   } = useUser(deleteUser.isSuccess ? null : userId);
   const updateUser = useUpdateUser();
   const { push } = useToast();
   const { roles, userId: meuId } = useAuth();
   // O backend exige `require_admin` da org ativa em reset-pwd; esconder a
   // aba evita o 403 SCOPE_FORBIDDEN que redireciona a página inteira para
   // /403 (services/Api.ts). Mesmo padrão de useRoleBased.
   const isAdmin = roles.includes("admin");
   // `GET /users/{id}/logs` exige `users.view`, inclusive do próprio usuário;
   // sem a permissão o backend responde 403 e a aba cairia em erro.
   const { hasPerm } = usePermBased();
   const podeVerHistorico = hasPerm("users", "view");
   // Mesma regra do PUT /users/{id}: a permissão ou o próprio cadastro.
   const podeEditar = meuId === userId || hasPerm("users", "update");
   const tabs = TABS.filter(
      (tab) =>
         (tab.key !== "senha" || isAdmin) &&
         (tab.key !== "historico" || podeVerHistorico)
   );

   // A aba vive na URL (`?tab=`), como em ops/om e cegep/missoes: link
   // compartilhável e voltar/avançar coerentes com o resto do app. "dados" é
   // o padrão e fica fora da URL; valor desconhecido — ou "senha" para quem
   // não é admin — cai em "dados" em vez de painel vazio.
   const { searchParams, setParams } = useSearchParamsUpdater();
   const tabParam = searchParams.get("tab");
   const activeTab: TabKey = tabs.some((tab) => tab.key === tabParam)
      ? (tabParam as TabKey)
      : "dados";
   const handleTabChange = (key: TabKey) =>
      setParams({ tab: key === "dados" ? undefined : key });

   // No celular a nav rola na horizontal: traz a aba ativa (ex.: aberta por
   // `?tab=historico`) para a vista em vez de deixá-la cortada na borda. Ajusta
   // só o `scrollLeft` da nav (instantâneo, sem animação): `scrollIntoView`
   // também rolaria a página e os ancestrais. Sem estouro (desktop) não há o
   // que rolar. Refaz quando o conjunto de abas muda (permissões chegam depois
   // do mount).
   const navRef = useRef<HTMLElement>(null);
   const activeTabRef = useRef<HTMLButtonElement>(null);
   const tabsCount = tabs.length;
   useEffect(() => {
      const centralizar = () => {
         const nav = navRef.current;
         const btn = activeTabRef.current;
         if (!nav || !btn) return;
         const navRect = nav.getBoundingClientRect();
         const btnRect = btn.getBoundingClientRect();
         nav.scrollTo({
            left:
               nav.scrollLeft +
               (btnRect.left - navRect.left) -
               (navRect.width - btnRect.width) / 2,
            behavior: "instant",
         });
      };
      centralizar();
   }, [activeTab, tabsCount]);

   async function handleDelete() {
      try {
         await deleteUser.mutateAsync(userId);
         push({ message: "Usuário excluído com sucesso", type: "success" });
         router.push("/users");
      } catch (err) {
         // A recusa do backend (vinculo com outra tabela) chega aqui como
         // `ApiError` com a mensagem dele. Antes ela caia no ramo generico e
         // virava "Erro de conexao", escondendo o motivo real da recusa.
         push({
            message:
               err instanceof Error ? err.message : "Erro ao excluir usuário",
            type: "error",
         });
         setShowDeleteModal(false);
      }
   }

   async function toggleActive() {
      if (!user) return;
      const newStatus = !user.active;
      try {
         await updateUser.mutateAsync({
            id: userId,
            data: { active: newStatus },
         });
         push({
            message: `Usuário ${newStatus ? "ativado" : "desativado"}`,
            type: "success",
         });
      } catch (err: unknown) {
         push({
            message: formatUserSaveError(err, "Erro ao alterar status"),
            type: "error",
         });
      }
   }

   // `&& !deleteUser.isSuccess`: entre o toast de sucesso e o
   // `router.push("/users")` completar ha um render em que a query ja esta
   // desligada e `user` e undefined. Sem a guarda a tela anuncia "Usuario nao
   // encontrado" ao lado do toast que acabou de dizer que deu certo.
   if (!user && !isLoading && !deleteUser.isSuccess) {
      return (
         <DetailUnavailable
            backHref="/users"
            backLabel="Usuários"
            eyebrow="Usuários"
            title="Usuário"
            // Falha que não é 404 é dita como falha: "não encontrado" depois de
            // um erro de rede mandaria a pessoa procurar um militar que existe.
            // Sem o motivo, porque o serviço responde "não encontrado" também
            // para falha sem mensagem.
            notFound={!isError || isNotFoundError(error)}
            notFoundTitle="Usuário não encontrado"
            errorTitle="Não foi possível carregar o usuário"
            onRetry={refetch}
            retrying={isFetching}
         />
      );
   }

   const statusAtivo = user?.active ? "Ativo" : "Inativo";

   return (
      <div className="flex flex-col space-y-2">
         {/* Perfil do Usuário */}
         <div className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
            {/* O cabeçalho e as abas não dependem do dado; só a identidade
                espera. O anúncio para leitor de tela fica no skeleton do painel
                de dados. */}
            <DetailHeader
               embedded
               backHref="/users"
               backLabel="Usuários"
               eyebrow={`Usuário · ${userId}`}
               title={user && `${user.p_g} ${user.nome_guerra}`.toUpperCase()}
               subtitle={
                  user ? (
                     <span title={user.nome_completo} className="capitalize">
                        {user.nome_completo}
                     </span>
                  ) : null
               }
               media={
                  user ? (
                     <PostoInsignia
                        posto={user.p_g}
                        decorativo
                        className="w-10 sm:w-11"
                     />
                  ) : (
                     <Skeleton className="h-7 w-10 shrink-0 sm:w-11" />
                  )
               }
            >
               {!user && <Skeleton className="h-8 w-20" />}
               {user?.active !== undefined && !podeEditar && (
                  <span className="rounded bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
                     {statusAtivo}
                  </span>
               )}
               {user?.active !== undefined && podeEditar && (
                  <Button
                     color="light"
                     size="xs"
                     onClick={toggleActive}
                     disabled={updateUser.isPending}
                     aria-busy={updateUser.isPending}
                     title={
                        user.active
                           ? "Clique para desativar"
                           : "Clique para ativar"
                     }
                  >
                     {updateUser.isPending ? (
                        <Spinner size="sm" color="primary" className="mr-1.5" />
                     ) : user.active ? (
                        <HiCheckCircle className="mr-1.5 h-4 w-4 text-green-600" />
                     ) : (
                        <HiXCircle className="mr-1.5 h-4 w-4 text-gray-500" />
                     )}
                     {updateUser.isPending ? "Salvando…" : statusAtivo}
                  </Button>
               )}
               {user && (
                  <PermBased resource="users" requiredPerm="delete">
                     <HeaderAction
                        size="xs"
                        variant="outline"
                        icon={MdDelete}
                        iconClassName="text-red-600"
                        label="Excluir"
                        title="Excluir usuário"
                        className="hidden sm:flex"
                        onClick={() => setShowDeleteModal(true)}
                     />
                  </PermBased>
               )}
            </DetailHeader>

            {/* Tabs */}
            <div className="border-b border-slate-200">
               <nav
                  ref={navRef}
                  className="flex [scrollbar-width:none] gap-0 overflow-x-auto px-5 [&::-webkit-scrollbar]:hidden"
                  aria-label="Abas do usuário"
               >
                  {tabs.map((tab) => (
                     <button
                        key={tab.key}
                        ref={activeTab === tab.key ? activeTabRef : undefined}
                        onClick={() => handleTabChange(tab.key)}
                        className={clsx(
                           "flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-medium whitespace-nowrap transition-colors",
                           activeTab === tab.key
                              ? "border-primary-500 text-primary-600"
                              : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700"
                        )}
                     >
                        <tab.icon className="h-4 w-4" />
                        {tab.label}
                     </button>
                  ))}
               </nav>
            </div>

            {/* Conteúdo da Tab */}
            <div className="p-2.5">
               {activeTab === "dados" &&
                  (user ? (
                     <UserReadView user={user} userId={userId} />
                  ) : (
                     <UserDetailSkeleton />
                  ))}
               {activeTab === "promocoes" && <UserPromotions userId={userId} />}
               {activeTab === "historico" && podeVerHistorico && (
                  <UserAudit userId={userId} />
               )}
               {activeTab === "senha" && isAdmin && (
                  <ResetPassword userId={userId} />
               )}
            </div>
         </div>

         {user && (
            <DeleteUserModal
               show={showDeleteModal}
               onClose={() => setShowDeleteModal(false)}
               onConfirm={handleDelete}
               isPending={deleteUser.isPending}
               userName={user.nome_guerra}
               userId={userId}
            />
         )}
      </div>
   );
}
