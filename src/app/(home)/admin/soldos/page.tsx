"use client";

import { useMemo, useState } from "react";
import { HiCurrencyDollar } from "react-icons/hi";
import { ListaCadastro } from "@/components/lista/ListaCadastro";
import { Badge } from "@/components/ui/badge";
import { NativeSelect } from "@/components/ui/native-select";
import { useSoldos } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import type { SoldoPublic } from "services/routes/admin/soldos";
import { CIRCULO_LABELS, postoGradRecords } from "services/routes/postos";
import {
   colunasVigencia,
   periodo,
   SomenteVigentes,
   StatusVigencia,
   Valor,
} from "../components/vigencia";
import { SoldoModal } from "./SoldoModal";

const CIRCULOS = [...new Set(postoGradRecords.map((p) => p.circulo))];

const CIRCULO_COR: Record<string, string> = {
   of_gen: "bg-red-100 text-red-800",
   of_sup: "bg-cyan-100 text-cyan-800",
   of_int: "bg-yellow-100 text-yellow-800",
   of_sub: "bg-green-100 text-green-800",
   grad: "bg-indigo-100 text-indigo-800",
   praca: "bg-gray-100 text-gray-800",
};

const cor = (soldo: SoldoPublic) =>
   CIRCULO_COR[soldo.posto_grad?.circulo ?? "praca"];
const circuloDe = (soldo: SoldoPublic) =>
   CIRCULO_LABELS[soldo.posto_grad?.circulo ?? ""] ?? "—";
const posto = (soldo: SoldoPublic) => soldo.posto_grad?.mid ?? soldo.pg;

const Sigla = ({ soldo }: { soldo: SoldoPublic }) => (
   <Badge className={cn("w-9 shrink-0 justify-center uppercase", cor(soldo))}>
      {soldo.pg}
   </Badge>
);

export default function SoldosPage() {
   const [circulo, setCirculo] = useState("");
   const [vigentes, setVigentes] = useState(true);
   const consulta = useSoldos({
      circulo: circulo || undefined,
      activeOnly: vigentes,
   });
   const { data } = consulta;
   // Por antiguidade; no mesmo posto, a API já traz o mais novo antes.
   const soldos = useMemo(
      () =>
         data?.toSorted(
            (a, b) => (a.posto_grad?.ant ?? 0) - (b.posto_grad?.ant ?? 0)
         ),
      [data]
   );

   return (
      <ListaCadastro
         icon={HiCurrencyDollar}
         title="Soldos"
         nome="os soldos"
         termo={["soldo", "soldos"]}
         consulta={{ ...consulta, data: soldos }}
         filtros={
            <div className="flex items-center gap-3">
               <div className="min-w-0 flex-1 sm:max-w-52">
                  <NativeSelect
                     aria-label="Círculo"
                     value={circulo}
                     onChange={(e) => setCirculo(e.target.value)}
                  >
                     <option value="">Todos os círculos</option>
                     {CIRCULOS.map((c) => (
                        <option key={c} value={c}>
                           {CIRCULO_LABELS[c]}
                        </option>
                     ))}
                  </NativeSelect>
               </div>
               <SomenteVigentes checked={vigentes} onChange={setVigentes} />
            </div>
         }
         chave={(soldo) => soldo.id}
         rotulo={(soldo) => `${posto(soldo)}, ${periodo(soldo)}`}
         colunas={[
            {
               label: "Posto/Graduação",
               esqueleto: "h-5 w-28",
               celula: (soldo) => (
                  <span className="flex items-center gap-3 font-medium text-slate-800">
                     <Sigla soldo={soldo} />
                     {posto(soldo)}
                  </span>
               ),
            },
            {
               label: "Círculo",
               esqueleto: "h-5 w-24",
               celula: (soldo) => (
                  <Badge className={cor(soldo)}>{circuloDe(soldo)}</Badge>
               ),
            },
            ...colunasVigencia<SoldoPublic>("Data início", "Data fim"),
         ]}
         linha={(soldo) => (
            <>
               <Sigla soldo={soldo} />
               <span className="min-w-0 flex-1 text-xs text-slate-600">
                  <span className="flex items-center gap-2 text-sm">
                     <span
                        className="truncate font-semibold text-slate-800"
                        title={posto(soldo)}
                     >
                        {posto(soldo)}
                     </span>
                     {!vigentes && <StatusVigencia item={soldo} />}
                     <span className="ml-auto">
                        <Valor valor={soldo.valor} />
                     </span>
                  </span>
                  <span className="flex justify-between gap-2">
                     <span className="truncate" title={circuloDe(soldo)}>
                        {circuloDe(soldo)}
                     </span>
                     <span className="shrink-0 tabular-nums">
                        {periodo(soldo)}
                     </span>
                  </span>
               </span>
            </>
         )}
         linhasNoCelular={2}
         novo="Novo soldo"
         vazio={{
            title: "Nenhum soldo encontrado",
            description:
               circulo || vigentes
                  ? "Não há soldo para os filtros escolhidos."
                  : "Cadastre o primeiro soldo.",
         }}
         janela={(soldo, onClose) => (
            <SoldoModal soldo={soldo} onClose={onClose} />
         )}
      />
   );
}
