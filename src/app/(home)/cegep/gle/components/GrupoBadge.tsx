import clsx from "clsx";

import { GRUPO_A, grupoLetra } from "services/routes/cegep/gle";

/**
 * Grupo da localidade especial, sempre como letra.
 *
 * A distinção entre A e B **não pode depender só de cor** — a letra é o
 * dado, o tom é reforço. Os dois usam a escala slate porque nenhum dos dois
 * é alerta: A é grau maior, não perigo, e `red-*` é reservado a
 * perigo/exclusão/erro.
 */
export function GrupoBadge({ grupo }: { grupo: number }) {
   return (
      <span
         className={clsx(
            "inline-flex min-w-5 shrink-0 items-center justify-center rounded border px-1 text-xs leading-4.5 font-bold",
            grupo === GRUPO_A
               ? "border-slate-800 bg-slate-800 text-white"
               : "border-slate-300 bg-white text-slate-700"
         )}
         title={`Grupo ${grupoLetra(grupo)}`}
      >
         {grupoLetra(grupo)}
      </span>
   );
}
