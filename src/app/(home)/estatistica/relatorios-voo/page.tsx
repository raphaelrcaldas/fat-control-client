"use client";

import { useRef, useState } from "react";
import { HiDocumentText, HiExclamation, HiUpload } from "react-icons/hi";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import { useRelatoriosVooPeriodo } from "@/hooks/queries/useRelatoriosVoo";
import { PermBased, usePermBased } from "@/app/(home)/hooks/usePermBased";
import PermDenied from "@/app/components/permDenied";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { cn } from "@/lib/utils";
import { RelatoriosFiltros } from "./components/RelatoriosFiltros";
import { RelatoriosLista } from "./components/RelatoriosLista";
import { RelatoriosSkeleton } from "./components/RelatoriosSkeleton";
import { RelatorioPainel } from "./components/RelatorioPainel";
import { EnvioLoteModal } from "./components/EnvioLoteModal";
import { useRelatoriosParams } from "./hooks/useRelatoriosParams";
import { agruparPorDia } from "./utils/relatorios";

// Altura explícita só a partir de `lg`, para a lista e o PDF rolarem por
// dentro; abaixo disso quem rola é a página.
const ALTURA_PAGINA =
   "flex min-h-0 flex-col space-y-2 lg:h-[calc(100dvh-var(--altura-topo)-(--spacing(4)))] lg:overflow-hidden";

export default function RelatoriosVooPage() {
   // Sem isto, um link direto com `?sel=` cairia no card de erro genérico.
   const { hasPerm } = usePermBased();
   if (!hasPerm("estatistica.relatorios_voo", "view")) return <PermDenied />;
   return <RelatoriosVooConteudo />;
}

function RelatoriosVooConteudo() {
   const filtros = useRelatoriosParams();
   const { daUrl, sel, setParams } = filtros;
   const [envioAberto, setEnvioAberto] = useState(false);
   const compacto = useAbaixoDe("lg");
   const areaRef = useRef<HTMLDivElement>(null);

   const { data, isLoading, isError, isFetching, refetch } =
      useRelatoriosVooPeriodo(daUrl);
   const itens = data?.itens ?? [];
   // No computador o padrão é o primeiro da lista; na janela do celular, só o
   // que a URL pede e está na lista.
   const escolhido = itens.find((r) => r.id === sel);
   const aberto = compacto ? escolhido : (escolhido ?? itens[0]);
   const semNenhum = Object.values(data?.contagem_por_anv ?? {}).every(
      (n) => n === 0
   );
   const fecharSelecao = () => setParams({ sel: undefined });

   const enviar = (
      <PermBased resource="estatistica.relatorios_voo" requiredPerm="create">
         <Button size="xs" onClick={() => setEnvioAberto(true)}>
            <HiUpload aria-hidden />
            Enviar relatórios
         </Button>
      </PermBased>
   );

   return (
      <div className={ALTURA_PAGINA}>
         <PageHeader
            icon={HiDocumentText}
            section="Estatística"
            title="Relatórios de voo"
         >
            <PermBased
               resource="estatistica.relatorios_voo"
               requiredPerm="create"
            >
               <HeaderAction
                  icon={HiUpload}
                  label="Enviar relatórios"
                  onClick={() => setEnvioAberto(true)}
               />
            </PermBased>
         </PageHeader>

         {/* Abaixo de `lg`, filtros e lista dividem o mesmo cartão. */}
         <div
            ref={areaRef}
            tabIndex={-1}
            className="flex flex-col outline-hidden max-lg:overflow-clip max-lg:rounded max-lg:border max-lg:border-slate-200 max-lg:bg-white max-lg:shadow-sm lg:min-h-0 lg:flex-1 lg:space-y-2"
         >
            <RelatoriosFiltros
               filtros={filtros}
               contagem={data?.contagem_por_anv}
               quantidade={isFetching ? undefined : data?.itens.length}
            />
            {isError && data && (
               <StaleNotice
                  className="max-lg:m-2"
                  onRetry={refetch}
                  retrying={isFetching}
               />
            )}
            {isLoading ? (
               <RelatoriosSkeleton />
            ) : !data ? (
               <ErrorState
                  embedded={compacto}
                  title="Não foi possível carregar os relatórios"
                  onRetry={refetch}
                  retrying={isFetching}
               />
            ) : itens.length === 0 ? (
               semNenhum ? (
                  <EmptyState
                     embedded={compacto}
                     icon={HiDocumentText}
                     title="Nenhum relatório no período"
                     description="Os PDFs escaneados aparecem aqui depois de enviados."
                     action={enviar}
                  />
               ) : (
                  <EmptyState
                     embedded={compacto}
                     icon={HiDocumentText}
                     title="Nenhum relatório com esses filtros"
                     description="Tente outra aeronave ou período."
                     action={
                        <Button
                           variant="outline"
                           size="xs"
                           onClick={() => {
                              // O botão some com a escolha.
                              areaRef.current?.focus({ preventScroll: true });
                              filtros.escolher({
                                 ...filtros.exibido,
                                 anv: undefined,
                              });
                           }}
                        >
                           Ver todas as aeronaves
                        </Button>
                     }
                  />
               )
            ) : (
               <>
                  {data.truncado && (
                     <p className="flex items-center gap-2 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 max-lg:m-2">
                        <HiExclamation
                           className="size-4 shrink-0"
                           aria-hidden
                        />
                        {/* Com aeronave filtrada, sugerir o filtro não ajuda. */}
                        {`Mostrando os ${itens.length} relatórios mais recentes do período. Reduza o período${daUrl.anv ? "" : " ou filtre por aeronave"} para ver os demais.`}
                     </p>
                  )}
                  <div
                     className={cn(
                        "grid min-h-0 gap-2 transition-opacity lg:flex-1 lg:grid-cols-[minmax(320px,380px)_minmax(0,1fr)] 2xl:grid-cols-[500px_minmax(0,1fr)]",
                        isFetching && "opacity-50"
                     )}
                  >
                     <RelatoriosLista
                        grupos={agruparPorDia(itens)}
                        selecionado={aberto?.id ?? null}
                        onSelecionar={(id) => setParams({ sel: String(id) })}
                     />
                     {aberto && !compacto && (
                        <RelatorioPainel
                           key={aberto.id}
                           relatorio={aberto}
                           onFechar={fecharSelecao}
                           onExcluido={fecharSelecao}
                           areaRef={areaRef}
                        />
                     )}
                  </div>
               </>
            )}
         </div>

         {compacto && aberto && (
            <RelatorioPainel
               key={aberto.id}
               compacto
               relatorio={aberto}
               onFechar={fecharSelecao}
               onExcluido={fecharSelecao}
               areaRef={areaRef}
            />
         )}

         <EnvioLoteModal
            aberto={envioAberto}
            onFechar={() => setEnvioAberto(false)}
            areaRef={areaRef}
         />
      </div>
   );
}
