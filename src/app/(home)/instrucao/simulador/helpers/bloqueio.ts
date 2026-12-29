import {
   DATA_MIN,
   FIELD_LIMITS,
   dataMaxEtapa,
} from "@/app/(home)/estatistica/etapas/missao/context/validators";
import { MAX_PILOTOS } from "../types";
import { computeTvoo } from "./tvoo";

export type Bloqueio =
   | "data"
   | "ano"
   | "futura"
   | "rota"
   | "horarios"
   | "tempo"
   | "pousos"
   | "pilotos"
   | "tipo";

const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

const BLOQUEIO_LABEL: Record<Bloqueio, string> = {
   data: "data",
   ano: "ano da data",
   futura: "data posterior a hoje",
   rota: "origem e destino",
   horarios: "horários",
   tempo: "tempo de voo",
   pousos: "pousos",
   pilotos: "pilotos",
   tipo: "tipo de missão",
};

export const motivoBloqueio = (numero: number, bloqueio: Bloqueio) =>
   `Sessão ${numero} incompleta: ${BLOQUEIO_LABEL[bloqueio]}`;

/** Tudo que impede a sessão de ser gravada, na ordem dos campos. */
export function bloqueiosDaSessao({
   data,
   origem,
   destino,
   dep,
   arr,
   pousos,
   anoRef,
   pilotos,
   tipoMissaoId,
}: {
   data: string;
   origem: string;
   destino: string;
   dep: string;
   arr: string;
   pousos: number;
   /** Ano em que a sessão precisa cair; `null` = da janela inteira. */
   anoRef: number | null;
   pilotos: { funcBordo: string }[];
   tipoMissaoId: number | null | undefined;
}): Bloqueio[] {
   const tvoo = computeTvoo(dep, arr);
   const bloqueios: Bloqueio[] = [];
   // O input date aceita ano de 5+ dígitos (`20260-01-01`), que passaria nas
   // comparações de texto abaixo; a API só aceita `YYYY-MM-DD`.
   if (!DATA_ISO.test(data)) bloqueios.push("data");
   else if (anoRef !== null && data.slice(0, 4) !== String(anoRef))
      bloqueios.push("ano");
   // Sessão nova aceita qualquer ano a partir do piso: o `0202-09-20` passava
   // e o PUT voltava 422.
   else if (anoRef === null && data < DATA_MIN) bloqueios.push("ano");
   // Sessão registra voo que já aconteceu: a API recusa data futura.
   else if (data > dataMaxEtapa()) bloqueios.push("futura");
   if (origem.length !== 4 || destino.length !== 4) bloqueios.push("rota");
   if (!dep || !arr) bloqueios.push("horarios");
   else if (tvoo < 5 || tvoo % 5 !== 0) bloqueios.push("tempo");
   if (
      !Number.isInteger(pousos) ||
      pousos < 0 ||
      pousos > FIELD_LIMITS.pousos.max
   )
      bloqueios.push("pousos");
   if (pilotos.length !== MAX_PILOTOS || pilotos[0]?.funcBordo !== "1P")
      bloqueios.push("pilotos");
   if (!tipoMissaoId) bloqueios.push("tipo");
   return bloqueios;
}
