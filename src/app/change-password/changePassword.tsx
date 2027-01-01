import { changePassword } from "services/routes/users";
import { refreshToken } from "services/routes/auth";
import { ApiError } from "services/Api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useRef, useState, type KeyboardEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useToast } from "@/app/context/toast";
import { useRouter } from "next/navigation";
import { getCookie, setCookie } from "cookies-next";
import { HiCheck, HiCheckCircle, HiEye, HiEyeOff } from "react-icons/hi";
import { MdRadioButtonUnchecked } from "react-icons/md";
import { brasaoUrl } from "@/lib/orgBrasao";
import { clearSessionCookies } from "@/lib/sessionCookies";
import { formatSaveError } from "utils/apiErrors";

/** Tempo para ler o aviso antes de ir ao login. */
const ESPERA_LOGIN_MS = 5000;

// Fonte única da lista na tela, da descrição do campo e da validação. Espelha o
// `PwdSchema` da API.
const REGRAS = [
   // Code points, como a API: um emoji conta um.
   { rotulo: "8 caracteres", cumpre: (s: string) => [...s].length >= 8 },
   { rotulo: "Letra maiúscula", cumpre: (s: string) => /[A-Z]/.test(s) },
   { rotulo: "Letra minúscula", cumpre: (s: string) => /[a-z]/.test(s) },
   { rotulo: "Número", cumpre: (s: string) => /\d/.test(s) },
   {
      rotulo: "Caractere especial",
      cumpre: (s: string) => /[!@#$%^&*(),.?":{}|<>_\-+=\[\]\\\/`~]/.test(s),
   },
];

const EXIGENCIAS = REGRAS.map((regra) => regra.rotulo.toLowerCase()).join(", ");

interface ChangePwdSchema {
   newPassword: string;
   confirmPassword: string;
}

interface ChangePasswordProps {
   /** Sigla (id) da organização, para o brasão da marca. */
   orgSigla?: string | null;
   /**
    * Ação secundária (voltar ao login). Se omitida, o botão não é renderizado.
    */
   onCancel?: () => void;
   /** Texto do botão secundário. */
   cancelLabel?: string;
}

export function ChangePassword({
   orgSigla,
   onCancel,
   cancelLabel = "Cancelar",
}: ChangePasswordProps = {}) {
   const {
      register,
      handleSubmit,
      control,
      getValues,
      trigger,
      clearErrors,
      formState: { errors },
   } = useForm<ChangePwdSchema>({
      defaultValues: { newPassword: "", confirmPassword: "" },
      // Nada revalida durante a digitação: o erro sai ao digitar e só volta ao
      // enviar ou ao sair da confirmação.
      reValidateMode: "onSubmit",
   });
   const [senha, confirmacao] = useWatch({
      control,
      name: ["newPassword", "confirmPassword"],
   });
   const conferem = !!confirmacao && confirmacao === senha;

   const [visivel, setVisivel] = useState(false);
   const [salvando, setSalvando] = useState(false);
   const [saindo, setSaindo] = useState(false);
   /** `id` do campo em que se digita com o Caps Lock ligado. */
   const [capsLock, setCapsLock] = useState("");
   const lerCapsLock = (e: KeyboardEvent<HTMLFormElement>) =>
      setCapsLock(
         e.getModifierState("CapsLock") ? (e.target as HTMLElement).id : ""
      );
   const avisoCapsLock = (id: string) =>
      capsLock === id && (
         <span className="text-amber-700">Caps Lock ativado</span>
      );
   const travado = useRef(false);

   const route = useRouter();
   const { push } = useToast();
   const brasao = brasaoUrl(orgSigla);

   const liberar = () => {
      travado.current = false;
      setSalvando(false);
   };

   const handlePasswordChange = async (data: ChangePwdSchema) => {
      if (travado.current) return;
      travado.current = true;
      setSalvando(true);

      try {
         const result = await changePassword({ new_pwd: data.newPassword });

         if (!result.ok) {
            liberar();
            push({
               message: formatSaveError(
                  new ApiError(
                     result.message || "Erro ao alterar senha",
                     result.errors
                  ),
                  "Erro ao alterar senha",
                  { fields: { new_pwd: "Nova senha" } }
               ),
               type: "error",
            });
            return;
         }

         push({
            message: result.message || "Senha alterada com sucesso!",
            type: "success",
         });

         // Só a sessão renovada sai desta tela com certeza; nos demais casos o
         // proxy pode devolver a ela, e o botão não pode ficar preso.
         let renovada = false;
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
               renovada = true;
            }
         }

         if (!renovada) liberar();

         route.push("/");
      } catch (err: any) {
         liberar();
         push({
            message:
               // Estouro do prazo: o pedido pode ter chegado ao servidor.
               err?.name === "TimeoutError"
                  ? "O servidor demorou a responder e a senha pode já ter sido alterada. Volte ao login e entre com a nova senha; se não funcionar, use a anterior."
                  : err?.message || "Erro ao alterar senha. Tente novamente.",
            type: "error",
         });
      }
   };

   return (
      // Rota de página inteira, fora do (home): o `main` e o `h1` saem daqui.
      <main className="flex min-h-full flex-col items-center justify-center gap-4 p-4">
         {/* Mesma marca da barra superior do app. */}
         <div className="flex h-10 items-center gap-2">
            {brasao && (
               <img
                  src={brasao}
                  alt={`Brasão ${orgSigla.toUpperCase()}`}
                  className="h-10 w-10 shrink-0 object-contain drop-shadow-sm"
               />
            )}
            <span className="text-xl font-bold text-gray-800">
               FAT<span className="text-primary-600">CONTROL</span>
            </span>
         </div>

         <div className="border-t-primary-600 w-full max-w-sm space-y-5 rounded border border-t-3 border-slate-200 bg-white p-5 pb-3 shadow-sm sm:p-8 sm:pb-5">
            <div className="space-y-2">
               <h1 className="text-xl font-semibold text-gray-900">
                  Crie sua nova senha
               </h1>
               <p className="text-sm text-slate-600">
                  Ela substitui a senha provisória e será usada nos próximos
                  acessos.
               </p>
            </div>

            <form
               noValidate
               onSubmit={handleSubmit(handlePasswordChange)}
               // No `keydown` da própria tecla o estado ainda é o anterior.
               onKeyDown={(e) => e.key !== "CapsLock" && lerCapsLock(e)}
               onKeyUp={lerCapsLock}
               onBlur={() => setCapsLock("")}
            >
               <div className="space-y-2">
                  <Label htmlFor="newPassword" className="block font-semibold">
                     Nova senha
                  </Label>
                  <div className="relative">
                     <Input
                        id="newPassword"
                        {...register("newPassword", {
                           required: "Nova senha é obrigatória",
                           validate: (s) => {
                              if (!REGRAS[0].cumpre(s))
                                 return "A senha deve ter no mínimo 8 caracteres";
                              if ([...s].length > 128)
                                 return "A senha deve ter no máximo 128 caracteres";
                              return (
                                 REGRAS.every((regra) => regra.cumpre(s)) ||
                                 "A senha deve conter maiúsculas, minúsculas, números e caractere especial"
                              );
                           },
                           onChange: () => clearErrors(),
                        })}
                        type={visivel ? "text" : "password"}
                        className="pr-10"
                        autoComplete="new-password"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        aria-required
                        aria-invalid={!!errors.newPassword}
                        aria-describedby={
                           errors.newPassword
                              ? "newPassword-erro newPassword-exigencias"
                              : "newPassword-exigencias"
                        }
                     />
                     <button
                        type="button"
                        aria-label="Mostrar senhas"
                        aria-pressed={visivel}
                        aria-controls="newPassword confirmPassword"
                        // Sem isto o toque tira o foco (e o teclado) do campo.
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setVisivel((v) => !v)}
                        className="focus-visible:ring-primary-600 absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded text-slate-500 hover:text-slate-800 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                     >
                        {visivel ? (
                           <HiEye aria-hidden className="size-5" />
                        ) : (
                           <HiEyeOff aria-hidden className="size-5" />
                        )}
                     </button>
                  </div>
                  {/* Texto fixo: a lista muda a cada tecla. */}
                  <p id="newPassword-exigencias" hidden>
                     Exigências: {EXIGENCIAS}.
                  </p>
                  <ul
                     aria-label="Exigências da senha"
                     className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs"
                  >
                     {REGRAS.map((regra) => {
                        const feito = regra.cumpre(senha);
                        const Icone = feito
                           ? HiCheckCircle
                           : MdRadioButtonUnchecked;
                        return (
                           <li
                              key={regra.rotulo}
                              className={
                                 feito
                                    ? "flex items-center gap-1.5 text-gray-900"
                                    : "flex items-center gap-1.5 text-slate-600"
                              }
                           >
                              <Icone
                                 aria-hidden
                                 className={
                                    feito
                                       ? "size-3.5 shrink-0 text-emerald-700"
                                       : "size-3.5 shrink-0"
                                 }
                              />
                              {regra.rotulo}
                              <span className="sr-only">
                                 {feito ? ": cumprido" : ": pendente"}
                              </span>
                           </li>
                        );
                     })}
                  </ul>
               </div>
               {/* Altura reservada: a mensagem curta não empurra o resto. */}
               <div className="min-h-7 py-1.5">
                  {errors.newPassword && (
                     <p
                        id="newPassword-erro"
                        role="alert"
                        className="text-xs text-red-600"
                     >
                        {errors.newPassword.message}
                     </p>
                  )}
                  {/* Sempre montado, para o leitor de tela anunciar. */}
                  <p role="status" className="text-xs">
                     {!errors.newPassword && avisoCapsLock("newPassword")}
                  </p>
               </div>

               <div className="space-y-2">
                  <Label
                     htmlFor="confirmPassword"
                     className="block font-semibold"
                  >
                     Confirmar nova senha
                  </Label>
                  <Input
                     id="confirmPassword"
                     {...register("confirmPassword", {
                        required: "Confirmação de senha é obrigatória",
                        validate: (value, form) =>
                           value === form.newPassword ||
                           "As senhas não conferem",
                        onChange: () => clearErrors("confirmPassword"),
                        onBlur: () => {
                           if (getValues("confirmPassword"))
                              trigger("confirmPassword");
                        },
                     })}
                     type={visivel ? "text" : "password"}
                     autoComplete="new-password"
                     autoCapitalize="none"
                     autoCorrect="off"
                     spellCheck={false}
                     aria-required
                     aria-invalid={!!errors.confirmPassword}
                     aria-describedby={
                        errors.confirmPassword
                           ? "confirmPassword-erro"
                           : "confirmPassword-confere"
                     }
                  />
               </div>
               <div className="min-h-7 py-1.5">
                  {errors.confirmPassword && (
                     <p
                        id="confirmPassword-erro"
                        role="alert"
                        className="text-xs text-red-600"
                     >
                        {errors.confirmPassword.message}
                     </p>
                  )}
                  <p
                     id="confirmPassword-confere"
                     role="status"
                     className="text-xs text-emerald-700"
                  >
                     {!errors.confirmPassword &&
                        (conferem ? (
                           <span className="flex items-center gap-1.5">
                              <HiCheck
                                 aria-hidden
                                 className="size-4 shrink-0"
                              />
                              As senhas conferem
                           </span>
                        ) : (
                           avisoCapsLock("confirmPassword")
                        ))}
                  </p>
               </div>

               <div className="space-y-2 pt-2">
                  {/* `preventDefault` no `mousedown`: sair do campo mostraria o
                      erro, que empurra o botão antes do clique. */}
                  <Button
                     type="submit"
                     className="w-full"
                     onMouseDown={(e) => e.preventDefault()}
                     disabled={salvando}
                     aria-busy={salvando}
                  >
                     {salvando && <Spinner />}
                     {saindo
                        ? "Saindo…"
                        : salvando
                          ? "Salvando…"
                          : "Salvar e entrar"}
                  </Button>
                  {onCancel && (
                     <Button
                        variant="ghost"
                        size="sm"
                        className="w-full"
                        disabled={salvando}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={onCancel}
                     >
                        {cancelLabel}
                     </Button>
                  )}
               </div>
            </form>
         </div>
      </main>
   );
}
