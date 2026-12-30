"use client";

import { useEffect, useRef } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import clsx from "clsx";
import { HiExclamation } from "react-icons/hi";
import { Button } from "@/components/ui/button";
import type { PagamentosTotais } from "services/routes/cegep/financeiro";
import { realCurrency, umaCasa } from "utils/financeiro";
import { contar, plural } from "utils/plural";

const MOLDURA = "mt-2 border-b border-slate-200 px-3 py-2";
const VAZIO = "animate-pulse rounded bg-slate-200 text-transparent select-none";
/** Camada que só reserva altura, embaixo da que se vê. */
const RESERVA = "invisible [grid-area:1/1]";

/**
 * Valores largos (acima dos de hoje) e a frase mais longa: é por eles que o bloco
 * mede a altura, igual em todos os estados (a lista embaixo não se mexe).
 */
const MAIORES: PagamentosTotais = {
   diarias: { quantidade: 9999, valor: 999999.99, diarias: 9999 },
   representacao: { quantidade: 9999, valor: 999999.99 },
   comissionados: { quantidade: 9999 },
   custo: { invalidos: 0, desatualizados: 0 },
};
const MAIORES_COM_AVISO: PagamentosTotais = {
   ...MAIORES,
   custo: { invalidos: 9999, desatualizados: 9999 },
};

/** A frase sob os valores: de onde eles vêm e o que pede atenção. */
function frase({
   diarias,
   representacao,
   comissionados,
   custo,
}: PagamentosTotais) {
   const fora = comissionados.quantidade;
   const { invalidos, desatualizados } = custo;
   if (fora && !diarias.quantidade && !representacao.quantidade) {
      return fora === 1
         ? "O único registro do filtro é de comissionado, que não entra nestes valores."
         : `Os ${fora} registros do filtro são de comissionados, que não entram nestes valores.`;
   }
   if (!invalidos && !desatualizados) {
      return (
         "Valores de todos os registros do filtro, em todas as páginas, não só desta." +
         (fora ? ` Comissionados (${fora}) não entram.` : "")
      );
   }
   const alcance = `todo o filtro${fora ? ", sem comissionados" : ""}.`;
   const zero = plural(invalidos, ["conta como zero", "contam como zero"]);
   if (invalidos && desatualizados) {
      return `Todo o filtro${fora ? ", sem comissionados" : ""}. Custo inválido em ${invalidos} (${zero}), desatualizado em ${desatualizados}.`;
   }
   return invalidos
      ? `Valores de ${alcance} ${invalidos} com custo inválido ${zero}.`
      : `Valores de ${alcance} ${desatualizados} com custo desatualizado ${plural(desatualizados, ["entra como gravado", "entram como gravados"])}.`;
}

function Frase({ totais }: { totais: PagamentosTotais }) {
   const { invalidos, desatualizados } = totais.custo;
   if (!invalidos && !desatualizados) return frase(totais);
   return (
      // O vermelho é do custo sem valor; desatualizado é só atenção.
      <span className={invalidos ? "text-red-700" : "text-amber-800"}>
         <HiExclamation
            aria-hidden
            className={clsx(
               "mr-1 inline size-4 align-top",
               invalidos ? "text-red-500" : "text-amber-500"
            )}
         />
         {frase(totais)}
      </span>
   );
}

/** Um dos dois valores. Sem `quantidade`, o lugar dele. */
function Indicador({
   rotulo,
   quantidade,
   valor,
   diarias,
   comDiarias,
}: {
   rotulo: string;
   quantidade?: number;
   valor?: number;
   diarias?: number;
   comDiarias?: boolean;
}) {
   const carregando = quantidade === undefined;
   return (
      // Abaixo de `md`: o rótulo numa linha própria, para o nome por extenso
      // não empurrar o valor; embaixo, a contagem e o valor.
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-2 md:grid-cols-[auto_auto] md:content-start md:justify-start">
         <dt className="col-span-2 text-xs font-bold text-slate-500 uppercase">
            {rotulo}
         </dt>
         {/* Os números do lugar reservado não são para ler. */}
         <dd
            aria-hidden={carregando || undefined}
            className="col-start-2 text-right text-base font-bold whitespace-nowrap tabular-nums md:col-start-1 md:row-start-2 md:text-left"
         >
            <span
               className={clsx(
                  carregando
                     ? VAZIO
                     : quantidade === 0
                       ? "text-slate-500"
                       : "text-slate-900"
               )}
            >
               {realCurrency(valor ?? 50000)}
            </span>
         </dd>
         <dd
            aria-hidden={carregando || undefined}
            className="col-start-1 row-start-2 text-xs text-slate-600 tabular-nums md:col-start-2"
         >
            <span className={clsx(carregando && VAZIO)}>
               {contar(quantidade ?? 40, ["registro", "registros"])}
               {comDiarias &&
                  ` · ${umaCasa(diarias ?? 100)} ${plural(diarias ?? 100, ["diária", "diárias"])}`}
            </span>
         </dd>
      </div>
   );
}

function Valores({
   totais,
   className,
}: {
   totais?: PagamentosTotais;
   className: string;
}) {
   return (
      <dl
         aria-hidden={className === RESERVA || undefined}
         className={clsx(
            "flex flex-col gap-1 md:flex-row md:flex-wrap md:content-start md:gap-x-8",
            className
         )}
      >
         <Indicador rotulo="Diárias" comDiarias {...totais?.diarias} />
         <Indicador
            rotulo="Gratificação de Representação"
            {...totais?.representacao}
         />
      </dl>
   );
}

/** Os dois valores e a frase, sobre as reservas de altura. */
function Corpo({ totais }: { totais?: PagamentosTotais }) {
   return (
      <>
         <div className="grid">
            <Valores totais={MAIORES} className={RESERVA} />
            <Valores totais={totais} className="[grid-area:1/1]" />
         </div>
         <div className="mt-1 grid text-xs text-slate-500">
            {[MAIORES, MAIORES_COM_AVISO].map((maior, i) => (
               <p key={i} aria-hidden className={RESERVA}>
                  <Frase totais={maior} />
               </p>
            ))}
            <p className="[grid-area:1/1]">
               {totais ? (
                  <Frase totais={totais} />
               ) : (
                  "Somando o filtro inteiro…"
               )}
            </p>
         </div>
      </>
   );
}

/** Lugar dos indicadores antes de a lista chegar. */
export function EsqueletoIndicadores() {
   return (
      <div className={MOLDURA}>
         <Corpo />
      </div>
   );
}

/** O que o leitor de tela ouve quando os valores chegam. */
export function resumoDosTotais(totais: PagamentosTotais): string {
   const { diarias, representacao } = totais;
   const valor = (v: typeof representacao) =>
      `${realCurrency(v.valor)}, ${contar(v.quantidade, ["registro", "registros"])}`;
   return `Diárias: ${valor(diarias)}. Gratificação de Representação: ${valor(representacao)}. ${frase(totais)}`;
}

/**
 * Valores de diárias e de gratificação de representação de todas as linhas do
 * filtro, vindos da API. São relatórios separados: não há total dos dois. Não
 * dependem da página nem da seleção.
 */
export function Indicadores({
   consulta,
}: {
   consulta: UseQueryResult<PagamentosTotais>;
}) {
   const { data, isError, errorUpdatedAt, isFetching, refetch } = consulta;
   const secaoRef = useRef<HTMLElement>(null);
   const tentouRef = useRef(false);
   // Durante a nova tentativa o React Query volta a "pendente": sem isto o
   // botão sairia da tela, levando o foco.
   const falhou = isError || (!data && errorUpdatedAt > 0);

   // Deu certo: o botão some, e o foco vai para o bloco.
   useEffect(() => {
      if (falhou || !data || !tentouRef.current) return;
      tentouRef.current = false;
      const foco = document.activeElement;
      if (foco === document.body || secaoRef.current?.contains(foco)) {
         secaoRef.current?.focus({ preventScroll: true });
      }
   }, [falhou, data]);

   return (
      <section
         ref={secaoRef}
         tabIndex={-1}
         aria-label="Totais do filtro"
         aria-busy={isFetching}
         className={clsx(
            MOLDURA,
            "focus-visible:outline-primary-600 transition-opacity focus-visible:outline-2 focus-visible:-outline-offset-2",
            data && isFetching && "opacity-50"
         )}
      >
         {falhou ? (
            <div className="grid">
               <div aria-hidden className={RESERVA}>
                  <Corpo />
               </div>
               <div
                  role="alert"
                  className="flex flex-wrap content-center items-center gap-x-3 gap-y-1 text-xs text-slate-600 [grid-area:1/1]"
               >
                  Não foi possível somar o filtro. A lista abaixo não foi
                  afetada.
                  <Button
                     variant="outline"
                     size="xs"
                     onClick={() => {
                        tentouRef.current = true;
                        refetch();
                     }}
                     disabled={isFetching}
                     aria-busy={isFetching}
                  >
                     Tentar de novo
                  </Button>
               </div>
            </div>
         ) : (
            <Corpo totais={data} />
         )}
      </section>
   );
}
