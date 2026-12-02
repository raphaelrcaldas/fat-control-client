"use client";

import { useRouter } from "next/navigation";
import { clearSessionCookies } from "@/lib/sessionCookies";
import { getQueryClient } from "@/lib/queryClient";
import { ChangePassword } from "./changePassword";

const ChangePasswordPage = () => {
   const router = useRouter();

   // Primeiro login: troca de senha obrigatória. Se o usuário desistir,
   // o escape é encerrar a sessão semiautenticada e voltar ao login —
   // o proxy redireciona para o FATLOGIN ao não encontrar o cookie.
   const handleBackToLogin = () => {
      getQueryClient().clear();
      clearSessionCookies();
      router.refresh();
   };

   return (
      <ChangePassword
         onCancel={handleBackToLogin}
         cancelLabel="Voltar ao login"
      />
   );
};

export default ChangePasswordPage;
