"use client";

import { useEffect } from "react";
import {
   useSearchParamsUpdater,
   getStringParam,
} from "@/hooks/useSearchParamsState";
import { HiClipboardList, HiPlus } from "react-icons/hi";
import { ListaPage } from "./listaPage";
import { useListaComiss } from "./useListaComiss";
import { GestaoFiscalPage } from "./gestaoFiscal";
import { PropostasTab } from "./propostas/PropostasTab";
import { PermBased, usePermBased } from "@/app/(home)/hooks/usePermBased";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { Tabs } from "@/components/ui/tabs";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";

type Aba = "registros" | "gestao_fiscal" | "propostas";

export default function ComissPage() {
   const { searchParams, setParams } = useSearchParamsUpdater();
   const { hasPerm } = usePermBased();

   const canViewFiscal = hasPerm("cegep.orcamento", "view");
   const canViewPropostas = hasPerm("cegep.comiss.propostas", "view");

   const pedida = getStringParam(searchParams, "tab", "registros");
   // Sem permissao, ignora o ?tab pedido e cai em "registros"
   const deniedTab =
      (pedida === "gestao_fiscal" && !canViewFiscal) ||
      (pedida === "propostas" && !canViewPropostas);
   const daUrl: Aba =
      !deniedTab && (pedida === "gestao_fiscal" || pedida === "propostas")
         ? pedida
         : "registros";
   const [aba, escolherAba] = useEscolhaDaUrl<Aba>(daUrl, (tab) =>
      setParams({ tab: tab === "registros" ? undefined : tab })
   );

   // Limpa o ?tab proibido da URL para não deixar o estado inconsistente.
   useEffect(() => {
      if (deniedTab) setParams({ tab: undefined });
   }, [deniedTab, setParams]);

   const lista = useListaComiss(aba === "registros");

   return (
      <div className="flex flex-col space-y-2">
         <PageHeader
            icon={HiClipboardList}
            section="Gestão CEGEP"
            title="Comissionamentos"
         >
            {aba === "registros" && (
               <PermBased resource="cegep.comiss" requiredPerm="create">
                  <HeaderAction
                     href="/cegep/comiss/new"
                     icon={HiPlus}
                     label="Novo"
                     aria-label="Novo comissionamento"
                     title="Novo comissionamento"
                  />
               </PermBased>
            )}
         </PageHeader>

         {/* `overflow-clip`, não `hidden`: o cabeçalho da tabela é fixo. */}
         <div className="overflow-clip rounded border border-slate-200 bg-white shadow-sm">
            <Tabs
               label="Seções de comissionamentos"
               value={aba}
               onChange={escolherAba}
               tabs={[
                  {
                     key: "registros",
                     label: (
                        <span className="flex items-center justify-center gap-2">
                           Registros
                           {lista.total !== undefined && (
                              <span className="bg-primary-100 text-primary-700 rounded-full px-2 py-0.5 text-xs font-medium">
                                 {lista.total}
                              </span>
                           )}
                        </span>
                     ),
                     content: <ListaPage lista={lista} />,
                  },
                  ...(canViewFiscal
                     ? [
                          {
                             key: "gestao_fiscal" as const,
                             label: "Gestão Fiscal",
                             content: (
                                <div className="bg-slate-50 p-3">
                                   <GestaoFiscalPage />
                                </div>
                             ),
                          },
                       ]
                     : []),
                  ...(canViewPropostas
                     ? [
                          {
                             key: "propostas" as const,
                             label: "Propostas",
                             content: (
                                <div className="bg-slate-50 p-3">
                                   <PropostasTab />
                                </div>
                             ),
                          },
                       ]
                     : []),
               ]}
            />
         </div>
      </div>
   );
}
