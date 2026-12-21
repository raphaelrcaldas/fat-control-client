/**
 * Botões-ícone da edição inline, compartilhados por `EditableField`
 * (usuário) e `EditableTripField` (tripulante). Botão nativo de propósito:
 * o `Button` do Flowbite tem padding e altura que estouram o alvo de 24px.
 */

import type { Ref } from "react";
import clsx from "clsx";
import { Spinner } from "flowbite-react";
import { HiPencil, HiCheck, HiX } from "react-icons/hi";

/**
 * Base dos botões-ícone (lápis, salvar, cancelar): alvo de 24×24px em px
 * cravado (a raiz é 87,5%, `size-6` daria 21px), igual para mouse e dedo.
 * Foco em cinza neutro: o primary da 11GT é vermelho e leria como erro.
 */
const ICON_BTN =
   "grid size-[24px] shrink-0 place-items-center rounded transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-gray-600";

/** Lápis sempre visível — no toque não há hover para revelá-lo. */
export function FieldEditButton({
   label,
   onClick,
   ref,
}: {
   label: string;
   onClick: () => void;
   /** Permite devolver o foco ao lápis quando a edição fecha. */
   ref?: Ref<HTMLButtonElement>;
}) {
   return (
      <button
         ref={ref}
         type="button"
         onClick={onClick}
         onKeyDown={(e) => {
            // Enter segurado repete o clique e alternaria abre/fecha. Só o
            // Enter: Tab/setas seguradas têm de seguir funcionando.
            if (e.repeat && e.key === "Enter") e.preventDefault();
         }}
         title={`Editar ${label}`}
         aria-label={`Editar ${label}`}
         className={clsx(
            ICON_BTN,
            "text-gray-500 pointer-fine:hover:bg-gray-100 pointer-fine:hover:text-gray-900"
         )}
      >
         <HiPencil className="size-[16px]" />
      </button>
   );
}

/**
 * Salvar e cancelar. Durante o save os dois continuam no lugar (trocar por
 * um Spinner solto mudaria a largura da linha): só o ícone de salvar vira
 * Spinner. Sem `disabled` — ele tira o foco do botão e o joga no `body`;
 * em vez disso `aria-disabled` e o `onClick` neutralizado.
 *
 * `enterSaves` indica se o Enter salva no editor (no `SearchableSelect` o
 * Enter é da lista, então não salva) e só então o cita no `title`. O Esc
 * cancela em todos os tipos.
 */
export function FieldSaveCancel({
   onSave,
   onCancel,
   saving,
   enterSaves = true,
}: {
   onSave: () => void;
   onCancel: () => void;
   saving: boolean;
   enterSaves?: boolean;
}) {
   return (
      <>
         <button
            type="button"
            onClick={saving ? undefined : onSave}
            aria-disabled={saving}
            aria-busy={saving}
            title={
               saving ? "Salvando…" : enterSaves ? "Salvar (Enter)" : "Salvar"
            }
            aria-label={saving ? "Salvando…" : "Salvar"}
            className={clsx(
               ICON_BTN,
               "text-green-700 aria-disabled:cursor-not-allowed pointer-fine:hover:not-aria-disabled:bg-green-50"
            )}
         >
            {saving ? (
               <Spinner size="sm" color="primary" className="block" />
            ) : (
               <HiCheck className="size-[16px]" />
            )}
         </button>
         <button
            type="button"
            onClick={saving ? undefined : onCancel}
            aria-disabled={saving}
            title="Cancelar (Esc)"
            aria-label="Cancelar"
            className={clsx(
               ICON_BTN,
               "text-gray-500 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 pointer-fine:hover:not-aria-disabled:bg-gray-100"
            )}
         >
            <HiX className="size-[16px]" />
         </button>
      </>
   );
}
