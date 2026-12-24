"use client";

import { useRouter } from "next/navigation";
import { Button } from "flowbite-react";
import { HiPlus } from "react-icons/hi";
import { TbClipboardList } from "react-icons/tb";

import { PermBased } from "@/app/(home)/hooks/usePermBased";
import { EmptyState } from "@/components/ui/EmptyState";
import { useMissoesGle } from "@/hooks/queries/useGle";

import { MissaoGleCard } from "./components/MissaoGleCard";
import { MissoesSkeleton } from "./components/MissoesSkeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";

/**
 * Os trabalhos de apuração salvos da unidade.
 *
 * A lista serve para **reconhecer e reabrir** uma missão, não para detalhar:
 * o cálculo mora dentro de cada uma, em rota própria.
 */
export function MissoesPage() {
   const router = useRouter();
   const {
      data: missoes,
      isLoading,
      isFetching,
      isError,
      error,
      refetch,
   } = useMissoesGle();

   return (
      <div className="space-y-2">
         <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-600">
               Apurações salvas desta unidade. Abra uma para conferir ou
               corrigir o cálculo.
            </p>
            <PermBased resource="cegep.gle" requiredPerm="create">
               <Button
                  color="primary"
                  size="xs"
                  onClick={() => router.push("/cegep/gle/missoes/nova")}
               >
                  <HiPlus className="mr-1.5 h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Nova missão</span>
                  <span className="sm:hidden">Nova</span>
               </Button>
            </PermBased>
         </div>

         {isLoading ? (
            <MissoesSkeleton />
         ) : isError && !missoes ? (
            <ErrorState
               title="Não foi possível carregar as missões"
               error={error}
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : (missoes ?? []).length === 0 ? (
            <div className="rounded border border-slate-200 bg-white p-5 shadow-sm">
               <EmptyState
                  icon={TbClipboardList}
                  title="Nenhuma missão salva"
                  description="Crie uma missão para registrar os períodos em localidade especial e apurar o valor devido a cada militar."
               />
            </div>
         ) : (
            <>
               {/* Refetch que falha com a lista em tela: mantém o dado e
                   avisa, sem trocar a tela pelo erro. */}
               {isError && (
                  <StaleNotice
                     className="mb-2"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               )}
               <ul className="space-y-2">
                  {(missoes ?? []).map((missao) => (
                     <li key={missao.id}>
                        <MissaoGleCard missao={missao} />
                     </li>
                  ))}
               </ul>
            </>
         )}
      </div>
   );
}
