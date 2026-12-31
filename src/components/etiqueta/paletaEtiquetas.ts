/** Cores sugeridas no cadastro de etiqueta; a cor livre continua valendo. */
export const PALETA = [
   { cor: "#dc2626", nome: "Vermelho" },
   { cor: "#ea580c", nome: "Laranja" },
   { cor: "#facc15", nome: "Amarelo" },
   { cor: "#65a30d", nome: "Oliva" },
   { cor: "#16a34a", nome: "Verde" },
   { cor: "#0891b2", nome: "Ciano" },
   { cor: "#1d4ed8", nome: "Azul" },
   { cor: "#7c3aed", nome: "Violeta" },
   { cor: "#db2777", nome: "Rosa" },
   { cor: "#b45309", nome: "Marrom" },
   { cor: "#475569", nome: "Cinza" },
];

/** Primeira cor da paleta que nenhuma etiqueta usa. */
export function corSugerida(etiquetas: { cor: string }[]) {
   const usadas = new Set(etiquetas.map((e) => e.cor.toLowerCase()));
   return (PALETA.find(({ cor }) => !usadas.has(cor)) ?? PALETA[0]).cor;
}
