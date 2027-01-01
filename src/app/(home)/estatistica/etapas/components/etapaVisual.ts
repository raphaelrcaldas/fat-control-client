/** O que a tabela e o detalhe mostram do mesmo jeito. */
import type { IconType } from "react-icons";
import { GiOwl } from "react-icons/gi";
import { HiMoon, HiSun } from "react-icons/hi";
import { FUNC_BORDO_ORDER } from "@/constants/tripulantes/funcoes";
import type {
   EtapaItem,
   OIEtapaItem,
   TripEtapaItem,
} from "services/routes/estatistica/etapas";
import { compareByAntiguidade } from "utils/sortByAntiguidade";

// Tons 700/600: os 500 reprovam AA sobre as linhas tingidas.
export const REGIMES: Record<
   OIEtapaItem["reg"],
   { nome: string; cor: string; Icone: IconType }
> = {
   d: { nome: "Diurno", cor: "text-amber-700", Icone: HiSun },
   n: { nome: "Noturno", cor: "text-indigo-600", Icone: HiMoon },
   v: { nome: "NVG", cor: "text-emerald-700", Icone: GiOwl },
};

/** Verificações que faltam à etapa. */
export const pendencias = ({
   sagem,
   parte1,
}: Pick<EtapaItem, "sagem" | "parte1">) =>
   [!sagem && "SAGEM", !parte1 && "Parte 1"].filter(Boolean) as string[];

export const corEsfAer = (esfAer: string) =>
   esfAer.includes("COMAE")
      ? "text-blue-700"
      : esfAer.includes("COMPREP")
        ? "text-amber-700"
        : "text-slate-700";

/** Ordem das funções da unidade (as fora do catálogo no fim) e, na função, a
 *  posição a bordo; na mesma posição, a antiguidade. */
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
            (FUNC_BORDO_ORDER[b.func_bordo] ?? 50) ||
         compareByAntiguidade(a, b)
   );
}

/** Etapas do mesmo dia (Zulu), na ordem em que vieram. */
export function porDia(etapas: EtapaItem[]) {
   const dias = new Map<string, EtapaItem[]>();
   for (const e of etapas) {
      const dia = dias.get(e.data);
      if (dia) dia.push(e);
      else dias.set(e.data, [e]);
   }
   return [...dias];
}
