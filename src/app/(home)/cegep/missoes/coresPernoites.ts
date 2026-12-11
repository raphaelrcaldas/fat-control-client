import type { Pernoite } from "services/routes/cegep/missoes";

/**
 * Cor de cada cidade na faixa do período da missão e na lista de pernoites,
 * que serve de legenda dela. A ordem segue o primeiro pernoite de cada
 * cidade; a mesma cidade repete a cor. Classes literais: o Tailwind só gera
 * o que encontra escrito.
 */
export type CorCidade = {
   fundo: string;
   borda: string;
   texto: string;
   /** Destaque do item da lista (anel interno de 2px). */
   anel: string;
};

// Tons escuros o bastante para o número branco passar em AA (≥ 4,5:1) e,
// em sequência, de matiz ou luminosidade opostos (azul × cinza-quente ×
// violeta × verde), para cidades seguidas não se confundirem também em
// daltonismo; nada de laranja, que se confundiria com o selo MD. O nome da
// cidade aparece ao selecionar o dia. `borda`/`texto` desenham a meia
// diária (quadrado contornado).
const CORES_CIDADE: CorCidade[] = [
   {
      fundo: "bg-sky-700",
      borda: "border-sky-700",
      texto: "text-sky-700",
      anel: "ring-sky-700",
   },
   {
      fundo: "bg-stone-700",
      borda: "border-stone-700",
      texto: "text-stone-700",
      anel: "ring-stone-700",
   },
   {
      fundo: "bg-violet-600",
      borda: "border-violet-600",
      texto: "text-violet-600",
      anel: "ring-violet-600",
   },
   {
      fundo: "bg-lime-800",
      borda: "border-lime-800",
      texto: "text-lime-800",
      anel: "ring-lime-800",
   },
   {
      fundo: "bg-indigo-800",
      borda: "border-indigo-800",
      texto: "text-indigo-800",
      anel: "ring-indigo-800",
   },
   {
      fundo: "bg-teal-700",
      borda: "border-teal-700",
      texto: "text-teal-700",
      anel: "ring-teal-700",
   },
];

export function coresPorCidade(
   pnts: Pick<Pernoite, "data_ini" | "data_fim" | "cidade_id">[]
): Map<number, CorCidade> {
   const cores = new Map<number, CorCidade>();
   const ordenados = pnts.toSorted(
      (a, b) =>
         a.data_ini.localeCompare(b.data_ini) ||
         a.data_fim.localeCompare(b.data_fim)
   );
   for (const p of ordenados) {
      if (!cores.has(p.cidade_id)) {
         cores.set(p.cidade_id, CORES_CIDADE[cores.size % CORES_CIDADE.length]);
      }
   }
   return cores;
}
