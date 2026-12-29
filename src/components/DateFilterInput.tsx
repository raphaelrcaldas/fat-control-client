"use client";

import { useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";

/** Pausa na digitação antes de a data ir à URL. */
const COMMIT_DELAY_MS = 400;
/** Com `aoConcluir`, quem grava é a saída do campo, e não a pausa. */
const SEM_PAUSA_MS = 24 * 60 * 60 * 1000;

interface DateFilterInputProps {
   id: string;
   /** Valor vigente na URL. */
   value: string;
   min?: string;
   max?: string;
   /** Pinta o campo de erro (ex.: período invertido). */
   invalid?: boolean;
   /** Grava a data; devolve `false` se o valor não foi aceito. */
   onCommit: (value: string) => boolean;
   /**
    * A data digitada só vale no Enter ou ao sair do campo (a do calendário, na
    * hora). Para campo que recusa data: 25/12/2026 digitado devagar passa por
    * 25/12/2027, que ficaria no lugar do recusado.
    */
   aoConcluir?: boolean;
   /** Campo opcional: esvaziá-lo grava `""`. */
   limpavel?: boolean;
}

/**
 * Campo de data com rascunho local. Ligado direto à URL, o `value` só muda
 * quando a transição do `router.replace` comita — e a cada tecla o React
 * devolvia ao DOM a data antiga, reiniciando a edição por segmento: digitar
 * 15/05/2025 pelo teclado terminava em 2026-06-25 (medido no Chromium).
 *
 * O rascunho, o reconhecimento do eco das próprias gravações e o
 * realinhamento no fim da transição são os de `useCampoDaUrl`. Aqui fica o
 * que é do campo de data:
 * - A data vai à URL após uma pausa (`COMMIT_DELAY_MS`) ou no blur. Sem a
 *   pausa, cada data válida intermediária ("1" de "15" = dia 01) virava
 *   consulta e podia inverter o período por um instante. Quem valida é
 *   `onCommit` (só data completa e válida): recusada, nada é gravado.
 * - No blur, data aceita fica; recusada (ano pela metade) volta ao vigente.
 * - `min` e `max` não mudam com o foco no campo: a outra data do período chega
 *   à URL já com esta sendo digitada, e o Chromium descarta os segmentos
 *   teclados quando um deles muda (15/05 virava 05/05).
 * - Limpeza total (botão "Limpar" do calendário) não esvazia o filtro: o
 *   campo volta ao vigente. Limpar é pelo X do chip. Com `limpavel`, o campo
 *   esvaziado é um valor ("sem data") e vai a `onCommit`.
 */
export function DateFilterInput({
   id,
   value,
   min,
   max,
   invalid,
   onCommit,
   aoConcluir = false,
   limpavel = false,
}: DateFilterInputProps) {
   const [draft, digitar, limpar, { confirmar, reverter }] = useCampoDaUrl(
      value,
      onCommit,
      aoConcluir ? SEM_PAUSA_MS : COMMIT_DELAY_MS,
      // Data pela metade também chega como "": não é campo esvaziado.
      (v) => !limpavel || v !== ""
   );
   const teclando = useRef(false);

   const [limitesNoFoco, setLimitesNoFoco] = useState<{
      min?: string;
      max?: string;
   }>();
   const limites = limitesNoFoco ?? { min, max };

   return (
      <Input
         id={id}
         type="date"
         value={draft}
         min={limites.min}
         // Sem limite, o campo de data aceita ano com seis dígitos.
         max={limites.max ?? "9999-12-31"}
         onFocus={() => setLimitesNoFoco({ min, max })}
         onBlur={() => {
            setLimitesNoFoco(undefined);
            confirmar();
         }}
         onPointerDown={() => (teclando.current = false)}
         onKeyDown={(e) => {
            if (aoConcluir && e.key === "Enter") confirmar();
            // As demais teclas (espaço, Alt+seta) abrem o calendário.
            teclando.current =
               !e.altKey && /^(\d|Arrow.*|Backspace|Delete)$/.test(e.key);
         }}
         onChange={(e) => {
            // "" sem `badInput` = campo inteiro limpo, não segmento parcial.
            if (e.target.value === "" && !e.target.validity.badInput) {
               if (limpavel) {
                  limpar();
                  onCommit("");
               } else reverter();
               return;
            }
            digitar(e.target.value);
            if (aoConcluir && !teclando.current) confirmar();
         }}
         aria-invalid={invalid || undefined}
      />
   );
}
