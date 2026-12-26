import { definirLista, SITUACOES } from "@/components/lista/listaValidades";
import type { Coluna } from "@/components/lista/MilitaresTable";
import { Validade } from "@/components/lista/Validade";
import type { TripPassaporteOut } from "services/routes/inteligencia/passaportes";
import { Numero, Situacao } from "./components/celulas";
import { DOCS, type Documento } from "./types";
import { STATUS_PASSAPORTE } from "./utils/statusPassaporte";

const nome = (item: TripPassaporteOut) => `${item.p_g} ${item.nome_guerra}`;

export const LISTA = definirLista({
   docs: DOCS,
   // Militar sem a data não entra na contagem.
   situacoes: SITUACOES.filter((s) => s !== "empty"),
   opcoes: {
      caderno: {
         label: "Status",
         opcoes: STATUS_PASSAPORTE,
         className: "md:w-28 xl:w-36",
      },
   },
   militar: (item: TripPassaporteOut) => ({
      id: item.trip_id,
      pg: item.p_g,
      nome: item.nome_guerra,
      nomeCompleto: item.nome_completo,
   }),
   validadeDe: ({ passaporte }, doc) => passaporte?.[`validade_${doc}`],
   porMilitar: (a, b) => nome(a).localeCompare(nome(b)),
});

const DIVISA = "border-l border-slate-100";

export const COLUNAS: Coluna<TripPassaporteOut, Documento>[] = [
   {
      label: "Status",
      esqueleto: "w-28",
      celula: ({ passaporte }) => (
         <Situacao status={passaporte?.status_passaporte} />
      ),
   },
   ...DOCS.flatMap(({ key, label }): Coluna<TripPassaporteOut, Documento>[] => [
      {
         label: `Nº ${label.toLowerCase()}`,
         className: DIVISA,
         esqueleto: "w-20",
         celula: ({ passaporte }) => (
            <Numero
               numero={passaporte?.[key]}
               url={passaporte?.[`${key}_url`]}
            />
         ),
      },
      {
         label: "Validade",
         ordena: key,
         coluna: `Validade do ${label.toLowerCase()}`,
         className: "whitespace-nowrap",
         esqueleto: "w-20",
         celula: ({ passaporte }) => (
            <Validade data={passaporte?.[`validade_${key}`]} />
         ),
      },
   ]),
];
