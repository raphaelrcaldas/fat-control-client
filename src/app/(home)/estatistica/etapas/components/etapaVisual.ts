/** O que a tabela e o detalhe mostram do mesmo jeito. */
import { FUNC_BORDO_ORDER } from "@/constants/tripulantes/funcoes";
import type {
   OIEtapaItem,
   TripEtapaItem,
} from "services/routes/estatistica/etapas";

// Tons 700/600: os 500 reprovam AA sobre as linhas tingidas.
export const REGIMES: Record<
   OIEtapaItem["reg"],
   { nome: string; cor: string }
> = {
   d: { nome: "Diurno", cor: "text-amber-700" },
   n: { nome: "Noturno", cor: "text-indigo-600" },
   v: { nome: "NVG", cor: "text-emerald-700" },
};

export const corEsfAer = (esfAer: string) =>
   esfAer.includes("COMAE")
      ? "text-blue-700"
      : esfAer.includes("COMPREP")
        ? "text-amber-700"
        : "text-slate-700";

/** Ordem das funções da unidade (as fora do catálogo no fim) e, na função, a
 *  posição a bordo. */
export function ordenarTripulantes(
   tripulantes: TripEtapaItem[],
   codigos: string[]
) {
   const peso = (func: string) => {
      const i = codigos.indexOf(func);
      return i < 0 ? codigos.length : i;
   };
   return [...tripulantes].sort(
      (a, b) =>
         peso(a.func) - peso(b.func) ||
         a.func.localeCompare(b.func) ||
         (FUNC_BORDO_ORDER[a.func_bordo] ?? 50) -
            (FUNC_BORDO_ORDER[b.func_bordo] ?? 50)
   );
}
