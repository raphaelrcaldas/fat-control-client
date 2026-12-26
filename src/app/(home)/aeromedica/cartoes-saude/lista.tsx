import { FaFighterJet } from "react-icons/fa";
import { HiEye, HiPaperClip } from "react-icons/hi";
import { MdMonitorHeart } from "react-icons/md";
import { definirLista, SITUACOES } from "@/components/lista/listaValidades";
import type { Coluna } from "@/components/lista/MilitaresTable";
import { Validade, Vazio } from "@/components/lista/Validade";
import type { UserCartaoSaude } from "services/routes/aeromedica/cartoesSaude";
import { compareByAntiguidade } from "utils/sortByAntiguidade";
import { DOCS, type Documento } from "./types";

export const LISTA = definirLista({
   docs: [
      { key: "cemal", label: "CEMAL", icon: MdMonitorHeart },
      { key: "tovn", label: "TOVN", icon: HiEye },
      { key: "imae", label: "IMAE", icon: FaFighterJet },
   ],
   situacoes: SITUACOES,
   opcoes: {
      trip: {
         label: "Vínculo",
         padrao: "Tripulantes",
         opcoes: [
            { value: "naoTrip", label: "Não tripulantes" },
            { value: "todos", label: "Todos os militares" },
         ],
         semFuncao: "naoTrip",
         antes: true,
         className: "md:w-28 xl:w-36",
      },
      ata: {
         label: "Ata",
         opcoes: [
            { value: "com", label: "Com ata" },
            { value: "sem", label: "Sem ata" },
         ],
         className: "md:w-24 xl:w-28",
      },
   },
   militar: ({ user }: UserCartaoSaude) => ({
      id: user.id,
      pg: user.posto.short,
      nome: user.nome_guerra,
      nomeCompleto: user.nome_completo,
   }),
   validadeDe: ({ cartao }, doc) => cartao?.[doc],
   porMilitar: (a, b) => compareByAntiguidade(a.user, b.user),
});

/** Há ata com a mesma validade do CEMAL. */
export const ClipeAta = () => (
   <HiPaperClip
      role="img"
      aria-label="Ata anexada"
      className="size-4 shrink-0 text-slate-500"
   />
);

export const COLUNAS: Coluna<UserCartaoSaude, Documento>[] = [
   {
      label: "Prontuário",
      esqueleto: "w-16",
      celula: ({ cartao }) =>
         cartao?.prontuario ? (
            <span className="text-slate-600 tabular-nums">
               {cartao.prontuario}
            </span>
         ) : (
            <Vazio />
         ),
   },
   {
      label: "Ata",
      esqueleto: "w-4",
      celula: ({ cemal_tem_ata }) => (cemal_tem_ata ? <ClipeAta /> : <Vazio />),
   },
   ...DOCS.map((doc) => ({
      label: doc.toUpperCase(),
      ordena: doc,
      className: "whitespace-nowrap",
      esqueleto: "w-20",
      celula: ({ cartao }: UserCartaoSaude) => (
         <Validade data={cartao?.[doc]} />
      ),
   })),
];
