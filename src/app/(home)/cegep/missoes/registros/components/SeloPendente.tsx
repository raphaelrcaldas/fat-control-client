import clsx from "clsx";
import { SELO } from "./useSituacaoConfig";

/** Selo da missão pendente, nos tons de `Alert` `warning`. */
export function SeloPendente() {
   return (
      <span
         className={clsx(SELO, "border-amber-200 bg-amber-50 text-amber-800")}
      >
         Pendente
      </span>
   );
}
