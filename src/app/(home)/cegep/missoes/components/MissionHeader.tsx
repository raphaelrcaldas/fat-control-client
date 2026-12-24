import type { ReactNode } from "react";
import { HiArrowLeft, HiCheckCircle } from "react-icons/hi";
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
   // Tudo numa linha só, inclusive a 360px: o que dá espaço é o rótulo dos
   // botões virar ícone no celular (ver MissionActionBar), não a quebra de
   // linha. Com os rótulos, ou o grupo caía para baixo ou espremia o "OM 104"
   // até sumir do cabeçalho.
   return (
      <div className="flex items-center gap-2 rounded border border-slate-200 bg-white px-3 py-2 shadow-sm sm:gap-4 sm:px-3.5">
         <button
            onClick={onBack}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200"
            title="Voltar"
         >
            <HiArrowLeft className="h-4.5 w-4.5" />
         </button>

         {/* Só o identificador: a descrição tem campo próprio logo abaixo, e
             repeti-la aqui gastava uma linha do cabeçalho dizendo o que a
             tela já diz. */}
         <div className="min-w-0 flex-1">
            <h1
               title={
                  isNew ? "Nova Missão" : `${tipoDoc} ${nDoc}`.toUpperCase()
               }
               className="truncate text-lg font-bold text-slate-800 uppercase"
            >
               {isNew ? "Nova Missão" : `${tipoDoc} ${nDoc}`}
            </h1>
         </div>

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

         {actions && (
            <div className="ml-auto flex shrink-0 items-center gap-2">
               {actions}
            </div>
         )}
      </div>
   );
}
