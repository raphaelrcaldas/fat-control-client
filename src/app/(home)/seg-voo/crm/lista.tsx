import { MdGroups } from "react-icons/md";
import { FuncBadge } from "@/components/lista/FuncBadge";
import { definirLista, SITUACOES } from "@/components/lista/listaValidades";
import type { Coluna } from "@/components/lista/MilitaresTable";
import { Validade, Vazio } from "@/components/lista/Validade";
import type { TripCrmOut } from "services/routes/seg-voo/crm";
import { formatDateFull } from "utils/dateHandler";

const nome = (item: TripCrmOut) => `${item.p_g} ${item.nome_guerra}`;

export const LISTA = definirLista({
   docs: [{ key: "crm", label: "CRM", icon: MdGroups }],
   situacoes: SITUACOES,
   opcoes: {},
   militar: (item: TripCrmOut) => ({
      id: item.trip_id,
      pg: item.p_g,
      nome: item.nome_guerra,
      nomeCompleto: item.nome_completo,
   }),
   validadeDe: ({ crm }) => crm?.data_validade,
   porMilitar: (a, b) => nome(a).localeCompare(nome(b)),
});

export const COLUNAS: Coluna<TripCrmOut, "crm">[] = [
   {
      label: "Trigrama",
      esqueleto: "w-8",
      celula: ({ trig }) => (
         <span className="text-slate-600 uppercase">{trig}</span>
      ),
   },
   {
      label: "Função",
      esqueleto: "h-5 w-11",
      celula: ({ func }) => <FuncBadge func={func} />,
   },
   {
      label: "Realização",
      esqueleto: "w-20",
      celula: ({ crm }) =>
         crm?.data_realizacao ? (
            <span className="text-slate-600 tabular-nums">
               {formatDateFull(crm.data_realizacao)}
            </span>
         ) : (
            <Vazio />
         ),
   },
   {
      label: "Validade",
      ordena: "crm",
      className: "whitespace-nowrap",
      esqueleto: "w-20",
      celula: ({ crm }) => <Validade data={crm?.data_validade} />,
   },
];
