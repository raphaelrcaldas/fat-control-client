/**
 * Menor diária da tabela vigente. Serve só para dar **escala em dias** a um
 * comissionamento comparativo (que conta valor, não dias): dividir o valor
 * por ela responde "isso equivale a mais ou menos quantas diárias?". Nunca
 * usar para calcular dinheiro — o valor real vem do backend, por P/G.
 *
 * Espelho na API: `DIARIA_MINIMA` em
 * `api/fcontrol_api/services/comiss_listagem.py`, usado na ordenação. Mudar um
 * exige mudar o outro.
 */
export const VALOR_DIARIA = 335;

/**
 * Moeda a partir de um `number` já em mãos.
 *
 * Quando o valor vem do backend como string (`Decimal` do Pydantic), prefira
 * `formatarValorEmReais` de `valorPorExtenso.ts`: ela lê os centavos da
 * própria string e evita o `Number()` que esta aqui exige. A saída é a mesma,
 * exceto pelo espaço após "R$", que aqui é NBSP por vir do `toLocaleString`.
 */
export function realCurrency(valor: number) {
   return Number(valor).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
   });
}

/** Quantidade com uma casa e vírgula ("0,5"), sem "-0,0". */
export function umaCasa(valor: number) {
   return Number(valor).toLocaleString("pt-BR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
      signDisplay: "negative",
   });
}

/**
 * Converte um inteiro de **centavos** para "1.234.567,89" (pt-BR, com
 * separadores e sem símbolo). Par de {@link parseDigitsToCents}: juntos formam
 * a máscara de moeda dos inputs, que guardam o valor em centavos inteiros para
 * não acumular erro binário.
 */
export function formatCents(cents: number): string {
   return new Intl.NumberFormat("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
   }).format(cents / 100);
}

/** Extrai apenas os dígitos do que foi digitado e interpreta como centavos. */
export function parseDigitsToCents(raw: string): number {
   const digits = raw.replace(/\D/g, "");
   if (!digits) return 0;
   return Number(digits);
}
