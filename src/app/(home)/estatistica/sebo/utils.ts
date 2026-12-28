import {
   daysUntil,
   isoDateToString,
   minutesToTime,
} from "@/../utils/dateHandler";
import { cn } from "@/lib/utils";
import { getCardValidity } from "utils/cardValidity";

export interface SeboStats {
   media: string;
   mediaRaw: number;
   max: string;
   min: string;
}

/** Estatísticas (mín/média/máx) das horas de voo. */
export function computeSeboStats(horas: number[]): SeboStats | null {
   if (horas.length === 0) return null;
   const media = horas.reduce((soma, h) => soma + h, 0) / horas.length;
   return {
      media: minutesToTime(Math.round(media)),
      mediaRaw: media,
      max: minutesToTime(Math.max(...horas)),
      min: minutesToTime(Math.min(...horas)),
   };
}

/**
 * Eixo do gráfico, em minutos, com marcas em horas cheias: passo "redondo" que
 * rende até 6 marcas, cobrindo também o topo da faixa de tolerância.
 */
export function eixoHoras(horas: number[], media: number, margem: number) {
   const topo = Math.max(...horas, media * (1 + margem / 100), 60);
   const passoHoras =
      [1, 2, 5, 10, 20, 25, 50, 100].find((p) => topo / 60 / p <= 6) ?? 200;
   const passo = passoHoras * 60;
   return { max: Math.ceil(topo / passo) * passo, passo };
}

/** "111% acima da média". Sem média (ninguém voou), todos estão nela. */
export function compararComMedia(horas: number, media: number): string {
   const pct = media ? Math.round(((horas - media) / media) * 100) : 0;
   if (pct === 0) return "na média";
   return `${Math.abs(pct)}% ${pct > 0 ? "acima" : "abaixo"} da média`;
}

/* Só a exceção (alerta, vencido, sem data) ganha fundo: com o "em dia" também
   preenchido, dezenas de badges abafavam os poucos que pedem atenção. */
const COR_ALERTA = {
   empty: "bg-slate-200 text-slate-700",
   danger: "bg-red-600 font-semibold text-white",
   warn: "bg-yellow-400 font-semibold text-slate-800",
   ok: "text-slate-700",
};

const DATE_BADGE_BASE = "inline-block rounded px-1.5 py-0.5";

/** `neutro` (inativo): mesma caixa, sem cor nem dica de vencimento. */
export function getDateBadgeClasses(iso: string | null, neutro = false) {
   if (neutro) return cn(DATE_BADGE_BASE, "text-slate-700");
   return cn(DATE_BADGE_BASE, "cursor-help", COR_ALERTA[getCardValidity(iso)]);
}

export function getDateTooltip(iso: string | null, label: string): string {
   if (!iso) return `${label} não informado`;
   const diff = daysUntil(iso);
   const formatted = isoDateToString(iso);
   if (diff < 0)
      return `${label} vencido há ${Math.abs(diff)} dias (${formatted})`;
   if (diff === 0) return `${label} vence hoje (${formatted})`;
   return `${label} vence em ${diff} dias (${formatted})`;
}

/** DSV (dias sem voar). `neutro`: inativo ou quem não desadapta. */
export function getDsvBadgeClasses(value: number | null, neutro = false) {
   const cor = neutro
      ? "ok"
      : value === null
        ? "empty"
        : value > 45
          ? "danger"
          : value > 30
            ? "warn"
            : "ok";
   return cn(
      "inline-block min-w-9 rounded px-1.5 py-0.5 text-center",
      COR_ALERTA[cor]
   );
}

/* Cor da etiqueta de operacionalidade, a mesma do botão do filtro ligado (a
   borda só aparece nele). */
const COR_OPER: Record<string, string> = {
   in: "border-red-300 bg-red-100 text-red-700 hover:bg-red-100",
   op: "border-yellow-300 bg-yellow-100 text-yellow-700 hover:bg-yellow-100",
   ba: "border-orange-300 bg-orange-100 text-orange-700 hover:bg-orange-100",
   al: "border-green-300 bg-green-100 text-green-700 hover:bg-green-100",
};

export const corOper = (oper: string) =>
   COR_OPER[oper.toLowerCase()] ?? "bg-slate-100 text-slate-700";
