"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { HiBan, HiCheckCircle, HiKey, HiTrash } from "react-icons/hi";
import { useAuth } from "@/app/context/auth";
import { useToast } from "@/app/context/toast";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { MilitarHeader } from "@/components/detalhe/MilitarHeader";
import { DetailUnavailable } from "@/components/header/DetailUnavailable";
import type { MenuAction } from "@/components/ui/action-menu";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Tabs, focarAba } from "@/components/ui/tabs";
import { useDeleteUser, useUpdateUser, useUser } from "@/hooks/queries";
import { useResetPassword } from "@/hooks/queries/useUsers";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { isNotFoundError } from "utils/apiErrors";
import { UserFormModal } from "../components/UserFormModal";
import { formatUserSaveError } from "../userErrors";
import { UserAudit } from "./components/UserAudit";
import { UserData } from "./components/UserData";
import { PostoDivergenteNotice } from "./components/PromoHistoryNotice";
import { UserPromotions } from "./components/UserPromotions";

type Acao = "situacao" | "senha" | "excluir";

export default function UserDetailsPage() {
   const params = useParams<{ id: string }>();
   const router = useRouter();
   const userId = Number(params.id);
   const [confirmando, setConfirmando] = useState<Acao | null>(null);
   // `n` remonta o formulário a cada abertura, com o cadastro do momento.
   const [edicao, setEdicao] = useState<{
      n: number;
      aberta: boolean;
      foco?: string;
   }>({ n: 0, aberta: false });

   const deleteUser = useDeleteUser();
   const updateUser = useUpdateUser();
   const resetPassword = useResetPassword();
   // Depois de excluir, o registro não existe mais: `null` desliga a query e
   // poupa um GET condenado ao 404 até o redirecionamento.
   const {
      data: user,
      isLoading,
      isError,
      error,
      isFetching,
      refetch,
   } = useUser(deleteUser.isSuccess ? null : userId);
   const { push } = useToast();
   const { roles, userId: meuId } = useAuth();
   const { hasPerm } = usePermBased();
   // O backend exige `require_admin` da org ativa em reset-pwd; o 403 dele
   // levaria a página inteira para /403.
   const isAdmin = roles.includes("admin");
   // Mesma regra do PUT /users/{id}: a permissão ou o próprio cadastro.
   const podeEditar = meuId === userId || hasPerm("users", "update");

   const editar = (foco?: string) =>
      setEdicao(({ n }) => ({ n: n + 1, aberta: true, foco }));

   // O botão some junto com a aba "Dados": o foco segue para a aba aberta.
   const focarAoTrocar = useRef(false);
   const preencher = (campo: string) => {
      if (campo !== "ult_promo") return editar(campo);
      focarAoTrocar.current = true;
      abrirAba("promocoes");
   };

   const abas: { key: string; label: string; content: ReactNode }[] = [
      {
         key: "dados",
         label: "Dados cadastrais",
         content: (
            <UserData
               user={user}
               userId={userId}
               onEdit={podeEditar ? preencher : undefined}
            />
         ),
      },
      {
         key: "promocoes",
         label: "Promoções",
         content: <UserPromotions userId={userId} />,
      },
   ];
   // `GET /users/{id}/logs` exige `users.view`, inclusive do próprio usuário.
   if (hasPerm("users", "view"))
      abas.push({
         key: "historico",
         label: "Histórico",
         content: (
            <div className="px-3.5 py-4 sm:px-4.5">
               <UserAudit userId={userId} />
            </div>
         ),
      });

   // A aba vive na URL (`?tab=`). "dados" é o padrão e fica fora dela; valor
   // desconhecido ou sem permissão cai em "dados".
   const { searchParams, setParams } = useSearchParamsUpdater();
   const [aba, abrirAba] = useEscolhaDaUrl<string>(
      abas.find(({ key }) => key === searchParams.get("tab"))?.key ?? "dados",
      (key) => setParams({ tab: key === "dados" ? undefined : key })
   );

   useEffect(() => {
      if (!focarAoTrocar.current) return;
      focarAoTrocar.current = false;
      focarAba();
   }, [aba]);

   // `&& !deleteUser.isSuccess`: até o redirecionamento completar, a query já
   // está desligada e a tela diria "não encontrado" ao lado do aviso de sucesso.
   if (!user && !isLoading && !deleteUser.isSuccess) {
      return (
         <DetailUnavailable
            backHref="/users"
            backLabel="Usuários"
            eyebrow="Usuários"
            title="Usuário"
            // Falha que não é 404 é dita como falha: "não encontrado" depois de
            // um erro de rede mandaria a pessoa procurar um militar que existe.
            notFound={!isError || isNotFoundError(error)}
            notFoundTitle="Usuário não encontrado"
            errorTitle="Não foi possível carregar o usuário"
            onRetry={refetch}
            retrying={isFetching}
         />
      );
   }

   const nome = user && `${user.p_g} ${user.nome_guerra}`.toUpperCase();
   const verbo = user?.active ? "Desativar" : "Ativar";

   const acoes: MenuAction[] = [];
   // Ninguém desativa o próprio usuário: a API recusa.
   if (podeEditar && !(user?.active && meuId === userId))
      acoes.push({
         label: `${verbo} usuário`,
         icon: user?.active ? HiBan : HiCheckCircle,
         onSelect: () => setConfirmando("situacao"),
      });
   if (isAdmin)
      acoes.push({
         label: "Redefinir senha",
         icon: HiKey,
         onSelect: () => setConfirmando("senha"),
      });
   if (hasPerm("users", "delete"))
      acoes.push({
         label: "Excluir usuário",
         icon: HiTrash,
         danger: true,
         onSelect: () => setConfirmando("excluir"),
      });

   const CONFIRMACOES: Record<
      Acao,
      {
         titulo: string;
         texto: ReactNode;
         botao: string;
         reversivel?: boolean;
         executar: () => Promise<string>;
      }
   > = {
      situacao: {
         titulo: `${verbo} usuário?`,
         texto: (
            <>
               {/* A API desativa junto os vínculos de tripulante, e reativar o
                   usuário não os devolve. */}
               <strong>{nome}</strong>{" "}
               {user?.active
                  ? "ficará inativo, e os vínculos de tripulante dessa pessoa em todas as unidades também. Reativar o usuário não reativa esses vínculos."
                  : "voltará a constar como ativo. Os vínculos de tripulante continuam como estão e se reativam em Tripulantes."}
            </>
         ),
         botao: verbo,
         reversivel: !user?.active,
         executar: async () => {
            const active = !user?.active;
            await updateUser.mutateAsync({ id: userId, data: { active } });
            return `Usuário ${active ? "ativado" : "desativado"}`;
         },
      },
      senha: {
         titulo: "Redefinir senha?",
         texto: (
            <>
               A senha de <strong>{nome}</strong> voltará à senha padrão do
               sistema e a atual deixará de valer. Informe a senha padrão ao
               militar, que terá de trocá-la no próximo acesso. Sessões já
               abertas continuam válidas até expirar.
            </>
         ),
         botao: "Redefinir",
         executar: async () =>
            (await resetPassword.mutateAsync(userId)).message ||
            "Senha redefinida com sucesso",
      },
      excluir: {
         titulo: "Excluir usuário?",
         texto: (
            <>
               Todos os dados de <strong>{nome}</strong> (ID {userId}) serão
               removidos permanentemente. Esta ação não pode ser desfeita.
            </>
         ),
         botao: "Excluir",
         executar: async () => {
            await deleteUser.mutateAsync(userId);
            router.push("/users");
            return "Usuário excluído com sucesso";
         },
      },
   };
   const confirmacao = confirmando && CONFIRMACOES[confirmando];

   async function confirmar() {
      if (!confirmacao) return;
      try {
         push({ message: await confirmacao.executar(), type: "success" });
      } catch (err: unknown) {
         push({
            message: formatUserSaveError(err, "Não foi possível concluir"),
            type: "error",
         });
      }
      setConfirmando(null);
   }

   return (
      <div className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
         {/* O cabeçalho e as abas não dependem do dado; só a identidade espera. */}
         <MilitarHeader
            backHref="/users"
            backLabel="Usuários"
            militar={user}
            ativo={user?.active}
            onEdit={podeEditar ? () => editar() : undefined}
            actions={acoes}
         />

         {user && <PostoDivergenteNotice user={user} userId={userId} />}

         <Tabs
            label="Seções do usuário"
            value={aba}
            onChange={abrirAba}
            tabs={abas}
         />

         {user && (
            <UserFormModal
               key={edicao.n}
               show={edicao.aberta}
               onClose={() =>
                  setEdicao((atual) => ({ ...atual, aberta: false }))
               }
               user={{ ...user, id: userId }}
               foco={edicao.foco}
            />
         )}
         {user && (
            <ConfirmModal
               show={!!confirmacao}
               title={confirmacao?.titulo ?? ""}
               description={confirmacao?.texto}
               confirmButtonText={confirmacao?.botao}
               tone={confirmacao?.reversivel ? "default" : "danger"}
               isLoading={
                  updateUser.isPending ||
                  resetPassword.isPending ||
                  deleteUser.isPending
               }
               onClose={() => setConfirmando(null)}
               onConfirm={confirmar}
            />
         )}
      </div>
   );
}
