"use client";

import type { AriaAttributes, MouseEvent } from "react";
import Link from "next/link";
import { HiExclamationCircle } from "react-icons/hi";
import { CampoMilitar } from "@/components/busca/CampoMilitar";
import { Spinner } from "@/components/ui/spinner";
import type { useComissAberto } from "@/hooks/queries";
import type { UserPublic } from "services/routes/users";
import { isoDateToString } from "utils/dateHandler";

const AVISO_ID = "militar-aviso";
const AVISO =
   "mt-2 flex min-h-[24px] flex-wrap items-center gap-x-1.5 text-xs xl:mt-0 xl:flex-nowrap xl:whitespace-nowrap";
const ACAO =
   "inline-flex min-h-[24px] cursor-pointer items-center font-semibold underline underline-offset-2";

/** Escolha do militar no cadastro, com o aviso de comissionamento aberto:
 *  ao lado do campo onde há largura, abaixo dele nas demais. */
export function CampoMilitarComiss({
   consulta,
   value,
   onChange,
   "aria-invalid": invalido,
   "aria-describedby": descricao,
   ...props
}: AriaAttributes & {
   id?: string;
   consulta: ReturnType<typeof useComissAberto>;
   value: UserPublic | null;
   onChange: (user: UserPublic) => void;
}) {
   const { aberto, falhou, isFetching, refetch } = consulta;
   const consultando = aberto === undefined && isFetching;
   const temAviso = !!aberto || falhou || consultando;

   async function tentarDeNovo(e: MouseEvent<HTMLButtonElement>) {
      if (isFetching) return;
      const botao = e.currentTarget;
      const peloTeclado = e.detail === 0;
      const { isSuccess } = await refetch();
      // O botão some com a resposta: o foco volta ao campo, salvo se a pessoa
      // já seguiu em frente.
      const foco = document.activeElement;
      const ficou =
         foco === botao || (foco === document.body && !botao.isConnected);
      if (isSuccess && peloTeclado && ficou)
         document.getElementById(props.id)?.focus();
   }

   return (
      <div className="relative">
         <CampoMilitar
            {...props}
            value={value}
            onChange={onChange}
            aria-invalid={aberto ? true : invalido}
            aria-describedby={
               [descricao, temAviso && AVISO_ID].filter(Boolean).join(" ") ||
               undefined
            }
         />
         {/* Sempre montado: leitor de tela só anuncia o que muda. */}
         <div
            id={AVISO_ID}
            role="status"
            className="xl:absolute xl:inset-y-0 xl:left-full xl:ml-3 xl:flex xl:w-max xl:items-center"
         >
            {aberto ? (
               <p className={`${AVISO} text-red-600`}>
                  {aberto.id === null ? (
                     "Já tem comissionamento aberto em outra unidade."
                  ) : (
                     <>
                        <span>
                           Já tem comissionamento aberto desde{" "}
                           {isoDateToString(aberto.data_ab)}.
                        </span>
                        {/* Nova aba: o que foi digitado fica. */}
                        <Link
                           href={`/cegep/comiss/${aberto.id}`}
                           target="_blank"
                           className={ACAO}
                        >
                           Abrir comissionamento
                           <span className="sr-only"> (abre em nova aba)</span>
                        </Link>
                     </>
                  )}
               </p>
            ) : falhou ? (
               // Corre como texto: no celular, ícone, frase e ação em duas linhas.
               <p className="mt-2 text-xs leading-5 text-gray-500 xl:mt-0 xl:whitespace-nowrap">
                  {isFetching ? (
                     <Spinner className="mr-1.5 inline-block size-3.5 align-[-3px]" />
                  ) : (
                     <HiExclamationCircle
                        aria-hidden
                        className="mr-1.5 inline size-3.5 align-[-3px]"
                     />
                  )}
                  Não foi possível verificar se há comissionamento aberto.{" "}
                  <button
                     type="button"
                     aria-disabled={isFetching}
                     aria-busy={isFetching}
                     onClick={tentarDeNovo}
                     className={`${ACAO} text-slate-900`}
                  >
                     {isFetching ? "Tentando novamente…" : "Tentar novamente"}
                  </button>
               </p>
            ) : (
               consultando && (
                  <p className={`${AVISO} text-gray-500`}>
                     <Spinner className="size-3.5" />
                     Verificando comissionamentos…
                  </p>
               )
            )}
         </div>
      </div>
   );
}
