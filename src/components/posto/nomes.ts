import { getPostoByShort } from "@/constants/militar/postos";
import type { CodigoInsignia } from "./desenhos";

/** Posto por extenso, com inicial maiúscula. */
export function nomeDoPosto(codigo: CodigoInsignia): string {
   const long = getPostoByShort(codigo)?.long ?? codigo;
   return long.charAt(0).toUpperCase() + long.slice(1);
}
