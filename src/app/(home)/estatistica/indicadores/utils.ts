/** Número no formato brasileiro, com casas decimais fixas. */
export const num = (n: number, casas = 0) =>
   n.toLocaleString("pt-BR", {
      minimumFractionDigits: casas,
      maximumFractionDigits: casas,
   });

/** Participação percentual, protegida contra total zero. */
export const pct = (parte: number, total: number) =>
   total > 0 ? (parte / total) * 100 : 0;
