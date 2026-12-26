/** Títulos dos grupos, que não existem no banco. As cidades e os postos de cada
 *  um vêm da API. */
const GRUPO_CIDADE: Record<number, string> = {
   1: "Grupo 1 - Grandes Capitais",
   2: "Grupo 2 - Demais Capitais",
   3: "Grupo 3 - Outras Localidades",
};

const GRUPO_PG: Record<number, string> = {
   1: "Grupo I - Of. Generais",
   2: "Grupo II - Of. Superiores",
   3: "Grupo III - Of. Int/Sub e Grad",
   4: "Grupo IV - Praças",
};

export const tituloCidade = (grupo: number) =>
   GRUPO_CIDADE[grupo] ?? `Grupo ${grupo}`;
export const tituloPg = (grupo: number) => GRUPO_PG[grupo] ?? `Grupo ${grupo}`;

/** Os grupos conhecidos e os que o banco tiver a mais. O 3 de cidade, "o resto do
 *  país", não tem cidade cadastrada e não vem da API. */
const numeros = (titulos: object, registros: { grupo: number }[] = []) =>
   [
      ...new Set([
         ...Object.keys(titulos).map(Number),
         ...registros.map((r) => r.grupo),
      ]),
   ].sort((a, b) => a - b);

export const gruposCidade = (registros?: { grupo: number }[]) =>
   numeros(GRUPO_CIDADE, registros);
export const gruposPg = (registros?: { grupo: number }[]) =>
   numeros(GRUPO_PG, registros);
