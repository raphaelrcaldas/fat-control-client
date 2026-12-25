"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { getMe } from "services/routes/users";
import { clearSessionCookies } from "@/lib/sessionCookies";
import { NEUTRAL_ORG_THEME, normalizeOrgTheme } from "@/lib/orgTheme";
import { ChangePassword } from "./changePassword";

const ChangePasswordPage = () => {
   const router = useRouter();

   // Fora do (home) não há `AuthProvider`, e no primeiro login ainda não há
   // cookie de tema: a cor e o brasão da organização saem do `/users/me`, uma
   // das rotas liberadas nesta sessão. Se falhar, a tela segue sem eles.
   const { data: me } = useQuery({
      queryKey: ["change-password", "me"],
      queryFn: getMe,
   });

   useEffect(() => {
      const org = me?.orgs?.find((o) => o.organizacao_id === me.active_org);
      if (!org) return;
      document.documentElement.setAttribute(
         "data-org-theme",
         normalizeOrgTheme(org.tema, NEUTRAL_ORG_THEME)
      );
   }, [me]);

   // Primeiro login: troca de senha obrigatória. Se o usuário desistir,
   // o escape é encerrar a sessão semiautenticada e voltar ao login —
   // o proxy redireciona para o FATLOGIN ao não encontrar o cookie.
   const handleBackToLogin = () => {
      // Sem `clear()` do cache: com a consulta montada, ela seria refeita sem
      // token. Sem sessão o `refresh` vira carga de documento, que zera tudo.
      clearSessionCookies();
      router.refresh();
   };

   return (
      <ChangePassword
         orgSigla={me?.active_org}
         onCancel={handleBackToLogin}
         cancelLabel="Voltar ao login"
      />
   );
};

export default ChangePasswordPage;
