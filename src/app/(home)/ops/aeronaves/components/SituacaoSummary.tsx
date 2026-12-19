"use client";

import clsx from "clsx";
import { MdFlightTakeoff } from "react-icons/md";
import type { AeronavePublic } from "services/routes/aeronaves";
import { SITUACOES, type SituacaoValue } from "../schemas/aeronaveSchema";

interface SituacaoSummaryProps {
   aeronaves: AeronavePublic[];
   selectedSituacao: SituacaoValue | null;
   onSelectSituacao: (situacao: SituacaoValue | null) => void;
}

// Botão precisa de foco visível e cursor de clique — sem isso, ao virar
// <button>, o browser não oferece nenhum affordance de interatividade.
const cardButtonBase =
   "w-full cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-1";

// Selecionado é calmo, mas inequívoco: borda de 1px num tom escuro (>= 3:1
// sobre o fundo da página — WCAG 1.4.11; a borda 500 dava 2,37:1 no verde),
// tinta leve e um degrau de sombra. Sem anel: o contorno de 3px saturado
// gritava, e o anel fica reservado ao foco por teclado, que assim continua
// distinguível. A borda continua com 1px para não mexer na geometria (o
// skeleton espelha 65,8px). Rótulo mais escuro e contagem em `font-bold`
// somam canais não cromáticos.
const cardTransition = "transition duration-200 ease-out";
const cardUnselected =
   "border-slate-200 bg-white shadow-sm hover:border-slate-300 hover:bg-slate-50/70";

export function SituacaoSummary({
   aeronaves,
   selectedSituacao,
   onSelectSituacao,
}: SituacaoSummaryProps) {
   // Os números são sempre o agregado da frota inteira — nunca do
   // resultado filtrado. Se encolhessem com o próprio filtro, o card
   // clicado viraria "1 de 1", perdendo o contexto do todo.
   const activeAeronaves = aeronaves.filter((a) => a.active);
   const totalActive = activeAeronaves.length;
   const totalInactive = aeronaves.length - totalActive;

   const counts = SITUACOES.map((situacao) => ({
      ...situacao,
      count: activeAeronaves.filter((a) => a.sit === situacao.value).length,
   }));

   return (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
         {/* Total — funciona como "limpar filtro" */}
         <button
            type="button"
            onClick={() => onSelectSituacao(null)}
            aria-pressed={selectedSituacao === null}
            // O rótulo visível é a métrica ("Ativas"), mas a ação é limpar o
            // filtro e mostrar a frota inteira — inclusive as inativas. O
            // nome acessível PRECISA começar pelo texto visível (WCAG 2.5.3,
            // "Label in Name"), senão comando de voz por "Ativas" não acha o
            // botão e o leitor de tela anuncia algo que não está na tela. Por
            // isso o complemento é `sr-only` depois do número, e não um
            // `aria-label` que substituiria o texto visível.
            title="Mostrar toda a frota"
            className={clsx(
               cardButtonBase,
               cardTransition,
               "flex items-center justify-between rounded border px-3 py-2.5",
               selectedSituacao === null
                  ? "border-primary-600 bg-primary-50/50 shadow"
                  : cardUnselected
            )}
         >
            <div className="min-w-0">
               <p
                  className={clsx(
                     "text-[11px] font-medium tracking-wide uppercase",
                     selectedSituacao === null
                        ? "text-gray-900"
                        : "text-gray-600"
                  )}
               >
                  Ativas
               </p>
               <p
                  className={clsx(
                     "mt-0.5 text-2xl text-gray-900",
                     selectedSituacao === null ? "font-bold" : "font-semibold"
                  )}
               >
                  {totalActive}
                  {totalInactive > 0 && (
                     <span className="ml-1 text-sm font-normal text-gray-600">
                        / {aeronaves.length}
                     </span>
                  )}
                  <span className="sr-only">: mostrar toda a frota</span>
               </p>
            </div>
            <MdFlightTakeoff className="h-5 w-5 shrink-0 text-gray-400" />
         </button>

         {/* Per situation */}
         {counts.map((item) => {
            const Icon = item.icon;
            const isSelected = selectedSituacao === item.value;
            return (
               <button
                  type="button"
                  key={item.value}
                  onClick={() =>
                     onSelectSituacao(isSelected ? null : item.value)
                  }
                  aria-pressed={isSelected}
                  className={clsx(
                     cardButtonBase,
                     cardTransition,
                     "relative flex items-center justify-between overflow-hidden rounded border px-3 py-2.5",
                     // Estado selecionado: ver o comentário de `cardTransition`.
                     isSelected
                        ? [item.summarySelected, "shadow"]
                        : cardUnselected
                  )}
               >
                  <span
                     className={clsx(
                        "absolute top-0 bottom-0 left-0 transition-[width] duration-200 ease-out",
                        isSelected ? "w-1.5" : "w-1",
                        item.accent
                     )}
                     aria-hidden="true"
                  />
                  <div className="min-w-0 pl-1">
                     <p
                        className={clsx(
                           "text-[11px] font-medium tracking-wide uppercase",
                           isSelected ? "text-gray-900" : "text-gray-600"
                        )}
                     >
                        {item.labelPlural}
                     </p>
                     <p
                        className={clsx(
                           "mt-0.5 text-2xl text-gray-900",
                           isSelected ? "font-bold" : "font-semibold"
                        )}
                     >
                        {item.count}
                     </p>
                  </div>
                  <Icon className={`h-5 w-5 shrink-0 ${item.iconColor}`} />
               </button>
            );
         })}
      </div>
   );
}
