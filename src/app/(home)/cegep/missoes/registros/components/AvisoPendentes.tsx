import { useId, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { HiChevronDown, HiExclamation } from "react-icons/hi";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useMissoesPendentes } from "@/hooks/queries/useMissoes";
import type { Missao } from "services/routes/cegep/missoes";
import { daysUntil, formatPeriodoCurto } from "utils/dateHandler";
import { contar } from "utils/plural";

/** Dias desde o regresso, pela data local e sem a hora; negativo é futuro. */
const diasDesde = (regres: string) => 0 - daysUntil(regres.split("T")[0]);

const haQuanto = (dias: number) =>
   dias === 0 ? "hoje" : `há ${contar(dias, ["dia", "dias"])}`;

/** Barra âmbar à esquerda, por dentro para o cartão das abas não recortá-la. */
const BARRA = "shadow-[inset_3px_0_var(--color-amber-500)]";

/** Missões pendentes no topo da lista de Registros: uma linha que abre a relação, da
 *  mais antiga para a mais nova pelo regresso. */
export function AvisoPendentes() {
   const { data, isError, errorUpdateCount, isFetching, refetch } =
      useMissoesPendentes();
   const [aberto, setAberto] = useState(false);
   const painelId = useId();

   // Sem nenhuma em tela, a falha não pode parecer "não há pendentes". Sem
   // dado, a nova tentativa volta a `pending` e zera o `isError`: o contador de
   // erros mantém o aviso (e o foco no botão) até vir a resposta.
   const semResposta = data
      ? isError && data.total === 0
      : errorUpdateCount > 0;
   if (semResposta)
      return (
         <StaleNotice
            role="alert"
            className="mx-3 mt-3"
            message="Não foi possível verificar as missões pendentes"
            onRetry={refetch}
            retrying={isFetching}
         />
      );

   if (!data?.total) return null;

   const { total } = data;
   const missoes = data.items.toSorted(
      (a, b) => a.regres.localeCompare(b.regres) || a.id! - b.id!
   );
   const contagem = contar(total, ["missão pendente", "missões pendentes"]);
   // Acima do teto da API, a mais antiga ficou de fora.
   const antiga = total > missoes.length ? undefined : missoes[0];
   const diasDaAntiga = antiga ? diasDesde(antiga.regres) : -1;

   return (
      <>
         {isError && (
            <StaleNotice
               className="mx-3 mt-3"
               message="Não foi possível atualizar as missões pendentes"
               onRetry={refetch}
               retrying={isFetching}
            />
         )}
         <button
            type="button"
            onClick={() => setAberto((v) => !v)}
            aria-expanded={aberto}
            aria-controls={painelId}
            className={clsx(
               "focus-visible:outline-primary-600 mt-3 flex min-h-10 w-full items-center gap-2 border-y border-slate-200 bg-white px-3 py-2 text-left text-xs hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2",
               BARRA,
               // Abrir é também o jeito de parar o pisca.
               !aberto && "animate-aviso-blink hover:animate-none"
            )}
         >
            <HiExclamation
               aria-hidden
               className="size-4 shrink-0 text-amber-600"
            />
            <span className="font-semibold text-slate-900">{contagem}</span>
            {antiga && diasDaAntiga >= 0 && (
               <span className="min-w-0 truncate text-slate-600 max-sm:hidden">
                  Mais antiga: {antiga.tipo_doc.toUpperCase()} {antiga.n_doc},
                  regresso {haQuanto(diasDaAntiga)}
               </span>
            )}
            <span className="ml-auto flex shrink-0 items-center gap-1 font-semibold text-slate-900">
               {aberto ? "Ocultar" : "Ver"}
               <HiChevronDown
                  aria-hidden
                  className={clsx(
                     "size-4 transition-transform",
                     aberto && "rotate-180"
                  )}
               />
            </span>
         </button>

         <div
            id={painelId}
            hidden={!aberto}
            className={clsx("border-b border-slate-200 bg-slate-50/50", BARRA)}
         >
            <ul className="divide-y divide-slate-100">
               {missoes.map((missao) => (
                  <li key={missao.id}>
                     <LinhaPendente missao={missao} />
                  </li>
               ))}
            </ul>
            {total > missoes.length && (
               <p className="px-3 py-2 text-xs text-slate-600 sm:pl-9">
                  Mostrando as {missoes.length} mais recentes
               </p>
            )}
         </div>
      </>
   );
}

/** Uma missão: três linhas no celular, colunas de `sm` para cima. */
function LinhaPendente({ missao }: { missao: Missao }) {
   const dias = diasDesde(missao.regres);

   return (
      <Link
         href={`/cegep/missoes/${missao.id}`}
         prefetch={false}
         className="focus-visible:outline-primary-600 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:-outline-offset-2 sm:grid-cols-[5rem_minmax(0,1fr)_8.5rem_5.5rem_6rem] sm:pl-9"
      >
         <span className="font-semibold whitespace-nowrap text-slate-900 uppercase">
            {missao.tipo_doc} {missao.n_doc}
         </span>
         <span
            className="truncate uppercase max-sm:col-span-2 max-sm:row-start-2"
            title={missao.desc?.toUpperCase()}
         >
            {missao.desc}
         </span>
         <span className="tabular-nums max-sm:row-start-3">
            {formatPeriodoCurto(missao.afast, missao.regres)}
         </span>
         <span className="tabular-nums max-sm:col-start-2 max-sm:row-start-3 max-sm:text-right">
            {contar(missao.users?.length ?? 0, ["militar", "militares"])}
         </span>
         <span className="text-right font-medium text-slate-900 tabular-nums max-sm:col-start-2 max-sm:row-start-1">
            {dias < 0 ? "não regressou" : haQuanto(dias)}
         </span>
      </Link>
   );
}
