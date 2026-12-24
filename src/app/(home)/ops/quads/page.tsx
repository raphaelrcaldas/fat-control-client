"use client";
import { useMemo } from "react";
import Link from "next/link";
import { Button } from "flowbite-react";
import { FaSliders } from "react-icons/fa6";
import { HiOutlineClipboardList } from "react-icons/hi";
import { usePersistedState } from "@/hooks/usePersistedState";
import { useQuadsContext } from "../../context/quads";
import { PermBased } from "../../hooks/usePermBased";
import { useQuads, useQuadsTypes } from "@/hooks/queries";
import { useDragScroll } from "./hooks/useDragScroll";
import { useEnsureValidQuadType } from "./hooks/useEnsureValidQuadType";
import { resolveQuadNames } from "./utils/resolveQuadNames";
import { sortQuads, QuadOrdem } from "./utils/sortQuads";
import { QuadsToolbar } from "./components/QuadsToolbar";
import { QuadsBoard } from "./components/QuadsBoard";
import { QuadsOrfaosAlert } from "./components/QuadsOrfaosAlert";

export default function QuadPage() {
   const [ordem, setOrdem] = usePersistedState<QuadOrdem>("quads.ordem", "opr");

   const { quadFunc, setQuadFunc, quadType, setQuadType, visual, setVisual } =
      useQuadsContext();

   const {
      data: quadsType = [],
      isLoading: loadingTypes,
      isError: typesError,
      refetch: refetchTypes,
   } = useQuadsTypes();

   // Sem `proj`: o quadro cobre todos os projetos operados pela org ativa.
   const params = useMemo(
      () => ({
         funcao: quadFunc,
         tipo_quad: quadType,
      }),
      [quadFunc, quadType]
   );

   const {
      data: quadsData,
      isLoading: loadingQuads,
      isFetching,
      isError,
      refetch,
   } = useQuads(params);

   const quads = quadsData ?? [];

   useEnsureValidQuadType(quadsType, quadFunc, quadType, setQuadType);

   const { groupName, typeName } = useMemo(
      () => resolveQuadNames(quadsType, quadType),
      [quadsType, quadType]
   );

   const orderedQuads = useMemo(() => sortQuads(quads, ordem), [quads, ordem]);

   const dragProps = useDragScroll();

   return (
      <div className="space-y-2">
         {/* Masthead — referência canônica (ops/operacoes) */}
         <header className="relative overflow-hidden rounded border border-slate-200 bg-white px-5 py-4 shadow-sm">
            {/* Espinha de marca — ecoa a espinha dos cards */}
            <span
               aria-hidden
               className="bg-primary-600 absolute top-0 left-0 h-full w-1"
            />

            <div className="relative flex items-center justify-between gap-4">
               <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                  <div className="bg-primary-50 text-primary-600 ring-primary-100 grid h-12 w-12 shrink-0 place-items-center rounded-md ring-1 ring-inset">
                     <HiOutlineClipboardList className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                     <span className="text-primary-600 block font-mono text-[10px] font-bold tracking-[0.3em] uppercase">
                        Gestão Operacional
                     </span>
                     <h1 className="text-xl leading-none font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
                        Quadrinhos
                     </h1>
                  </div>
               </div>

               {/* `hidden sm:flex`: configurar tipos de quadrinho é trabalho
                   de mesa — a tela de gerência é uma tabela de administração,
                   não algo que se faça no celular. No masthead do telefone o
                   botão só disputava largura com o título. */}
               <PermBased resource="ops.quadrinhos" requiredPerm="create">
                  <Button
                     as={Link}
                     href="/ops/quads/gerenciar"
                     color="light"
                     size="sm"
                     className="hidden text-xs font-semibold whitespace-nowrap sm:flex"
                  >
                     <FaSliders className="mr-2 h-4 w-4" />
                     Gerenciar
                  </Button>
               </PermBased>
            </div>
         </header>

         <QuadsToolbar
            quadsType={quadsType}
            quadFunc={quadFunc}
            onQuadFuncChange={setQuadFunc}
            quadType={quadType}
            onQuadTypeChange={setQuadType}
            ordem={ordem}
            onOrdemChange={setOrdem}
            visual={visual}
            onVisualChange={setVisual}
            loadingTypes={loadingTypes}
         />

         <PermBased resource="ops.quadrinhos" requiredPerm="create">
            <QuadsOrfaosAlert />
         </PermBased>

         <QuadsBoard
            quads={orderedQuads}
            groupName={groupName}
            typeName={typeName}
            isLoading={loadingQuads}
            isFetching={isFetching}
            isError={isError}
            typesError={typesError}
            onRetry={() => {
               if (typesError) refetchTypes();
               if (isError) refetch();
            }}
            loadingTypes={loadingTypes}
            dragProps={dragProps}
         />
      </div>
   );
}
