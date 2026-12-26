"use client";

import { MdOutlineCategory } from "react-icons/md";
import {
   ListaCadastro,
   type ColunaCadastro,
} from "@/components/lista/ListaCadastro";
import { useTiposMissao } from "@/hooks/queries/useTiposMissao";
import type { TipoMissaoPublic } from "services/routes/estatistica/tiposMissao";
import { TipoMissaoModal } from "./TipoMissaoModal";

const COLUNAS: ColunaCadastro<TipoMissaoPublic>[] = [
   {
      label: "Código",
      className: "w-28",
      esqueleto: "w-10",
      celula: (tipo) => (
         <span className="font-mono font-bold text-slate-800">{tipo.cod}</span>
      ),
   },
   {
      label: "Descrição",
      className: "max-w-0",
      esqueleto: "w-48",
      celula: (tipo) => (
         <span className="block truncate text-slate-700" title={tipo.desc}>
            {tipo.desc}
         </span>
      ),
   },
];

/** Tabela global, sem organização: o código classifica as etapas de todas as
 *  unidades e alimenta editor de etapa, simulador, filtros e indicadores. */
export default function AdminTiposMissaoPage() {
   const consulta = useTiposMissao();

   return (
      <ListaCadastro
         icon={MdOutlineCategory}
         title="Tipos de Missão"
         nome="os tipos de missão"
         termo={["tipo", "tipos"]}
         consulta={consulta}
         chave={(tipo) => tipo.id}
         rotulo={(tipo) => tipo.cod}
         colunas={COLUNAS}
         linha={(tipo) => (
            <>
               <span className="font-mono text-xs font-bold text-slate-800">
                  {tipo.cod}
               </span>
               <span
                  className="min-w-0 flex-1 truncate text-xs text-slate-700"
                  title={tipo.desc}
               >
                  {tipo.desc}
               </span>
            </>
         )}
         novo="Novo tipo"
         vazio={{
            title: "Nenhum tipo de missão cadastrado",
            description: "Cadastre os tipos usados para classificar as etapas.",
         }}
         janela={(tipo, onClose) => (
            <TipoMissaoModal tipo={tipo} onClose={onClose} />
         )}
      />
   );
}
