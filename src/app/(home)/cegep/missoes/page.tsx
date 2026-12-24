"use client";

import { TabItem, Tabs, Button, type TabsRef } from "flowbite-react";
import { HiPlus, HiCalculator } from "react-icons/hi";
import { MdOutlineAttachMoney } from "react-icons/md";
import { IoMdPaper, IoMdSettings } from "react-icons/io";
import { RegisPage } from "./registros/register";
import { FilterPage } from "./pagamentos/filterPage";
import { ITENS_POR_PAGINA_PADRAO } from "./pagamentos/hooks/usePagamentosFilters";
import { PagamentosSkeleton } from "./pagamentos/components/PagamentosSkeleton";
import { RegistrosSkeleton } from "./registros/components/RegistrosSkeleton";
import { ConfigPage } from "./configuracoes/configPage";
import { CalculadoraPage } from "./calculadora/calculadoraPage";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { usePersistedState } from "@/hooks/usePersistedState";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PermBased } from "@/app/(home)/hooks/usePermBased";
import { useAbaAtivaVisivel } from "@/hooks/useAbaAtivaVisivel";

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

const TAB_NAMES = [
   "registros",
   "pagamentos",
   "calculadora",
   "configuracoes",
] as const;

// Trilho ativo temático (escala primary-* da org).
const tabsTheme = {
   base: "flex flex-col gap-0",
   tablist: {
      variant: {
         // Mobile: linha única com scroll lateral (itens não encolhem nem
         // quebram — flex-nowrap vence o flex-wrap do base do Flowbite) em vez
         // de grade 2x2. Desktop (md+): flex-wrap normal, sem scroll.
         default:
            "flex flex-nowrap gap-1 overflow-x-auto rounded-t border-b border-slate-200 bg-slate-50 p-2 md:flex-wrap md:overflow-x-visible",
      },
      tabitem: {
         base: "flex shrink-0 items-center justify-center whitespace-nowrap text-xs font-semibold transition-colors first:ml-0 focus:outline-none disabled:cursor-not-allowed disabled:text-gray-400",
         variant: {
            default: {
               base: "rounded px-3 py-2.5 md:px-5",
               active: {
                  on: "bg-primary-600 text-white shadow-sm",
                  off: "text-slate-600 hover:bg-primary-600/10",
               },
            },
         },
      },
   },
   tabpanel: "p-2 sm:p-3.5",
};

export default function MissPage() {
   const router = useRouter();
   const { searchParams, setParams } = useSearchParamsUpdater();

   const activeTabName = searchParams.get("tab") || "registros";
   const activeTabIndex = Math.max(
      TAB_NAMES.indexOf(activeTabName as (typeof TAB_NAMES)[number]),
      0
   );

   // Aba visível, no mesmo instante do clique: o `Tabs` do Flowbite guarda o
   // índice por conta própria e não segue a URL (que só comita depois). Só
   // Registros e Pagamentos, as telas com filtro na URL, ficam montadas apenas
   // quando ativas: o painel inativo seguia montado, e o debounce de um campo
   // digitado antes da troca gravava o filtro na URL da aba nova. Calculadora
   // e Configurações seguem montadas, para a simulação em andamento não se
   // perder ao alternar de aba.
   //
   // O painel antigo some no clique, mas o novo só monta quando a URL
   // comitada também é a dele (`abaVisivel === activeTabIndex`): antes disso a
   // URL ainda traz os filtros e a página da aba anterior, e a aba nova
   // mostraria os chips deles e consultaria a API com eles. Nesse intervalo
   // aparece o esqueleto da aba.
   const [abaVisivel, setAbaVisivel] = useState(activeTabIndex);
   const [viewMode] = usePersistedState<"cards" | "table">(
      "missoes-view-mode",
      "cards"
   );

   // URL que muda por fora (link do menu para `/cegep/missoes`, voltar/avançar):
   // a aba visível e o cabeçalho do `Tabs` seguem a URL, senão o esqueleto
   // ficaria para sempre. O commit da própria troca (`pretendida`) não conta.
   const tabsRef = useRef<TabsRef>(null);
   const pretendida = useRef<number | null>(null);
   const sincronizando = useRef(false);
   useEffect(() => {
      if (pretendida.current === activeTabIndex) {
         pretendida.current = null;
         return;
      }
      pretendida.current = null;
      setAbaVisivel(activeTabIndex);
      sincronizando.current = true;
      tabsRef.current?.setActiveTab(activeTabIndex);
      sincronizando.current = false;
   }, [activeTabIndex]);

   function handleTabChange(index: number) {
      // Chamado pelo `setActiveTab` da sincronização acima: a URL já é esta.
      if (sincronizando.current) return;
      pretendida.current = index;
      setAbaVisivel(index);
      // Uma só escrita, com `replace`: o filtro e a página da aba anterior não
      // seguem para a nova.
      setParams({
         ...Object.fromEntries(
            CHAVES_DE_FILTRO.map((chave) => [chave, undefined])
         ),
         tab: TAB_NAMES[index] === "registros" ? undefined : TAB_NAMES[index],
      });
   }

   const trilhoRef = useAbaAtivaVisivel(activeTabIndex);

   return (
      <div className="space-y-2">
         {/* Masthead — padrão canônico (ops/operacoes) */}
         <header className="relative overflow-hidden rounded border border-slate-200 bg-white px-5 py-4 shadow-sm">
            <span
               aria-hidden
               className="bg-primary-600 absolute top-0 left-0 h-full w-1"
            />

            <div className="relative flex items-center justify-between gap-4">
               <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                  <div className="bg-primary-50 text-primary-600 ring-primary-100 grid h-12 w-12 shrink-0 place-items-center rounded-md ring-1 ring-inset">
                     <IoMdPaper className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                     <span className="text-primary-700 block font-mono text-[10px] font-bold tracking-[0.3em] uppercase">
                        Gestão CEGEP
                     </span>
                     <h1 className="text-xl leading-none font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
                        Missões
                     </h1>
                  </div>
               </div>

               <PermBased resource="cegep.missoes" requiredPerm="create">
                  <Button
                     color="primary"
                     onClick={() => router.push("/cegep/missoes/new")}
                     size="sm"
                     className="text-xs font-semibold whitespace-nowrap"
                  >
                     <HiPlus className="h-4 w-4 sm:mr-2" />
                     <span className="sr-only sm:not-sr-only">Nova Missão</span>
                  </Button>
               </PermBased>
            </div>
         </header>

         {/* Tabs */}
         <div
            ref={trilhoRef}
            className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm"
         >
            <Tabs
               ref={tabsRef}
               aria-label="Tabs de missões"
               onActiveTabChange={handleTabChange}
               theme={tabsTheme}
            >
               <TabItem
                  active={activeTabIndex === 0}
                  title="Registros"
                  icon={IoMdPaper}
               >
                  <div className="animate-fade-in">
                     {abaVisivel === 0 &&
                        (activeTabIndex === 0 ? (
                           <RegisPage />
                        ) : (
                           <RegistrosSkeleton viewMode={viewMode} />
                        ))}
                  </div>
               </TabItem>

               <TabItem
                  active={activeTabIndex === 1}
                  title="Pagamentos"
                  icon={MdOutlineAttachMoney}
               >
                  <div className="animate-fade-in">
                     {abaVisivel === 1 &&
                        (activeTabIndex === 1 ? (
                           <FilterPage />
                        ) : (
                           <div className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
                              <PagamentosSkeleton
                                 rows={ITENS_POR_PAGINA_PADRAO}
                              />
                           </div>
                        ))}
                  </div>
               </TabItem>

               <TabItem
                  active={activeTabIndex === 2}
                  title="Calculadora"
                  icon={HiCalculator}
               >
                  <div className="animate-fade-in">
                     <CalculadoraPage />
                  </div>
               </TabItem>

               <TabItem
                  active={activeTabIndex === 3}
                  title="Configurações"
                  icon={IoMdSettings}
               >
                  <div className="animate-fade-in">
                     <ConfigPage />
                  </div>
               </TabItem>
            </Tabs>
         </div>
      </div>
   );
}
