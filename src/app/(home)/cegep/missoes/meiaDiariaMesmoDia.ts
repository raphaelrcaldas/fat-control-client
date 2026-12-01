import type { Pernoite } from "services/routes/cegep/missoes";

/**
 * Meia diária obrigatória em missão de uma única data com participantes
 * `c`/`d` (decisão de 2026-10-03, ver docs/ai/notes/dominio.md). Espelha
 * `erros_meia_diaria_mesmo_dia` da API, que continua sendo a proteção
 * autoritativa; aqui só se orienta o operador e se evita o envio inválido.
 *
 * Datas são strings ISO "YYYY-MM-DD" (ou o prefixo de "YYYY-MM-DDTHH:mm"):
 * compara-se texto, sem converter para `Date`, para não depender de fuso.
 */
export const MSG_MEIA_OBRIGATORIA =
   "Meia diária obrigatória para missão no mesmo dia com participantes em diária ou comissionamento.";
export const MSG_ADICIONAR_LOCALIDADE =
   "Adicione uma localidade com meia diária para esta missão no mesmo dia.";
export const MSG_MEIA_GRATIFICACAO =
   "Meia diária não altera o cálculo da gratificação.";

/**
 * - `nao_aplica`: período de várias datas ou dados ainda incompletos;
 * - `somente_g`: uma data, só gratificação — dispensada;
 * - `atendida`: uma data com `c/d` e pernoite com meia diária;
 * - `sem_localidade` / `sem_meia`: exigência pendente, bloqueia o envio.
 */
export type RegraMeiaDiaria =
   "nao_aplica" | "somente_g" | "atendida" | "sem_localidade" | "sem_meia";

type PernoiteDatas = Pick<Pernoite, "data_ini" | "data_fim" | "meia_diaria">;

/** Data da missão quando afastamento e regresso caem no mesmo dia. */
export function dataUnicaMissao(afast: string, regres: string): string | null {
   if (!afast || !regres) return null;
   const dia = afast.split("T")[0];
   return dia === regres.split("T")[0] ? dia : null;
}

/**
 * Simulação não tem afastamento/regresso: o período é o envelope dos
 * pernoites, e só conta como uma data quando todos estão datados, válidos e
 * cabem no mesmo dia. Trecho de um dia dentro de período maior não entra.
 */
export function dataUnicaPernoites(pnts: PernoiteDatas[]): string | null {
   if (
      pnts.length === 0 ||
      pnts.some((p) => !p.data_ini || !p.data_fim || p.data_fim < p.data_ini)
   )
      return null;
   const inicio = pnts.reduce(
      (min, p) => (p.data_ini < min ? p.data_ini : min),
      pnts[0].data_ini
   );
   const fim = pnts.reduce(
      (max, p) => (p.data_fim > max ? p.data_fim : max),
      pnts[0].data_fim
   );
   return inicio === fim ? inicio : null;
}

export function avaliarMeiaDiariaMesmoDia(
   dataUnica: string | null,
   sits: readonly string[],
   pnts: PernoiteDatas[]
): RegraMeiaDiaria {
   if (!dataUnica || sits.length === 0) return "nao_aplica";
   if (!sits.some((sit) => sit === "c" || sit === "d")) return "somente_g";
   if (pnts.length === 0) return "sem_localidade";
   return pnts.some(
      (p) =>
         p.meia_diaria && p.data_ini === dataUnica && p.data_fim === dataUnica
   )
      ? "atendida"
      : "sem_meia";
}

/** Exigência ativa (mesma data + `c/d`), cumprida ou não. */
export function meiaDiariaExigida(regra: RegraMeiaDiaria): boolean {
   return (
      regra === "atendida" || regra === "sem_meia" || regra === "sem_localidade"
   );
}

/** Mensagem de bloqueio, ou `null` quando a regra não impede o envio. */
export function erroMeiaDiaria(regra: RegraMeiaDiaria): string | null {
   if (regra === "sem_meia") return MSG_MEIA_OBRIGATORIA;
   if (regra === "sem_localidade") return MSG_ADICIONAR_LOCALIDADE;
   return null;
}
