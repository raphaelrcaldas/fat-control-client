import type { ReactNode } from "react";
import { HiCheckCircle } from "react-icons/hi";
import { DetailHeader } from "@/components/header/DetailHeader";
import type { SituacaoCusto } from "services/routes/cegep/missoes";
import {
   SituacaoCustoAviso,
   textoSituacaoCusto,
} from "../../components/SituacaoCustoAviso";

interface MissionHeaderProps {
   tipoDoc: string;
   nDoc: string;
   isNew: boolean;
   situacaoCusto?: SituacaoCusto;
   onBack: () => void;
   /**
    * Ações da missão (editar, clonar, deletar, salvar). Ficam aqui, e não numa
    * barra ao pé da página, como no detalhe do comissionamento: no rodapé elas
    * saíam da tela junto com o conteúdo, e numa missão com vinte militares era
    * preciso rolar até o fim para achar o "Editar".
    */
   actions?: ReactNode;
   /**
    * Custo da missão (`CustoMissao`). Quando vem, ocupa o lugar do selo de
    * integridade/situação — o gatilho já carrega o selo. Sem ele (missão
    * nova, clone, edição), o selo de sempre.
    */
   custo?: ReactNode;
}

export function MissionHeader({
   tipoDoc,
   nDoc,
   situacaoCusto,
   isNew,
   onBack,
   actions,
   custo,
}: MissionHeaderProps) {
   const selo = !custo && !isNew;

   return (
      <DetailHeader
         backHref="/cegep/missoes"
         backLabel="Missões"
         onBack={onBack}
         eyebrow="Missões"
         title={isNew ? "Nova Missão" : `${tipoDoc} ${nDoc}`.toUpperCase()}
      >
         {custo}
         {/* Integridade do cache de custos verificada ao abrir a missão.
             Missão nova ainda não foi persistida, logo não há o que verificar. */}
         {selo && textoSituacaoCusto(situacaoCusto) && (
            <SituacaoCustoAviso
               situacao={situacaoCusto}
               variant="icone"
               className="shrink-0"
            />
         )}
         {selo && !textoSituacaoCusto(situacaoCusto) && (
            <div
               className="flex shrink-0 items-center gap-1.5 text-xs text-green-700"
               title="Integridade verificada"
            >
               <HiCheckCircle className="h-4 w-4 shrink-0" />
               <span className="hidden lg:inline">Integridade verificada</span>
            </div>
         )}
         {actions}
      </DetailHeader>
   );
}
