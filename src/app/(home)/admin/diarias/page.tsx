"use client";

import { useState } from "react";
import { HiCurrencyDollar } from "react-icons/hi";
import { ListaCadastro } from "@/components/lista/ListaCadastro";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useDiariaValores, useGruposCidade } from "@/hooks/queries";
import type { DiariaValorPublic } from "services/routes/admin/diarias";
import {
   colunasVigencia,
   periodo,
   SomenteVigentes,
   StatusVigencia,
   Valor,
} from "../components/vigencia";
import { DiariaModal } from "./DiariaModal";
import { gruposPg, tituloCidade, tituloPg } from "./grupos";

export default function DiariasPage() {
   const [vigentes, setVigentes] = useState(true);
   const consulta = useDiariaValores({ activeOnly: vigentes });
   const cidades = useGruposCidade();

   // Só o grupo 1 tem as cidades contadas nos dedos; sem elas, vale o título.
   const cidade = (grupo: number) => {
      if (grupo === 2) return "Demais Capitais";
      if (grupo === 3) return "Demais Localidades";
      return (
         cidades.data
            ?.filter((c) => c.grupo === grupo)
            .map((c) => c.cidade?.nome)
            .filter(Boolean)
            .join(", ") || tituloCidade(grupo)
      );
   };

   return (
      <ListaCadastro
         icon={HiCurrencyDollar}
         title="Diárias"
         nome="as diárias"
         termo={["valor", "valores"]}
         consulta={{
            ...consulta,
            // O nome da linha depende das cidades; a nova tentativa não some com ela.
            data: cidades.isFetched ? consulta.data : undefined,
         }}
         filtros={
            <>
               <SomenteVigentes checked={vigentes} onChange={setVigentes} />
               {cidades.isFetched && !cidades.data && (
                  <StaleNotice
                     message="Não foi possível carregar os nomes das cidades"
                     onRetry={cidades.refetch}
                     retrying={cidades.isFetching}
                  />
               )}
            </>
         }
         grupos={{
            de: (diaria) => diaria.grupo_pg,
            titulo: tituloPg,
            todos: gruposPg(),
            vazio: vigentes
               ? "Nenhum valor vigente"
               : "Nenhum valor cadastrado",
         }}
         chave={(diaria) => diaria.id}
         rotulo={(diaria) =>
            `${tituloPg(diaria.grupo_pg)}, ${cidade(diaria.grupo_cid)}, ${periodo(diaria)}`
         }
         colunas={[
            {
               label: "Grupo cidade",
               esqueleto: "w-44",
               celula: (diaria) => (
                  <span className="font-medium text-slate-800">
                     {cidade(diaria.grupo_cid)}
                  </span>
               ),
            },
            ...colunasVigencia<DiariaValorPublic>("Início", "Fim"),
         ]}
         linha={(diaria) => (
            <>
               <span className="min-w-0 flex-1 text-xs text-slate-600">
                  <span
                     className="block truncate text-sm font-medium text-slate-800"
                     title={cidade(diaria.grupo_cid)}
                  >
                     {cidade(diaria.grupo_cid)}
                  </span>
                  <span className="flex items-center gap-2 tabular-nums">
                     {periodo(diaria)}
                     {!vigentes && <StatusVigencia item={diaria} />}
                  </span>
               </span>
               <span className="shrink-0 text-sm">
                  <Valor valor={diaria.valor} />
               </span>
            </>
         )}
         linhasNoCelular={2}
         novo="Nova diária"
         vazio={{
            title: "Nenhuma diária encontrada",
            description: vigentes
               ? "Nenhum valor está vigente hoje."
               : "Cadastre o primeiro valor de diária.",
         }}
         janela={(diaria, onClose) => (
            <DiariaModal
               diaria={diaria}
               cidade={diaria ? cidade(diaria.grupo_cid) : undefined}
               onClose={onClose}
            />
         )}
      />
   );
}
