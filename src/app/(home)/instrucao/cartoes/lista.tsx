import { definirLista } from "@/components/lista/listaValidades";
import type { Coluna } from "@/components/lista/MilitaresTable";
import { Validade, Vazio } from "@/components/lista/Validade";
import { nomeContem } from "@/utils/buscaNome";
import type {
   CartoesPublic,
   TripCartoesOut,
} from "services/routes/instrucao/cartoes";
import {
   DOCS,
   situacaoDe,
   validadeDe,
   type Documento,
   type Idioma,
   type Prova,
} from "./documentos";

const soDigitos = (texto: string) => texto.replace(/\D/g, "");

export const LISTA = definirLista({
   docs: DOCS,
   situacoes: ["expired", "due", "valid", "empty"],
   opcoes: {
      cartao: {
         label: "Cartão",
         opcoes: [
            { value: "com", label: "Com cartão" },
            { value: "sem", label: "Sem cartão" },
         ],
         className: "md:w-28 xl:w-36",
      },
   },
   funcao: false,
   busca: {
      placeholder: "Nome ou SARAM...",
      casa: (
         { p_g, nome_guerra, nome_completo, saram }: TripCartoesOut,
         busca
      ) =>
         nomeContem(busca, `${p_g} ${nome_guerra}`, nome_completo) ||
         // SARAM com ou sem pontuação. Com letra no meio não é SARAM: os
         // dígitos soltos de "jo2" casariam qualquer um.
         (/^[\d.\-\s]*\d[\d.\-\s]*$/.test(busca) &&
            soDigitos(saram ?? "").includes(soDigitos(busca))),
   },
   militar: (item: TripCartoesOut) => ({
      id: item.trip_id,
      pg: item.p_g,
      nome: item.nome_guerra,
      nomeCompleto: item.nome_completo,
   }),
   validadeDe: ({ cartao }, doc: Documento) => validadeDe(cartao, doc),
   situacaoDe,
});

/** Validade de um documento; no idioma, com o nível antes. */
export function Celula({
   cartao,
   doc,
}: {
   cartao: CartoesPublic | null;
   doc: Prova | Idioma;
}) {
   const data = cartao?.[doc.data];
   const validade = <Validade data={data} situacao={situacaoDe(data)} curta />;
   const nivel = "nivel" in doc && cartao?.[doc.nivel];
   if (!nivel) return validade;
   return (
      <span className="inline-flex items-center gap-1 xl:gap-1.5">
         <span className="min-w-6 rounded border border-slate-300 bg-slate-50 text-center text-[11px] leading-4 font-semibold text-slate-700">
            <span className="sr-only">Nível </span>
            {nivel}
         </span>
         {data ? validade : <Vazio />}
      </span>
   );
}

export const COLUNAS: Coluna<TripCartoesOut, Documento>[] = DOCS.map((doc) => ({
   label: doc.label,
   ordena: doc.key,
   coluna: "nome" in doc ? doc.nome : undefined,
   className: "whitespace-nowrap",
   esqueleto: "w-20",
   celula: ({ cartao }) => <Celula cartao={cartao} doc={doc} />,
}));
