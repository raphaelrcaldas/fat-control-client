import { Button } from "flowbite-react";
import { HiChevronRight } from "react-icons/hi";
import type { MissaoCustos } from "services/routes/cegep/missoes";
import { SituacaoCustoAviso } from "../../../components/SituacaoCustoAviso";
import { CustoGrupoSituacao } from "./CustoGrupoSituacao";
import { TEXTOS_CUSTO, resumoCusto } from "./custosMissao";

interface CustoPreviaProps {
   custos: MissaoCustos;
   /** Linha de militar → `userId`; "Memória completa" → `null`. */
   onAbrirPainel: (userId: number | null) => void;
}

/**
 * Conteúdo da prévia do custo da missão: total, um bloco por situação com os
 * militares e o atalho para a memória completa.
 *
 * Só o conteúdo — quem monta o Popover (desktop) ou a folha de baixo
 * (celular) é o `CustoMissao`, que também define largura e altura máxima.
 * Para a rolagem ficar só na lista, o contêiner deve ser uma coluna flex com
 * altura máxima (ex.: `flex max-h-[85dvh] flex-col`): cabeçalho e rodapé são
 * fixos e o miolo rola.
 *
 * Nenhuma conta aqui: todo valor e todo texto vêm de `resumoCusto`.
 */
export function CustoPrevia({ custos, onAbrirPainel }: CustoPreviaProps) {
   const resumo = resumoCusto(custos);

   if (resumo.estado === "invalido") {
      return (
         <div className="flex min-h-0 flex-1 flex-col">
            <div className="space-y-1.5 px-3 py-2.5">
               <Titulo />
               <p className="text-base font-semibold text-slate-700">
                  {TEXTOS_CUSTO.indisponivel}
               </p>
               <SituacaoCustoAviso situacao={resumo.situacao} variant="linha" />
               <p className="text-xs text-slate-500">
                  {TEXTOS_CUSTO.semValores}
               </p>
            </div>
         </div>
      );
   }

   if (resumo.estado === "semPernoites") {
      return (
         <div className="flex min-h-0 flex-1 flex-col">
            <div className="space-y-1.5 px-3 py-2.5">
               <Titulo />
               <SituacaoCustoAviso situacao={resumo.situacao} variant="linha" />
               <p className="text-xs text-slate-500">
                  {TEXTOS_CUSTO.semPernoites}
               </p>
            </div>
         </div>
      );
   }

   return (
      <div className="flex min-h-0 flex-1 flex-col">
         {/* Cabeçalho fixo */}
         <div className="shrink-0 space-y-1 border-b border-slate-200 px-3 py-2.5">
            <Titulo />
            <p
               title={resumo.totalTexto}
               className="truncate text-2xl leading-tight font-bold whitespace-nowrap text-slate-900 tabular-nums"
            >
               {resumo.totalTexto}
            </p>
            {resumo.apuradoEm && (
               <p
                  title={resumo.apuradoEm}
                  className="truncate text-xs text-slate-500 tabular-nums"
               >
                  {resumo.apuradoEm}
               </p>
            )}
            <SituacaoCustoAviso situacao={resumo.situacao} variant="linha" />
         </div>

         {/* Miolo rolável: só ele cresce e rola com 20+ militares */}
         <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-1 py-1.5">
            {resumo.grupos.map((grupo) => (
               <CustoGrupoSituacao
                  key={grupo.sit}
                  grupo={grupo}
                  nivelTitulo="h3"
                  // O miolo tem `py-1.5`.
                  grudaEm="-top-1.5"
                  onSelecionar={(id) => onAbrirPainel(id)}
               />
            ))}
         </div>

         {/* Rodapé fixo */}
         <div className="shrink-0 border-t border-slate-200 p-2">
            <Button
               color="alternative"
               size="sm"
               className="focus-visible:outline-primary-500 w-full focus:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid"
               onClick={() => onAbrirPainel(null)}
            >
               {TEXTOS_CUSTO.memoriaCompleta}
               <HiChevronRight aria-hidden className="ml-1 h-4 w-4" />
            </Button>
         </div>
      </div>
   );
}

function Titulo() {
   return (
      <h2 className="text-xs font-medium text-slate-500">
         {TEXTOS_CUSTO.titulo}
      </h2>
   );
}
