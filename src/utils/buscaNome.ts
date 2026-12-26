/** Sem acento e sem caixa: "JOÃO" e "joao" são a mesma busca. */
export const normalizar = (texto: string) =>
   texto
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();

/** Algum dos nomes contém o texto buscado, sem diferenciar acento nem caixa, como
 *  a busca da API. */
export function nomeContem(
   busca: string,
   ...nomes: (string | null | undefined)[]
) {
   const q = normalizar(busca.trim());
   return nomes.some((nome) => normalizar(nome ?? "").includes(q));
}
