"use client";
import { Fragment, useMemo } from "react";
import { FaSliders } from "react-icons/fa6";
import { HiOutlineClipboardList } from "react-icons/hi";
import { usePersistedState } from "@/hooks/usePersistedState";
import { useQuadsContext } from "../../context/quads";
import { PermBased } from "../../hooks/usePermBased";
import { useFuncoes, useQuads, useQuadsTypes } from "@/hooks/queries";
import { useDragScroll } from "./hooks/useDragScroll";
import { useEnsureValidQuadType } from "./hooks/useEnsureValidQuadType";
import { resolveQuadNames } from "./utils/resolveQuadNames";
import { sortQuads, QuadOrdem } from "./utils/sortQuads";
import { QuadsToolbar } from "./components/QuadsToolbar";
import { QuadsBoard } from "./components/QuadsBoard";
import { QuadsOrfaosAlert } from "./components/QuadsOrfaosAlert";
import { QuadsEqualizarAlert } from "./components/QuadsEqualizarAlert";
import { NomeQuadrinho } from "./components/NomeQuadrinho";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { StaleNotice } from "@/components/ui/StaleNotice";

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

   const {
      label,
      isError: funcoesError,
      refetch: refetchFuncoes,
   } = useFuncoes();
   const contexto = (
      <>
         {label(quadFunc)} · <NomeQuadrinho grupo={groupName} tipo={typeName} />
      </>
   );

   const orderedQuads = useMemo(() => sortQuads(quads, ordem), [quads, ordem]);

   const dragProps = useDragScroll();

   return (
      <div className="space-y-2">
         <PageHeader
            icon={HiOutlineClipboardList}
            section="Gestão Operacional"
            title="Quadrinhos"
         >
            {/* `hidden sm:flex`: configurar tipos de quadrinho é trabalho de
                mesa — a tela de gerência é uma tabela de administração. */}
            <PermBased resource="ops.quadrinhos" requiredPerm="create">
               <HeaderAction
                  href="/ops/quads/gerenciar"
                  icon={FaSliders}
                  label="Gerenciar"
                  variant="outline"
                  className="hidden sm:flex"
               />
            </PermBased>
         </PageHeader>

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

         {funcoesError && (
            <StaleNotice
               role="alert"
               message="Não foi possível carregar as funções da unidade"
               onRetry={refetchFuncoes}
            />
         )}

         {/* Os dois falam só da função e do quadrinho abertos; a `key` impede
             que a janela de um passe para o outro. */}
         <PermBased resource="ops.quadrinhos" requiredPerm="delete">
            <Fragment key={`${quadFunc}-${quadType}`}>
               <QuadsOrfaosAlert params={params} contexto={contexto} />
               <QuadsEqualizarAlert
                  params={params}
                  ordem={ordem}
                  contexto={contexto}
               />
            </Fragment>
         </PermBased>

         <QuadsBoard
            quads={orderedQuads}
            groupName={groupName}
            typeName={typeName}
            isLoading={loadingQuads}
            isFetching={isFetching}
            isError={isError}
            typesError={typesError && quadsType.length === 0}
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
