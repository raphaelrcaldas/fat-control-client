/** Número no formato brasileiro, com casas decimais fixas. */
export const num = (n: number, casas = 0) =>
   n.toLocaleString("pt-BR", {
      minimumFractionDigits: casas,
      maximumFractionDigits: casas,
   });

/** Participação percentual, protegida contra total zero. */
export const pct = (parte: number, total: number) =>
   total > 0 ? (parte / total) * 100 : 0;

/** Primeira coluna fixa na rolagem lateral, com sombra em tela estreita. A
 *  sombra é um degradê: o Chrome não desenha `box-shadow` em célula de tabela
 *  com `border-collapse`. */
export const COLUNA_FIXA =
   "sticky left-0 after:pointer-events-none after:absolute after:inset-y-0 after:left-full after:w-1.5 after:bg-linear-to-r after:from-black/15 after:to-transparent lg:after:hidden";
