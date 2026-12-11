import type { Pernoite } from "services/routes/cegep/missoes";
import {
   addDays,
   dateToIso,
   daysInclusive,
   extractDate,
   formatDayMonthShort,
   isoStrToDate,
} from "@/../utils/dateHandler";
import type { CorCidade } from "./coresPernoites";

/**
 * Classificação de cada data da missão para a faixa do período.
 *
 * Segue o cálculo das diárias (`c`/`d`): o pernoite paga do início ao
 * penúltimo dia, e o dia de transição já é do pernoite seguinte. Assim, o dia
 * pago fica cheio na cor da cidade; a meia diária no último dia, contornada;
 * o regresso sem meia diária fica neutro; e a data que nenhum pernoite cobre
 * é lacuna. Gratificação (`g`) paga também o regresso, o que a faixa não
 * distingue.
 *
 * Alerta: sobreposição e, em missão nacional, primeiro dia de pernoite que
 * repete a cidade do anterior e pernoite sem noite fora do último (as regras
 * de `encadeamentoPernoites.ts`, que a internacional dispensa).
 */
export type EstadoDia = "pago" | "meia" | "regresso" | "lacuna";

type PernoiteDia = Pick<
   Pernoite,
   "data_ini" | "data_fim" | "cidade_id" | "cidade" | "meia_diaria"
>;

export type Dia<P extends PernoiteDia = PernoiteDia> = {
   iso: string;
   estado: EstadoDia;
   cor?: CorCidade;
   alerta: boolean;
   /** O que ocupa a data, sem a data: cidade, "regresso", "sem pernoite". */
   rotulo: string;
   /** Pernoites que pagam a data (os mesmos objetos recebidos). */
   pernoites: P[];
};

// Missão muito longa ainda cabe, quebrando linha; acima disso o período
// digitado é quase certamente erro e a faixa não ajuda.
export const MAX_DIAS = 120;

const nome = (p: PernoiteDia) => `${p.cidade?.nome}, ${p.cidade?.uf}`;

export function classificarDias<P extends PernoiteDia>(
   pnts: P[],
   afast: string,
   regres: string,
   cores: Map<number, CorCidade>,
   { internacional = false }: { internacional?: boolean } = {}
): Dia<P>[] {
   const inicio = afast ? extractDate(afast) : "";
   const fim = regres ? extractDate(regres) : "";
   const total = daysInclusive(inicio, fim);
   if (!total || total > MAX_DIAS) return [];

   const validos = pnts
      .filter((p) => p.data_ini && p.data_fim && p.data_fim >= p.data_ini)
      .toSorted(
         (a, b) =>
            a.data_ini.localeCompare(b.data_ini) ||
            a.data_fim.localeCompare(b.data_fim)
      );
   const repeticoes = new Set(
      (internacional ? [] : validos)
         .filter((p, i) => i > 0 && validos[i - 1].cidade_id === p.cidade_id)
         .map((p) => p.data_ini)
   );
   const ultimo = validos.reduce<P | undefined>(
      (max, p) =>
         !max ||
         p.data_fim > max.data_fim ||
         (p.data_fim === max.data_fim && p.data_ini > max.data_ini)
            ? p
            : max,
      undefined
   );
   const semNoiteIndevido = new Set(
      internacional || inicio === fim
         ? []
         : validos
              .filter(
                 (p) =>
                    p.data_ini === p.data_fim &&
                    !(p === ultimo && p.meia_diaria)
              )
              .map((p) => p.data_ini)
   );
   const base = isoStrToDate(inicio);

   return Array.from({ length: total }, (_, i): Dia<P> => {
      const iso = dateToIso(addDays(base, i));
      const pagos = validos.filter(
         (p) => p.data_ini <= iso && iso < p.data_fim
      );
      const meia = validos.find((p) => p.data_fim === iso && p.meia_diaria);
      const alerta =
         pagos.length > 1 || repeticoes.has(iso) || semNoiteIndevido.has(iso);

      if (pagos.length > 0) {
         return {
            iso,
            estado: "pago",
            cor: cores.get(pagos[0].cidade_id),
            alerta,
            rotulo: pagos.map(nome).join(" + "),
            pernoites: pagos,
         };
      }
      if (meia) {
         return {
            iso,
            estado: "meia",
            cor: cores.get(meia.cidade_id),
            alerta,
            rotulo: `${nome(meia)} · meia diária`,
            pernoites: [meia],
         };
      }
      if (iso === fim) {
         return {
            iso,
            estado: "regresso",
            alerta,
            rotulo: "regresso",
            pernoites: [],
         };
      }
      return {
         iso,
         estado: "lacuna",
         alerta,
         rotulo: "sem pernoite",
         pernoites: [],
      };
   });
}

/** Por que a faixa não é desenhada, ou `null` quando ela é. */
export function motivoSemFaixa(afast: string, regres: string): string | null {
   if (!afast || !regres)
      return "Informe o afastamento e o regresso para ver o período.";
   const total = daysInclusive(extractDate(afast), extractDate(regres));
   if (!total) return "O regresso está antes do afastamento: confira as datas.";
   if (total > MAX_DIAS)
      return `Período de ${total} dias: a faixa mostra até ${MAX_DIAS}. Confira as datas.`;
   return null;
}

/**
 * Sequências de dias sem pernoite, com as datas do pernoite que as preenche:
 * do primeiro dia ao seguinte ao último (o dia de transição).
 */
export function lacunas(
   dias: Dia[]
): { de: string; ate: string; data_ini: string; data_fim: string }[] {
   const runs: {
      de: string;
      ate: string;
      data_ini: string;
      data_fim: string;
   }[] = [];
   for (let i = 0; i < dias.length; i++) {
      if (dias[i].estado !== "lacuna") continue;
      if (i > 0 && dias[i - 1].estado === "lacuna") continue;
      let j = i;
      while (j < dias.length - 1 && dias[j + 1].estado === "lacuna") j++;
      runs.push({
         de: dias[i].iso,
         ate: dias[j].iso,
         data_ini: dias[i].iso,
         data_fim: (dias[j + 1] ?? dias[j]).iso,
      });
   }
   return runs;
}

/**
 * Datas de um pernoite que preenche a lacuna em `iso`: do primeiro dia sem
 * pernoite ao dia seguinte ao último (o dia de transição, que o próximo paga).
 */
export function lacunaEm(
   dias: Dia[],
   iso: string
): { data_ini: string; data_fim: string } | null {
   const i = dias.findIndex((d) => d.iso === iso);
   if (i < 0 || dias[i].estado !== "lacuna") return null;
   let ini = i;
   let fim = i;
   while (ini > 0 && dias[ini - 1].estado === "lacuna") ini--;
   while (fim < dias.length - 1 && dias[fim + 1].estado === "lacuna") fim++;
   const depois = dias[fim + 1] ?? dias[fim];
   return { data_ini: dias[ini].iso, data_fim: depois.iso };
}

/** Resumo para leitor de tela: um trecho por sequência de datas iguais. */
export function resumoTrechos(dias: Dia[]): string {
   const trechos: { de: string; ate: string; rotulo: string }[] = [];
   for (const d of dias) {
      const atual = trechos.at(-1);
      if (atual && atual.rotulo === d.rotulo) atual.ate = d.iso;
      else trechos.push({ de: d.iso, ate: d.iso, rotulo: d.rotulo });
   }
   return trechos
      .map(({ de, ate, rotulo }) =>
         de === ate
            ? `${formatDayMonthShort(de)}: ${rotulo}.`
            : `${formatDayMonthShort(de)} a ${formatDayMonthShort(ate)}: ${rotulo}.`
      )
      .join(" ");
}
