"use client";

import { FaBuilding } from "react-icons/fa6";
import {
   ListaCadastro,
   type ColunaCadastro,
} from "@/components/lista/ListaCadastro";
import { useOrganizacoes } from "@/hooks/queries";
import type { Organizacao } from "services/routes/organizacoes";
import { Brasao } from "../components/Brasao";
import { OrganizacaoModal } from "./OrganizacaoModal";

const texto = (valor?: string | null) =>
   valor || <span className="text-slate-500">—</span>;

const COLUNAS: ColunaCadastro<Organizacao>[] = [
   {
      label: "Brasão",
      oculto: true,
      className: "w-14",
      esqueleto: "size-8",
      celula: (org) => <Brasao sigla={org.sigla} />,
   },
   {
      label: "Sigla",
      esqueleto: "w-14",
      celula: (org) => (
         <span className="font-medium text-slate-800 uppercase">
            {org.sigla}
         </span>
      ),
   },
   {
      label: "Sigla 2",
      esqueleto: "w-12",
      celula: (org) => texto(org.sigla_2),
   },
   {
      label: "Sigla 3",
      className: "max-lg:hidden",
      esqueleto: "w-12",
      celula: (org) => texto(org.sigla_3),
   },
   { label: "Nome", esqueleto: "w-48", celula: (org) => org.nome },
   { label: "Codinome", esqueleto: "w-20", celula: (org) => texto(org.alias) },
];

export default function OrganizacoesPage() {
   const consulta = useOrganizacoes();

   return (
      <ListaCadastro
         icon={FaBuilding}
         title="Organizações"
         nome="as organizações"
         termo={["organização", "organizações"]}
         consulta={consulta}
         chave={(org) => org.sigla}
         rotulo={(org) => org.sigla.toUpperCase()}
         colunas={COLUNAS}
         linha={(org) => (
            <>
               <Brasao sigla={org.sigla} />
               <span className="min-w-0 flex-1 text-xs text-slate-600">
                  <span className="flex items-baseline gap-1.5">
                     <span className="text-sm font-semibold text-slate-800 uppercase">
                        {org.sigla}
                     </span>
                     <span className="truncate" title={org.alias ?? undefined}>
                        {org.alias}
                     </span>
                  </span>
                  <span className="block truncate" title={org.nome}>
                     {org.nome}
                  </span>
               </span>
            </>
         )}
         linhasNoCelular={2}
         novo="Nova organização"
         vazio={{
            title: "Nenhuma organização cadastrada",
            description: "Cadastre uma organização para começar.",
         }}
         janela={(org, onClose) => (
            <OrganizacaoModal org={org} onClose={onClose} />
         )}
      />
   );
}
