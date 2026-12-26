"use client";

import { useId, type Ref } from "react";
import clsx from "clsx";

type SegmentedOption<T extends string> = {
   label: string;
   value: T;
   disabled?: boolean;
   title?: string;
   /** Cor da opção quando escolhida; sem ela, branco. */
   cor?: { bg: string; text: string };
};

type SegmentedControlProps<T extends string> = {
   options: SegmentedOption<T>[];
   value: T;
   onChange: (value: T) => void;
   /** Rótulo do grupo para leitor de tela — descreva a pergunta, não a resposta. */
   ariaLabel: string;
   className?: string;
   /** Acompanha o `sizing` dos campos ao lado. */
   sizing?: "sm" | "md";
   disabled?: boolean;
   /** Primeira opção disponível, para o formulário levar o foco ao erro. */
   ref?: Ref<HTMLInputElement>;
   /** `id` da mensagem de erro. */
   describedBy?: string;
};

/**
 * Escolha única entre poucas opções, no formato de trilho.
 *
 * Existe porque um recorte de conjunto ("Ativos" ou "Inativos") não é ação:
 * como botão sólido na cor da marca ele competia com o CTA da página, e como
 * `<select>` escondia atrás de um clique a informação de qual metade da lista
 * está na tela. O trilho mostra as opções e a escolhida ao mesmo tempo.
 *
 * São RADIOS num `fieldset`, não botões com `aria-pressed`: a decisão está
 * registrada em `QuadsToolbar` — botão de alternância finge escolha única, nada
 * no markup diz que as opções são faces da MESMA pergunta, e o teclado trata
 * cada uma como parada de Tab. Com radios o grupo vira uma parada só e as setas
 * passeiam entre as opções, de graça.
 *
 * A altura sai do `py`, do `p-0.5` e da borda do trilho: 42px no `md` e 34px no
 * `sm`, as mesmas dos inputs Flowbite que costumam ficar ao lado.
 */
export function SegmentedControl<T extends string>({
   options,
   value,
   onChange,
   ariaLabel,
   className,
   sizing = "md",
   disabled,
   ref,
   describedBy,
}: SegmentedControlProps<T>) {
   const name = useId();
   const primeira = options.find((option) => !option.disabled);

   return (
      <fieldset
         disabled={disabled}
         aria-describedby={describedBy}
         className={clsx(
            // `min-w-0`: fieldset nasce com `min-width: min-content` e sem isso
            // o `flex-1` das opções não encolhe.
            "group flex min-w-0 shrink-0 rounded border border-slate-200 bg-slate-50 p-0.5",
            className
         )}
      >
         <legend className="sr-only">{ariaLabel}</legend>

         {options.map((option) => (
            <label
               key={option.value}
               title={option.title}
               className={clsx(
                  "has-[:focus-visible]:outline-primary-600 flex flex-1 cursor-pointer items-center justify-center rounded px-3 font-medium whitespace-nowrap transition-colors select-none group-disabled:cursor-not-allowed group-disabled:opacity-60 has-[:focus-visible]:outline-[2px] has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:[outline-style:solid]",
                  sizing === "sm" ? "py-1.5 text-xs" : "py-2 text-sm",
                  value === option.value
                     ? [
                          "shadow-sm",
                          option.cor
                             ? [option.cor.bg, option.cor.text]
                             : "bg-white text-slate-900",
                       ]
                     : option.disabled
                       ? "cursor-not-allowed text-slate-400 line-through"
                       : "text-slate-500 hover:text-slate-800"
               )}
            >
               <input
                  ref={option === primeira ? ref : undefined}
                  type="radio"
                  name={name}
                  value={option.value}
                  checked={value === option.value}
                  disabled={option.disabled}
                  onChange={() => onChange(option.value)}
                  className="sr-only"
               />
               {option.label}
            </label>
         ))}
      </fieldset>
   );
}
