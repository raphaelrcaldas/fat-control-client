import {
   definirLista,
   type OpcaoFiltro,
} from "@/components/lista/listaValidades";
import type { Coluna } from "@/components/lista/MilitaresTable";
import { Vazio } from "@/components/lista/Validade";
import type { DadosBancariosWithUser } from "services/routes/cegep/dadosBancarios";
import { dateToIso, formatDateFull, formatMesAno } from "utils/dateHandler";
import { formatCents } from "utils/financeiro";
import { BANCOS_BRASILEIROS } from "./constants/bancos";

type Dados = DadosBancariosWithUser;
type Data = "mes_ano" | "gravacao";

const gravacao = (item: Dados) => new Date(item.updated_at ?? item.created_at);

const LISTA = definirLista({
   docs: [],
   situacoes: [],
   opcoes: {},
   funcao: false,
   militar: ({ id, user }: Dados) => ({
      id,
      pg: user.posto.short,
      nome: user.nome_guerra,
      nomeCompleto: user.nome_completo,
   }),
   dataDe: (item, coluna: Data) =>
      coluna === "mes_ano" ? item.mes_ano : gravacao(item).toISOString(),
});

/** O filtro de banco oferece os que têm conta cadastrada. */
export function listaDe(dados: Dados[] | undefined) {
   const nomes = new Map(dados?.map((d) => [d.codigo_banco, d.banco]));
   for (const { codigo, nome } of BANCOS_BRASILEIROS)
      if (nomes.has(codigo)) nomes.set(codigo, nome);
   const banco: OpcaoFiltro = {
      label: "Banco",
      opcoes: [...nomes]
         .sort(([a], [b]) => a.localeCompare(b))
         .map(([value, nome]) => ({ value, label: `${value} - ${nome}` })),
      className: "md:w-36 xl:w-48",
   };
   return { ...LISTA, opcoes: { banco } };
}

export const Reais = ({ valor }: { valor: number | null }) =>
   valor == null ? (
      <Vazio />
   ) : (
      <span className="whitespace-nowrap tabular-nums">
         <span className="font-normal text-slate-500">R$</span>{" "}
         {formatCents(Math.round(Number(valor) * 100))}
      </span>
   );

export const COLUNAS: Coluna<Dados, Data>[] = [
   {
      label: "Nome completo",
      // Abaixo de `xl` ele aparece sob o mouse, no nome de guerra.
      className: "hidden xl:table-cell",
      esqueleto: "w-36",
      celula: ({ user: { nome_completo } }) => (
         <span
            className="block max-w-36 truncate text-slate-600 capitalize 2xl:max-w-64"
            title={nome_completo?.toUpperCase()}
         >
            {nome_completo}
         </span>
      ),
   },
   {
      label: "Banco",
      esqueleto: "w-32",
      celula: ({ codigo_banco, banco }) => (
         <span className="flex gap-1.5" title={`${codigo_banco} - ${banco}`}>
            <span className="text-slate-500 tabular-nums">{codigo_banco}</span>
            <span className="max-w-16 truncate text-slate-700 lg:max-w-24 xl:max-w-28 2xl:max-w-48">
               {banco}
            </span>
         </span>
      ),
   },
   {
      label: "Agência",
      className: "whitespace-nowrap",
      esqueleto: "w-12",
      celula: ({ agencia }) => (
         <span className="text-slate-700 tabular-nums">{agencia}</span>
      ),
   },
   {
      label: "Conta",
      className: "whitespace-nowrap",
      esqueleto: "w-16",
      celula: ({ conta }) => (
         <span className="text-slate-700 tabular-nums">{conta}</span>
      ),
   },
   {
      label: "Remuneração",
      className: "text-right",
      esqueleto: "ml-auto w-20",
      celula: ({ remuneracao }) => (
         <span className="font-semibold text-slate-800">
            <Reais valor={remuneracao} />
         </span>
      ),
   },
   {
      label: "Mês/Ano",
      ordena: "mes_ano",
      esqueleto: "w-12",
      celula: ({ mes_ano }) =>
         mes_ano ? (
            <span className="text-slate-600 tabular-nums">
               {formatMesAno(mes_ano)}
            </span>
         ) : (
            <Vazio />
         ),
   },
   {
      label: "Aux. transp.",
      // Título em duas linhas onde a tabela é estreita.
      className: "text-right max-xl:whitespace-normal",
      esqueleto: "ml-auto w-14",
      celula: ({ aux_transp }) => <Reais valor={aux_transp} />,
   },
   {
      label: "Atualizado",
      ordena: "gravacao",
      esqueleto: "w-18",
      celula: (item) => (
         <span className="text-slate-600 tabular-nums">
            {/* Dia local: em UTC, gravar às 22h mostraria o dia seguinte. */}
            {formatDateFull(dateToIso(gravacao(item)))}
         </span>
      ),
   },
];
