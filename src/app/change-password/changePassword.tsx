import { changePassword } from "services/routes/users";
import { refreshToken } from "services/routes/auth";
import { Label, TextInput, Button, Spinner } from "flowbite-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useToast } from "@/app/context/toast";
import { useRouter } from "next/navigation";
import { getCookie, setCookie } from "cookies-next";
import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { clearSessionCookies } from "@/lib/sessionCookies";

/** Tempo para ler o aviso antes de ir ao login. */
const ESPERA_LOGIN_MS = 5000;

interface ChangePwdSchema {
   oldPassword: string;
   newPassword: string;
   confirmPassword: string;
}

interface ChangePasswordProps {
   /**
    * Ação secundária (ex.: voltar ao login no primeiro acesso, ou fechar
    * quando usado dentro da aplicação). Se omitida, o botão não é renderizado.
    */
   onCancel?: () => void;
   /** Texto do botão secundário. */
   cancelLabel?: string;
   /** O que fazer após a troca bem-sucedida. Default: navegar para "/". */
   onSuccess?: () => void;
}

export function ChangePassword({
   onCancel,
   cancelLabel = "Cancelar",
   onSuccess,
}: ChangePasswordProps = {}) {
   const {
      register,
      handleSubmit,
      watch,
      formState: { errors },
   } = useForm<ChangePwdSchema>();
   const [isLoading, setIsLoading] = useState(false);
   const [saindo, setSaindo] = useState(false);
   const ocupado = isLoading || saindo;

   const route = useRouter();
   const { push } = useToast();

   const newPassword = watch("newPassword");

   const handlePasswordChange = async (data: ChangePwdSchema) => {
      setIsLoading(true);

      try {
         const result = await changePassword({ new_pwd: data.newPassword });

         if (result.ok) {
            push({
               message: result.message || "Senha alterada com sucesso!",
               type: "success",
            });

            const currentToken = getCookie("token");
            if (typeof currentToken === "string" && currentToken) {
               let newToken: string | undefined;
               try {
                  const refreshRes = await refreshToken(currentToken);
                  newToken = refreshRes.ok
                     ? (await refreshRes.json())?.data?.access_token
                     : undefined;
               } catch {
                  // sem token novo: tratado abaixo
               }
               const atual = getCookie("token");
               // A sessão acabou durante o await (Sair em outra aba): não a
               // recria, e o documento novo leva ao login.
               if (!atual) {
                  window.location.assign("/");
                  return;
               }
               // Token trocado em outra aba: não grava por cima e segue.
               if (atual === currentToken) {
                  if (!newToken) {
                     // O token antigo ainda diz `first_login` e prenderia a
                     // pessoa nesta tela. A navegação recarrega o documento e
                     // apaga o aviso: espera a leitura, com os botões travados.
                     setSaindo(true);
                     clearSessionCookies();
                     push({
                        message:
                           "Senha alterada, mas não foi possível renovar a sessão. Faça login novamente.",
                        type: "error",
                        duration: ESPERA_LOGIN_MS,
                     });
                     setTimeout(
                        () => window.location.assign("/"),
                        ESPERA_LOGIN_MS
                     );
                     return;
                  }
                  setCookie("token", newToken, {
                     maxAge: 24 * 60 * 60,
                     path: "/",
                  });
               }
            }

            if (onSuccess) {
               onSuccess();
            } else {
               route.push("/");
            }
         } else {
            push({
               message: result.message || "Erro ao alterar senha",
               type: "error",
            });
         }
      } catch (err: any) {
         push({
            message: err?.message || "Erro ao alterar senha. Tente novamente.",
            type: "error",
         });
      } finally {
         setIsLoading(false);
      }
   };

   return (
      <div className="flex h-full items-center justify-center">
         <div className="w-full max-w-sm rounded-lg bg-white p-5 shadow-md">
            <h2 className="mb-5 text-center text-xl font-semibold">
               Alterar Senha
            </h2>
            <form onSubmit={handleSubmit(handlePasswordChange)}>
               {/* <div className='mb-4'>
                  <div className='mb-2'>
                     <Label htmlFor='oldPassword'>Senha Atual</Label>
                  </div>
                  <TextInput
                     id='oldPassword'
                     {...register("oldPassword", {
                        required: "Senha atual é obrigatória",
                     })}
                     type='password'
                     color={errors.oldPassword ? "failure" : undefined}
                  />
                  {errors.oldPassword && (
                     <p className='text-red-600 text-sm mt-1'>
                        {errors.oldPassword.message}
                     </p>
                  )}
               </div> */}

               <div className="mb-4">
                  <div className="mb-2">
                     <Label htmlFor="newPassword" className="text-xs">
                        Nova Senha
                     </Label>
                  </div>
                  <TextInput
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                     id="newPassword"
                     {...register("newPassword", {
                        required: "Nova senha é obrigatória",
                        minLength: {
                           value: 8,
                           message: "A senha deve ter no mínimo 8 caracteres",
                        },
                        pattern: {
                           value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>_\-+=\[\]\\\/`~])/,
                           message:
                              "A senha deve conter maiúsculas, minúsculas, números e caractere especial",
                        },
                     })}
                     type="password"
                     color={errors.newPassword ? "failure" : undefined}
                  />
                  {errors.newPassword && (
                     <p className="mt-1 text-xs text-red-600">
                        {errors.newPassword.message}
                     </p>
                  )}
               </div>

               <div className="mb-5">
                  <div className="mb-2">
                     <Label htmlFor="confirmPassword" className="text-xs">
                        Confirmar Nova Senha
                     </Label>
                  </div>
                  <TextInput
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                     id="confirmPassword"
                     {...register("confirmPassword", {
                        required: "Confirmação de senha é obrigatória",
                        validate: (value) =>
                           value === newPassword || "As senhas não conferem",
                     })}
                     type="password"
                     color={errors.confirmPassword ? "failure" : undefined}
                  />
                  {errors.confirmPassword && (
                     <p className="mt-1 text-xs text-red-600">
                        {errors.confirmPassword.message}
                     </p>
                  )}
               </div>

               <div className="flex justify-center gap-3">
                  {onCancel && (
                     <Button
                        type="button"
                        color="light"
                        size="sm"
                        className="text-xs"
                        disabled={ocupado}
                        onClick={onCancel}
                     >
                        {cancelLabel}
                     </Button>
                  )}
                  <Button
                     type="submit"
                     size="sm"
                     className="text-xs"
                     disabled={ocupado}
                     color="blue"
                  >
                     {ocupado ? (
                        <>
                           <Spinner size="sm" color="white" />
                           {saindo ? "Saindo..." : "Salvando..."}
                        </>
                     ) : (
                        "Salvar"
                     )}
                  </Button>
               </div>
            </form>
         </div>
      </div>
   );
}
