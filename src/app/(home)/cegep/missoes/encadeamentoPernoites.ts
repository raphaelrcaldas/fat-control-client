import type { Pernoite } from "services/routes/cegep/missoes";
import { formatDayMonthShort } from "utils/dateHandler";

/**
 * Checagens de pernoite que dependem do conjunto todo: janela do período,
 * cobertura e, em missão nacional, o encadeamento (decisão de 2026-12-11, ver
 * docs/ai/notes/dominio.md). Mesmas regras de `services/missao.py` e
 * `services/custos/cobertura.py` da API, que continua sendo a proteção
 * autoritativa; aqui só se bloqueia o envio. As mensagens são próprias do
 * Client — dizem qual pernoite, no formato da lista ("Pelotas, RS (14 nov →
 * 15 nov)") — e aparecem no aviso ao salvar.
 *
 * Datas são strings ISO "YYYY-MM-DD" (ou o prefixo de "YYYY-MM-DDTHH:mm"):
 * compara-se texto, sem converter para `Date`, para não depender de fuso.
 */
type PernoiteEncadeado = Pick<
   Pernoite,
   "data_ini" | "data_fim" | "cidade_id" | "cidade" | "meia_diaria"
>;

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

/** Pernoite invertido ou fora de `[afast, regres]`. */
export function errosJanela(
   pnts: PernoiteEncadeado[],
   afast: string,
   regres: string
): string[] {
   const erros: string[] = [];
   for (const p of pnts) {
      if (!p.data_ini || !p.data_fim) continue;
      if (p.data_fim < p.data_ini) {
         erros.push(
            `${local(p)}: o fim (${dm(p.data_fim)}) vem antes do início (${dm(p.data_ini)})`
         );
         continue;
      }
      if (!afast || !regres) continue;
      if (p.data_ini < dia(afast) || p.data_fim > dia(regres)) {
         erros.push(
            `${quem(p)} está fora do período da missão (${dm(afast)} → ${dm(regres)})`
         );
      }
   }
   return erros;
}

/**
 * Sobreposição e meia diária num trecho que não é o último (espelho de
 * `erros_cobertura_pernoites`). `temDiarias`: algum participante em `c`/`d`.
 */
export function errosCobertura(
   pnts: PernoiteEncadeado[],
   temDiarias: boolean
): string[] {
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
            return [`${quem(anterior)} e ${quem(proximo)} se sobrepõem`];
         if (
            temDiarias &&
            anterior.meia_diaria &&
            (proximo.data_fim > proximo.data_ini || proximo.meia_diaria)
         )
            return [
               `Meia diária em ${quem(anterior)} conflita com o pernoite seguinte: o dia da troca já é pago por ele`,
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
export function errosEncadeamento(
   pnts: PernoiteEncadeado[],
   afast: string,
   regres: string
): string[] {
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
   const erros: string[] = [];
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
      erros.push(`${quem(primeiro)} deve começar no afastamento, ${dm(ini)}`);
   }
   if (ini !== fim) {
      for (const p of ordenados) {
         if (p.data_ini === p.data_fim && !(p === ultimo && p.meia_diaria)) {
            erros.push(
               `${quem(p)} não tem noite: só o último, com meia diária, pode começar e terminar no mesmo dia`
            );
         }
      }
   }
   for (let i = 1; i < ordenados.length; i++) {
      const anterior = ordenados[i - 1];
      const proximo = ordenados[i];
      if (proximo.data_ini > anterior.data_fim) {
         erros.push(
            `${quem(proximo)} deve começar em ${dm(anterior.data_fim)}, quando termina o anterior`
         );
      }
      if (proximo.cidade_id === anterior.cidade_id) {
         erros.push(
            `${quem(proximo)} repete a cidade do pernoite anterior: junte os dois num só`
         );
      }
   }
   if (ultimo.data_fim !== fim) {
      erros.push(`${quem(ultimo)} deve terminar no regresso, ${dm(fim)}`);
   }
   return erros;
}

/** Tudo o que o conjunto de pernoites ainda precisa corrigir para o envio. */
export function errosPernoites({
   pnts,
   afast,
   regres,
   internacional,
   temDiarias,
}: {
   pnts: PernoiteEncadeado[];
   afast: string;
   regres: string;
   internacional: boolean;
   temDiarias: boolean;
}): string[] {
   return [
      ...errosJanela(pnts, afast, regres),
      ...errosCobertura(pnts, temDiarias),
      ...(internacional ? [] : errosEncadeamento(pnts, afast, regres)),
   ];
}
