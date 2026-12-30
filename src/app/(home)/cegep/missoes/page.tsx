"use client";

import { HiPlus } from "react-icons/hi";
import { IoMdPaper } from "react-icons/io";
import { RegisPage } from "./registros/register";
import { FilterPage } from "./pagamentos/filterPage";
import { ITENS_POR_PAGINA_PADRAO } from "./pagamentos/hooks/usePagamentosFilters";
import { PagamentosSkeleton } from "./pagamentos/components/PagamentosSkeleton";
import { RegistrosSkeleton } from "./registros/components/RegistrosSkeleton";
import { ConfigPage } from "./configuracoes/configPage";
import { CalculadoraPage } from "./calculadora/calculadoraPage";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { usePersistedState } from "@/hooks/usePersistedState";
import { useRouter } from "next/navigation";
import { PermBased } from "@/app/(home)/hooks/usePermBased";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { PageHeader } from "@/components/header/PageHeader";
import { HeaderAction } from "@/components/header/HeaderAction";
import { Tabs } from "@/components/ui/tabs";

// Chaves de filtro e de página que as abas Registros e Pagamentos leem da
// mesma URL. Cada aba começa limpa: trocar de aba apaga todas e só o `tab`
// fica. (O estado de painel aberto fica em `localStorage`, não na URL.)
const CHAVES_DE_FILTRO = [
   "tipo_doc",
   "n_doc",
   "tipo",
   "user",
   "city",
   "sit",
   "etiquetas",
   "internacional",
   "ini",
   "fim",
   "page",
   "per_page",
] as const;

type Aba = "registros" | "pagamentos" | "calculadora" | "configuracoes";

const TAB_NAMES: readonly Aba[] = [
   "registros",
   "pagamentos",
   "calculadora",
   "configuracoes",
];

/** Recuo das abas que ainda desenham o próprio card; Registros e Pagamentos vão
 *  de borda a borda. */
const PAINEL = "animate-fade-in p-2 sm:p-3.5";

/** Lê as preferências só ao montar: a tela de Registros as muda depois de a
 *  página ter montado. */
function EsqueletoRegistros() {
   const [viewMode] = usePersistedState<"cards" | "table">(
      "missoes-view-mode",
      "cards"
   );
   const [painelAberto] = usePersistedState<boolean>(
      "missoes-filtros-expanded",
      true
   );
   return <RegistrosSkeleton viewMode={viewMode} filtros={{ painelAberto }} />;
}

export default function MissPage() {
   const router = useRouter();
   const { searchParams, setParams } = useSearchParamsUpdater();

   const pedida = searchParams.get("tab") as Aba;
   const daUrl: Aba = TAB_NAMES.includes(pedida) ? pedida : "registros";
   // Aba visível no mesmo instante do clique; a URL só comita depois. Ao fim da
   // navegação o valor volta a ser o da URL, que assim também manda no
   // voltar/avançar e no link do menu. Uma só escrita, com `replace`: o filtro
   // e a página da aba anterior não seguem para a nova.
   const [aba, escolherAba] = useEscolhaDaUrl<Aba>(daUrl, (nova) =>
      setParams({
         ...Object.fromEntries(
            CHAVES_DE_FILTRO.map((chave) => [chave, undefined])
         ),
         tab: nova === "registros" ? undefined : nova,
      })
   );
   // Registros e Pagamentos, as telas com filtro na URL, só ficam montadas
   // quando ativas: um painel inativo montado deixaria o debounce de um campo
   // digitado antes da troca gravar o filtro na URL da aba nova. E o painel
   // novo só monta quando a URL comitada também é a dele (`daUrl`): antes disso
   // ela ainda traz os filtros e a página da aba anterior, e a aba nova
   // mostraria os chips deles e consultaria a API com eles. Calculadora e
   // Configurações seguem montadas, para a simulação em andamento não se perder
   // ao alternar de aba.
   return (
      <div className="space-y-2">
         <PageHeader icon={IoMdPaper} section="Gestão CEGEP" title="Missões">
            <PermBased resource="cegep.missoes" requiredPerm="create">
               <HeaderAction
                  icon={HiPlus}
                  label="Nova Missão"
                  onClick={() => router.push("/cegep/missoes/new")}
               />
            </PermBased>
         </PageHeader>

         <div className="overflow-clip rounded border border-slate-200 bg-white shadow-sm">
            <Tabs
               label="Seções de missões"
               value={aba}
               onChange={escolherAba}
               tabs={[
                  {
                     key: "registros",
                     label: "Registros",
                     content: (
                        <div className="animate-fade-in">
                           {daUrl === "registros" ? (
                              <RegisPage />
                           ) : (
                              <EsqueletoRegistros />
                           )}
                        </div>
                     ),
                  },
                  {
                     key: "pagamentos",
                     label: "Pagamentos",
                     content: (
                        <div className="animate-fade-in">
                           {daUrl === "pagamentos" ? (
                              <FilterPage />
                           ) : (
                              <PagamentosSkeleton
                                 comBarra
                                 rows={ITENS_POR_PAGINA_PADRAO}
                              />
                           )}
                        </div>
                     ),
                  },
                  {
                     key: "calculadora",
                     label: "Calculadora",
                     keepMounted: true,
                     content: (
                        <div className={PAINEL}>
                           <CalculadoraPage />
                        </div>
                     ),
                  },
                  {
                     key: "configuracoes",
                     label: "Configurações",
                     keepMounted: true,
                     content: (
                        <div className={PAINEL}>
                           <ConfigPage />
                        </div>
                     ),
                  },
               ]}
            />
         </div>
      </div>
   );
}
