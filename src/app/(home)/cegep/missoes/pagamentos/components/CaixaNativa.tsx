import type { InputHTMLAttributes } from "react";

/** O `HiCheck` branco, como imagem de fundo. */
const TRACO = {
   backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath fill='white' fill-rule='evenodd' clip-rule='evenodd' d='M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z'/%3E%3C/svg%3E")`,
};

type Props = Omit<
   InputHTMLAttributes<HTMLInputElement>,
   "type" | "checked" | "onChange" | "className" | "style"
> & {
   checked: boolean;
   /** Recusa a marcação sem perder o foco (`readOnly` não vale em caixa). */
   travada: boolean;
   onMarcar: (marcado: boolean) => void;
};

/**
 * A `Checkbox` de `ui` num `<input>` só, para as linhas: com mil na página, a
 * do Base UI pesa em cada render. O traço é o `HiCheck` de 16px; no contraste
 * forçado, que apagaria o traço branco, volta a caixa do sistema. Marcada, o
 * Flowbite pinta fundo e borda com a cor do texto (`!important`): por isso o
 * `text-primary`; e o traço mede 0,85em, daí a fonte que dá `1rem`.
 */
export function CaixaNativa({ checked, travada, onMarcar, ...resto }: Props) {
   return (
      <input
         {...resto}
         type="checkbox"
         checked={checked}
         onChange={(e) => {
            if (!travada) onMarcar(e.target.checked);
         }}
         aria-disabled={travada || undefined}
         style={checked ? TRACO : undefined}
         className="border-input text-primary focus-visible:ring-primary m-0 size-[20px] shrink-0 cursor-default appearance-none rounded border bg-gray-100 bg-center bg-no-repeat text-[length:calc(1rem/0.85)] outline-hidden focus:ring-0 focus:ring-offset-0 focus-visible:ring-2 focus-visible:ring-offset-2 aria-disabled:opacity-50 forced-colors:appearance-auto"
      />
   );
}
