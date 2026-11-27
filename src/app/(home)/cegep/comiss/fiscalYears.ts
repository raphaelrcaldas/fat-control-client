import { getYearOptions, PRIMEIRO_ANO } from "@/../utils/years";

/** Primeiro exercício fiscal controlado pelo sistema. */
export const PRIMEIRO_EXERCICIO = PRIMEIRO_ANO;

/** Quantos exercícios à frente do atual o planejamento pode alcançar. */
const EXERCICIOS_FUTUROS = 2;

/**
 * Anos disponíveis para o seletor de exercício fiscal: do atual + 2 até
 * {@link PRIMEIRO_EXERCICIO}, em ordem decrescente. Anos históricos nunca somem
 * do seletor e há folga para planejar os próximos exercícios. `incluir`
 * mantém selecionável um exercício já em uso (ex.: vindo da URL).
 */
export function getFiscalYears(incluir: number[] = []): number[] {
   return getYearOptions({ futuro: EXERCICIOS_FUTUROS, incluir });
}

/** Exercício default: o ano atual, nunca antes do primeiro exercício. */
export function getDefaultFiscalYear(
   currentYear: number = new Date().getFullYear()
): number {
   return Math.max(PRIMEIRO_EXERCICIO, currentYear);
}
