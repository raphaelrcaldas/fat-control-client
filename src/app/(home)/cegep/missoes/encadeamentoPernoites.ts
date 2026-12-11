import type { Pernoite } from "services/routes/cegep/missoes";
import { formatDayMonthShort } from "utils/dateHandler";

/**
 * Checagens de pernoite que dependem do conjunto todo: janela do período,
 * cobertura e, em missão nacional, o encadeamento (decisão de 2026-12-11, ver
 * docs/ai/notes/dominio.md). Mesmas regras de `services/missao.py` e
 * `services/custos/cobertura.py` da API, que continua sendo a proteção
 * autoritativa; as mensagens daqui são próprias do Client — dizem qual
 * pernoite, no formato da lista ("Pelotas, RS (14 nov → 15 nov)"), e trazem a
 * correção pronta quando ela é única.
 *
 * Datas são strings ISO "YYYY-MM-DD" (ou o prefixo de "YYYY-MM-DDTHH:mm"):
 * compara-se texto, sem converter para `Date`, para não depender de fuso.
 */
type PernoiteEncadeado = Pick<
   Pernoite,
   | "data_ini"
   | "data_fim"
   | "cidade_id"
   | "cidade"
   | "meia_diaria"
   | "acrec_desloc"
   | "obs"
>;

export type AcaoAjuste<P> = {
   rotulo: string;
   aplicar: (pnts: P[]) => P[];
};

export type Ajuste<P = PernoiteEncadeado> = {
   texto: string;
   /** Pernoites envolvidos: destacados na faixa e na lista. */
   pernoites: P[];
   acao?: AcaoAjuste<P>;
};

const dia = (iso: string) => iso.split("T")[0];
const dm = formatDayMonthShort;
const local = (p: PernoiteEncadeado) => `${p.cidade?.nome}, ${p.cidade?.uf}`;
const trecho = (p: PernoiteEncadeado) =>
   p.data_ini === p.data_fim
      ? dm(p.data_ini)
      : `${dm(p.data_ini)} → ${dm(p.data_fim)}`;
const quem = (p: PernoiteEncadeado) => `${local(p)} (${trecho(p)})`;
const porData = (a: PernoiteEncadeado, b: PernoiteEncadeado) =>
   a.data_ini.localeCompare(b.data_ini) || a.data_fim.localeCompare(b.data_fim);
const incompleto = (p: PernoiteEncadeado) =>
   !p.data_ini || !p.data_fim || p.data_fim < p.data_ini;

function trocar<P>(alvo: P, novo: Partial<P>) {
   return (pnts: P[]) => pnts.map((p) => (p === alvo ? { ...p, ...novo } : p));
}

/** Pernoite invertido ou fora de `[afast, regres]`. */
export function ajustesJanela<P extends PernoiteEncadeado>(
   pnts: P[],
   afast: string,
   regres: string
): Ajuste<P>[] {
   const ajustes: Ajuste<P>[] = [];
   for (const p of pnts) {
      if (!p.data_ini || !p.data_fim) continue;
      if (p.data_fim < p.data_ini) {
         ajustes.push({
            texto: `${local(p)}: o fim (${dm(p.data_fim)}) vem antes do início (${dm(p.data_ini)})`,
            pernoites: [p],
         });
         continue;
      }
      if (!afast || !regres) continue;
      const ini = dia(afast);
      const fim = dia(regres);
      if (p.data_ini >= ini && p.data_fim <= fim) continue;
      const data_ini = p.data_ini < ini ? ini : p.data_ini;
      const data_fim = p.data_fim > fim ? fim : p.data_fim;
      ajustes.push({
         texto: `${quem(p)} está fora do período da missão (${dm(ini)} → ${dm(fim)})`,
         pernoites: [p],
         acao:
            data_ini <= data_fim
               ? {
                    rotulo: "Ajustar ao período",
                    aplicar: trocar(p, { data_ini, data_fim } as Partial<P>),
                 }
               : undefined,
      });
   }
   return ajustes;
}

/**
 * Sobreposição e meia diária num trecho que não é o último (espelho de
 * `erros_cobertura_pernoites`). `temDiarias`: algum participante em `c`/`d`.
 */
export function ajustesCobertura<P extends PernoiteEncadeado>(
   pnts: P[],
   temDiarias: boolean
): Ajuste<P>[] {
   if (pnts.some(incompleto)) return [];
   const ordenados = pnts.toSorted(porData);
   for (let i = 0; i < ordenados.length; i++) {
      const anterior = ordenados[i];
      for (const proximo of ordenados.slice(i + 1)) {
         if (proximo.data_ini > anterior.data_fim) break;
         if (
            (anterior.data_ini === proximo.data_ini &&
               anterior.data_fim === proximo.data_fim) ||
            proximo.data_ini < anterior.data_fim
         )
            return [
               {
                  texto: `${quem(anterior)} e ${quem(proximo)} se sobrepõem`,
                  pernoites: [anterior, proximo],
               },
            ];
         if (
            temDiarias &&
            anterior.meia_diaria &&
            (proximo.data_fim > proximo.data_ini || proximo.meia_diaria)
         )
            return [
               {
                  texto: `Meia diária em ${quem(anterior)} conflita com o pernoite seguinte: o dia da troca já é pago por ele`,
                  pernoites: [anterior, proximo],
                  acao: {
                     rotulo: "Tirar meia diária",
                     aplicar: trocar(anterior, {
                        meia_diaria: false,
                     } as Partial<P>),
                  },
               },
            ];
      }
   }
   return [];
}

/**
 * Encadeamento em missão nacional (espelho de `erros_encadeamento_pernoites`):
 * o 1º começa no afastamento, cada um começa quando o anterior termina, a
 * mesma cidade não se repete em seguida e o último termina no regresso.
 * Pernoite sem noite só vale como o último, com meia diária, ou na missão de
 * uma data só.
 */
export function ajustesEncadeamento<P extends PernoiteEncadeado>(
   pnts: P[],
   afast: string,
   regres: string
): Ajuste<P>[] {
   // Sem período, ou com pernoite incompleto, invertido ou fora do período,
   // valem as mensagens da janela, feitas à parte.
   if (
      !afast ||
      !regres ||
      pnts.length === 0 ||
      pnts.some(
         (p) =>
            incompleto(p) || p.data_ini < dia(afast) || p.data_fim > dia(regres)
      )
   )
      return [];

   const ini = dia(afast);
   const fim = dia(regres);
   const ordenados = pnts.toSorted(porData);
   const ajustes: Ajuste<P>[] = [];
   const primeiro = ordenados[0];
   // Com sobreposição, o último da ordenação pode não ser o que termina por
   // último; o fim do período coberto é o maior fim.
   const ultimo = ordenados.reduce((max, p) =>
      p.data_fim > max.data_fim ||
      (p.data_fim === max.data_fim && p.data_ini > max.data_ini)
         ? p
         : max
   );

   if (primeiro.data_ini !== ini) {
      ajustes.push({
         texto: `${quem(primeiro)} deve começar no afastamento, ${dm(ini)}`,
         pernoites: [primeiro],
         acao: {
            rotulo: `Começar em ${dm(ini)}`,
            aplicar: trocar(primeiro, { data_ini: ini } as Partial<P>),
         },
      });
   }
   if (ini !== fim) {
      for (const p of ordenados) {
         if (p.data_ini === p.data_fim && !(p === ultimo && p.meia_diaria)) {
            ajustes.push({
               texto: `${quem(p)} não tem noite: só o último, com meia diária, pode começar e terminar no mesmo dia`,
               pernoites: [p],
            });
         }
      }
   }
   for (let i = 1; i < ordenados.length; i++) {
      const anterior = ordenados[i - 1];
      const proximo = ordenados[i];
      if (proximo.data_ini > anterior.data_fim) {
         ajustes.push({
            texto: `${quem(proximo)} deve começar em ${dm(anterior.data_fim)}, quando termina o anterior`,
            pernoites: [anterior, proximo],
            acao: {
               rotulo: `Começar em ${dm(anterior.data_fim)}`,
               aplicar: trocar(proximo, {
                  data_ini: anterior.data_fim,
               } as Partial<P>),
            },
         });
      }
      if (proximo.cidade_id === anterior.cidade_id) {
         ajustes.push({
            texto: `${quem(proximo)} repete a cidade do pernoite anterior: junte os dois num só`,
            pernoites: [anterior, proximo],
            acao: {
               rotulo: "Unir com o anterior",
               aplicar: (lista) =>
                  lista
                     .filter((p) => p !== proximo)
                     .map((p) =>
                        p === anterior
                           ? {
                                ...p,
                                data_fim: proximo.data_fim,
                                meia_diaria: proximo.meia_diaria,
                                acrec_desloc:
                                   anterior.acrec_desloc ||
                                   proximo.acrec_desloc,
                                obs: [anterior.obs, proximo.obs]
                                   .filter(Boolean)
                                   .join(" · "),
                             }
                           : p
                     ),
            },
         });
      }
   }
   if (ultimo.data_fim !== fim) {
      ajustes.push({
         texto: `${quem(ultimo)} deve terminar no regresso, ${dm(fim)}`,
         pernoites: [ultimo],
         acao: {
            rotulo: `Terminar em ${dm(fim)}`,
            aplicar: trocar(ultimo, { data_fim: fim } as Partial<P>),
         },
      });
   }
   return ajustes;
}

/** Tudo o que o conjunto de pernoites ainda precisa ajustar para o envio. */
export function ajustesPernoites<P extends PernoiteEncadeado>({
   pnts,
   afast,
   regres,
   internacional,
   temDiarias,
}: {
   pnts: P[];
   afast: string;
   regres: string;
   internacional: boolean;
   temDiarias: boolean;
}): Ajuste<P>[] {
   return [
      ...ajustesJanela(pnts, afast, regres),
      ...ajustesCobertura(pnts, temDiarias),
      ...(internacional ? [] : ajustesEncadeamento(pnts, afast, regres)),
   ];
}
