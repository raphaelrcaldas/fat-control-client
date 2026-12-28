"use client";

import { useState } from "react";
import { FaLayerGroup, FaPlus } from "react-icons/fa6";
import { HiTrash } from "react-icons/hi";
import PermDenied from "@/app/components/permDenied";
import { useToast } from "@/app/context/toast";
import { DetailHeader } from "@/components/header/DetailHeader";
import { HeaderAction } from "@/components/header/HeaderAction";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import {
   useDeleteQuadsGroup,
   useDeleteQuadsType,
   useQuadsTypes,
} from "@/hooks/queries";
import type { QuadType, QuadTypeGroup } from "services/routes/quads";
import { usePermBased } from "../../../hooks/usePermBased";
import { GrupoModal } from "./components/GrupoModal";
import { QuadrinhoModal } from "./components/QuadrinhoModal";
import { QuadsGerenciarSkeleton } from "./components/QuadsGerenciarSkeleton";
import { QuadsGroupCard } from "./components/QuadsGroupCard";

type Janela =
   | { tipo: "grupo"; grupo?: QuadTypeGroup }
   | { tipo: "quadrinho"; grupo: QuadTypeGroup; quadrinho?: QuadType };

export default function GerenciarQuadsPage() {
   const { push } = useToast();
   const { hasPerm } = usePermBased();
   const { data, isLoading, isFetching, isError, refetch } = useQuadsTypes();
   const excluirGrupo = useDeleteQuadsGroup();
   const excluirQuadrinho = useDeleteQuadsType();
   const [janela, setJanela] = useState<Janela | null>(null);
   const [excluindo, setExcluindo] = useState<Janela | null>(null);

   if (!hasPerm("ops.quadrinhos", "create")) return <PermDenied />;

   const grupos = data ?? [];
   const alvo =
      excluindo?.tipo === "quadrinho" ? excluindo.quadrinho : excluindo?.grupo;
   const ehGrupo = excluindo?.tipo === "grupo";

   async function excluir() {
      try {
         await (ehGrupo ? excluirGrupo : excluirQuadrinho).mutateAsync(
            alvo!.id
         );
         push({
            type: "success",
            message: `${ehGrupo ? "Grupo" : "Quadrinho"} excluído`,
         });
      } catch (err: unknown) {
         push({
            type: "error",
            message: err instanceof Error ? err.message : "Erro ao excluir",
         });
      }
      setExcluindo(null);
   }

   return (
      <div className="space-y-2">
         <DetailHeader
            backHref="/ops/quads"
            backLabel="Quadrinhos"
            eyebrow="Quadrinhos"
            title="Gerenciar"
         >
            <HeaderAction
               size="xs"
               icon={FaPlus}
               label="Novo grupo"
               onClick={() => setJanela({ tipo: "grupo" })}
            />
         </DetailHeader>

         {isLoading ? (
            <QuadsGerenciarSkeleton />
         ) : isError && !data ? (
            <ErrorState
               title="Não foi possível carregar os quadrinhos"
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : grupos.length === 0 ? (
            <EmptyState
               icon={FaLayerGroup}
               title="Nenhum grupo cadastrado"
               description="Cadastre um grupo para começar a estruturar os quadrinhos."
            />
         ) : (
            grupos.map((grupo) => (
               <QuadsGroupCard
                  key={grupo.id}
                  grupo={grupo}
                  onNovo={() => setJanela({ tipo: "quadrinho", grupo })}
                  onEditar={(quadrinho) =>
                     setJanela(
                        quadrinho
                           ? { tipo: "quadrinho", grupo, quadrinho }
                           : { tipo: "grupo", grupo }
                     )
                  }
                  onExcluir={(quadrinho) => {
                     // A API recusaria: avisar antes poupa a pergunta.
                     if (!quadrinho && grupo.types.length > 0)
                        return push({
                           type: "error",
                           message:
                              "Exclua os quadrinhos do grupo antes de excluí-lo",
                        });
                     setExcluindo(
                        quadrinho
                           ? { tipo: "quadrinho", grupo, quadrinho }
                           : { tipo: "grupo", grupo }
                     );
                  }}
               />
            ))
         )}

         {janela?.tipo === "grupo" && (
            <GrupoModal grupo={janela.grupo} onClose={() => setJanela(null)} />
         )}
         {janela?.tipo === "quadrinho" && (
            <QuadrinhoModal
               grupo={janela.grupo}
               quadrinho={janela.quadrinho}
               onClose={() => setJanela(null)}
            />
         )}

         <ConfirmModal
            show={!!excluindo}
            title={ehGrupo ? "Excluir grupo" : "Excluir quadrinho"}
            description={
               <>
                  <strong className="uppercase">{alvo?.long}</strong>
                  {!ehGrupo && (
                     <>
                        , do grupo{" "}
                        <span className="capitalize">
                           {excluindo?.grupo?.long}
                        </span>
                        ,
                     </>
                  )}{" "}
                  será excluído.
               </>
            }
            icon={HiTrash}
            confirmButtonText="Excluir"
            isLoading={excluirGrupo.isPending || excluirQuadrinho.isPending}
            onClose={() => setExcluindo(null)}
            onConfirm={excluir}
         />
      </div>
   );
}
