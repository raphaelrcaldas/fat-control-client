import clsx from "clsx";
import {
   FaPlaneArrival,
   FaPlaneDeparture,
   FaRegMoneyBillAlt,
} from "react-icons/fa";
import { PermBased } from "@/app/(home)/hooks/usePermBased";
import type { CenarioCor } from "../cenarioPalette";
import type { PlanoStats } from "../propostaCalc";
import { PlanoMetricCard } from "./PlanoMetricCard";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/ErrorState";

interface PlanoMetricCardsProps {
   total: PlanoStats;
   aberturas: PlanoStats;
   fechamentos: PlanoStats;
   cor: CenarioCor;
   cenarioNome: string;
   /** Exercício em análise — aparece no aviso de teto ausente. */
   ano: number;
   /** Leva ao cadastro do teto do exercício (passa pela guarda de rascunho). */
   onCadastrarTeto: () => void;
   /**
    * Consolidado sendo refeito (troca de exercício). Esmaece os números em vez
    * de trocá-los por skeleton — os dados anteriores continuam legíveis.
    */
   isStale?: boolean;
   /** Primeira carga do consolidado: ainda não há resposta para afirmar nada. */
   isLoading?: boolean;
   /**
    * O consolidado falhou e não há resposta anterior em tela. Sem isto o teto
    * viria `undefined` e a tela afirmaria "sem teto cadastrado" — falso.
    */
   isError?: boolean;
   onRetry: () => void;
   isRetrying?: boolean;
}

export function PlanoMetricCards({
   total,
   aberturas,
   fechamentos,
   cor,
   cenarioNome,
   ano,
   onCadastrarTeto,
   isStale = false,
   isLoading = false,
   isError = false,
   onRetry,
   isRetrying = false,
}: PlanoMetricCardsProps) {
   if (isError && !isLoading) {
      return (
         <ErrorState
            compact
            title={`Não foi possível carregar o consolidado de ${ano}`}
            onRetry={onRetry}
            retrying={isRetrying}
         />
      );
   }

   return (
      <>
         {/* Aviso ÚNICO de teto ausente: antes cada cartão repetia a frase. */}
         {!isLoading && total.semTeto && (
            <Alert tone="warning">
               <div className="flex flex-wrap items-center justify-between gap-2">
                  <p>
                     Sem teto cadastrado para {ano} — os cartões mostram só o
                     comprometido, sem percentual nem saldo.
                  </p>
                  <PermBased resource="cegep.orcamento" requiredPerm="create">
                     <Button
                        size="xs"
                        variant="outline"
                        onClick={onCadastrarTeto}
                     >
                        Cadastrar teto
                     </Button>
                  </PermBased>
               </div>
            </Alert>
         )}

         {/* Uma faixa só, como na Gestão Fiscal. */}
         <div
            className={clsx(
               "grid grid-cols-1 divide-y divide-slate-200 rounded border border-slate-200 bg-white shadow-sm transition-opacity md:grid-cols-3 md:divide-x md:divide-y-0",
               isStale && "opacity-50"
            )}
         >
            <PlanoMetricCard
               label="Orçamento Total (Ano)"
               icon={<FaRegMoneyBillAlt />}
               stats={total}
               cor={cor}
               cenarioNome={cenarioNome}
               isLoading={isLoading}
            />
            {/* Fechamentos antes de Aberturas — mesma ordem da Gestão Fiscal,
                que lê o mesmo orçamento. */}
            <PlanoMetricCard
               label="Fechamentos (Términos)"
               icon={<FaPlaneArrival />}
               stats={fechamentos}
               cor={cor}
               cenarioNome={cenarioNome}
               isLoading={isLoading}
            />
            <PlanoMetricCard
               label="Aberturas (Inícios)"
               icon={<FaPlaneDeparture />}
               stats={aberturas}
               cor={cor}
               cenarioNome={cenarioNome}
               isLoading={isLoading}
            />
         </div>
      </>
   );
}
