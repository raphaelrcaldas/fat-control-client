import type {
   EsfAerHistorico,
   HistPoint,
   HistPrograma,
} from "services/routes/estatistica/esfAer";

export const COR_TOTAL = "#0f172a";

const CORES_GRUPO: Record<string, string> = {
   COMAE: "#2563eb",
   COMPREP: "#ea580c",
};
export const corDoGrupo = (grupo: string) => CORES_GRUPO[grupo] ?? "#64748b";

// Sem as cores dos grupos, nem vermelho e verde, que são da variação.
export const CORES_ESFORCO = [
   "#7c3aed",
   "#0891b2",
   "#db2777",
   "#a16207",
   "#164e63",
   "#701a75",
   "#4a3412",
   "#a874b4",
];

/** Valor antes do 1º ponto da linha, em minutos. */
const valorInicial = (timeline: HistPoint[]) =>
   timeline.length ? timeline[0].alocado - timeline[0].delta : 0;

/** Antes do 1º ponto é zero: quem já tinha horas ancora em 1º/jan. */
function valorEm(timeline: HistPoint[], data: string) {
   let valor = 0;
   for (const ponto of timeline) {
      if (ponto.data > data) break;
      valor = ponto.alocado;
   }
   return valor;
}

/** 1º/jan e todas as datas em que algum esforço mudou, em ordem. */
export function datasDoHistorico(historico: EsfAerHistorico) {
   const datas = historico.programas.flatMap((p) =>
      p.timeline.map((ponto) => ponto.data)
   );
   return [...new Set([`${historico.ano_ref}-01-01`, ...datas])].sort();
}

/** Posição (0 a 1) da data no eixo, de 1º/jan até `fim`. */
export function posicaoNoEixo(data: string, ano: number, fim: string) {
   const inicio = Date.parse(`${ano}-01-01`);
   return (Date.parse(data) - inicio) / (Date.parse(fim) - inicio);
}

export interface Serie {
   chave: string;
   nome: string;
   cor: string;
   tracejada?: boolean;
   /** Um valor por data, em minutos. */
   valores: number[];
   /** Valor anterior à 1ª data. */
   inicial: number;
}

export function montarSerie(
   base: Pick<Serie, "chave" | "nome" | "cor" | "tracejada">,
   timelines: HistPoint[][],
   datas: string[]
): Serie {
   const soma = (valor: (t: HistPoint[]) => number) =>
      timelines.reduce((total, t) => total + valor(t), 0);
   return {
      ...base,
      valores: datas.map((data) => soma((t) => valorEm(t, data))),
      inicial: soma(valorInicial),
   };
}

const PASSOS_HORAS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2500];

/** Marcas do eixo Y, do zero ao teto, em passos redondos (minutos). */
export function marcasDoEixo(maximo: number) {
   const alvo = Math.max(maximo, 60);
   const passo =
      60 *
      (PASSOS_HORAS.find((horas) => alvo / (horas * 60) <= 5) ??
         Math.ceil(alvo / 300));
   return Array.from(
      { length: Math.ceil(alvo / passo) + 1 },
      (_, i) => i * passo
   );
}

export interface LinhaExtrato {
   programa: HistPrograma;
   data: string;
   /** `null` no valor inicial: não houve mudança. */
   antes: number | null;
   depois: number;
   etiqueta: "valor inicial" | "novo" | "zerado" | null;
}

/** Mudanças dos esforços, agrupadas por dia, do mais recente ao mais antigo. */
export function montarExtrato(programas: HistPrograma[]) {
   const linhas = programas.flatMap((programa) =>
      programa.timeline.map((ponto, i): LinhaExtrato => {
         const inicial = i === 0 && ponto.delta === 0;
         const antes = inicial ? null : ponto.alocado - ponto.delta;
         return {
            programa,
            data: ponto.data,
            antes,
            depois: ponto.alocado,
            etiqueta: inicial
               ? "valor inicial"
               : i === 0 && antes === 0
                 ? "novo"
                 : ponto.alocado === 0
                   ? "zerado"
                   : null,
         };
      })
   );
   const datas = [...new Set(linhas.map((l) => l.data))].sort().reverse();
   return datas.map((data) => ({
      data,
      linhas: linhas
         .filter((l) => l.data === data)
         .sort((a, b) =>
            a.programa.nome.localeCompare(b.programa.nome, "pt-BR")
         ),
   }));
}
