import type { IconType } from "react-icons";
import { nomeContem } from "@/utils/buscaNome";
import { getDateStatus, type DateStatus } from "@/utils/dateStatus";
import type { Ordenacao } from "@/hooks/useOrdenacao";

export type RecorteValidade<D extends string> = { doc: D; status: DateStatus };

/** Colunas ordenáveis: o militar e cada data. */
export type CampoOrdem<D extends string> = "militar" | D;

/** Filtro de escolha única da tela, com o nome dele na URL como chave. */
export type OpcaoFiltro = {
   label: string;
   opcoes: readonly { value: string; label: string }[];
   /** Nome da lista sem o filtro, quando ela já é um recorte: entra como a
    *  primeira opção, e escolhê-la desliga o filtro. */
   padrao?: string;
   /** Vem antes de posto e função. */
   antes?: boolean;
   /** Valor que não combina com função: escolhê-lo tira e desliga o filtro. */
   semFuncao?: string;
   className: string;
};
export type Opcoes = Record<string, OpcaoFiltro>;

/** O que distingue uma lista de militares com documentos que vencem. */
export type ConfigLista<T, D extends string, O extends Opcoes> = {
   /** Vazia: a lista não tem validade a controlar, nem resumo. */
   docs: readonly {
      key: D;
      label: string;
      /** Por extenso, para leitor de tela, quando o rótulo é sigla. */
      nome?: string;
      icon?: IconType;
   }[];
   /** Situações contadas no resumo, na ordem de leitura. */
   situacoes: readonly DateStatus[];
   opcoes: O;
   /** `false`: a lista é de uma função só, sem esse filtro. */
   funcao?: false;
   /** Busca da tela, quando vai além dos nomes. */
   busca?: { placeholder: string; casa: (item: T, busca: string) => boolean };
   militar: (item: T) => {
      id: number;
      pg: string;
      nome: string;
      nomeCompleto?: string | null;
   };
   /** Data da coluna, para ordenar; num documento, a validade. */
   dataDe: (item: T, coluna: D) => string | null | undefined;
   /** Regra de prazo; sem ela, a de `getDateStatus`. */
   situacaoDe?: (data: string | null | undefined) => DateStatus;
   /** Sem ela, a ordem da API, que já é a antiguidade. */
   porMilitar?: (a: T, b: T) => number;
};

/** Só para o TypeScript deduzir documentos e filtros do que foi escrito. */
export const definirLista = <T, const D extends string, const O extends Opcoes>(
   config: ConfigLista<T, D, O>
) => config;

/** O que exige ação primeiro. */
export const SITUACOES: readonly DateStatus[] = [
   "expired",
   "critical",
   "warning",
   "valid",
   "empty",
];

/** Lista filtrada e ordenada, e a contagem de cada documento por validade,
 *  sempre sobre a lista inteira. */
export function listarValidades<T, D extends string>(
   dados: T[] | undefined,
   {
      busca,
      validade,
      ordem,
   }: {
      busca: string;
      validade: RecorteValidade<D> | null;
      ordem: Ordenacao<CampoOrdem<D>> | null;
   },
   {
      docs,
      situacoes,
      militar,
      busca: buscaDaTela,
      dataDe,
      situacaoDe = getDateStatus,
      porMilitar,
   }: Omit<ConfigLista<T, D, Opcoes>, "opcoes">,
   /** Filtros próprios da tela. */
   filtro: (item: T) => boolean = () => true
) {
   const situacao = (item: T, doc: D) => situacaoDe(dataDe(item, doc));

   const lista = (dados ?? []).filter((item) => {
      const { nome, nomeCompleto } = militar(item);
      return (
         (buscaDaTela
            ? buscaDaTela.casa(item, busca)
            : nomeContem(busca, nome, nomeCompleto)) &&
         filtro(item) &&
         (!validade || situacao(item, validade.doc) === validade.status)
      );
   });
   if (ordem?.field === "militar" && !porMilitar) {
      if (ordem.direction === "desc") lista.reverse();
   } else if (ordem) {
      const { field } = ordem;
      const sentido = ordem.direction === "asc" ? 1 : -1;
      lista.sort((a, b) => {
         if (field === "militar") return porMilitar!(a, b) * sentido;
         const dataA = dataDe(a, field) ?? "";
         const dataB = dataDe(b, field) ?? "";
         // Vazios por último, nos dois sentidos.
         if (!dataA || !dataB) return Number(!dataA) - Number(!dataB);
         return dataA.localeCompare(dataB) * sentido;
      });
   }

   const contagens = docs.map(({ key }) =>
      situacoes.map((status) => ({
         status,
         total: dados?.filter((item) => situacao(item, key) === status).length,
      }))
   );

   return { lista, contagens };
}
