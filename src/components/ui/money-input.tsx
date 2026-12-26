import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { formatCents, parseDigitsToCents } from "utils/financeiro";
import { Input } from "./input";

/** Coluna `Numeric(14, 2)` da API. */
const MAX_DIGITOS = 14;

/** Texto colado, se for um valor só: "25.426,80", "25426.8", "R$ 1.500". Outro
 *  texto (duas células, três casas) não entra: viraria um valor absurdo. */
function lerColado(texto: string): number | null {
   const valor = texto
      .trim()
      .match(
         /^(?:R\$\s*)?(\d{1,3}(?:[. \u00a0]\d{3})+|\d+)(?:[.,](\d{1,2}))?[.,;]?$/
      );
   if (!valor) return null;
   const digitos =
      valor[1].replace(/\D/g, "") + (valor[2] ?? "").padEnd(2, "0");
   return digitos.length <= MAX_DIGITOS ? Number(digitos) : null;
}

/** Valor em reais, guardado em centavos; `null` é campo vazio, que não é zero.
 *  Os dígitos entram pelos centavos: 1, 12, 123 viram 0,01, 0,12 e 1,23. */
export function MoneyInput({
   value,
   onChange,
   className,
   ...props
}: Omit<ComponentProps<"input">, "value" | "onChange" | "type"> & {
   value: number | null;
   onChange: (cents: number | null) => void;
}) {
   return (
      <div className="relative">
         <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs text-gray-500"
         >
            R$
         </span>
         <Input
            inputMode="numeric"
            autoComplete="off"
            placeholder="0,00"
            className={cn("pl-8 tabular-nums", className)}
            {...props}
            value={value === null ? "" : formatCents(value)}
            onPaste={(e) => {
               e.preventDefault();
               const cents = lerColado(e.clipboardData.getData("text"));
               if (cents !== null && !props.readOnly) onChange(cents);
            }}
            onChange={(e) => {
               const digitos = e.target.value.replace(/\D/g, "");
               const cents = parseDigitsToCents(digitos.slice(0, MAX_DIGITOS));
               // Apagar até zerar esvazia; senão "0,00" não sairia do campo.
               const apagou = (
                  e.nativeEvent as InputEvent
               ).inputType?.startsWith("delete");
               onChange(!digitos || (!cents && apagou) ? null : cents);
            }}
         />
      </div>
   );
}
