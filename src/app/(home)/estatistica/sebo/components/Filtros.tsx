"use client";
import type { ComponentProps, ReactNode } from "react";
import { ListFilters } from "@/components/lista/ListFilters";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { getOperSigla } from "@/constants/tripulantes/operacionalidade";
import { cn } from "@/lib/utils";
import { colunasDaFuncao } from "../constants";
import type { useSeboFilters } from "../hooks/useSeboFilters";
import { corOper } from "../utils";

const COR_MARCA =
   "border-primary-300 bg-primary-50 text-primary-700 hover:bg-primary-100";

function Chip({
   ativo,
   cor = COR_MARCA,
   className,
   ...props
}: ComponentProps<typeof Button> & { ativo: boolean; cor?: string }) {
   return (
      <Button
         variant="outline"
         size="sm"
         aria-pressed={ativo}
         className={cn(
            "h-[34px] min-w-9 px-2 font-semibold",
            ativo ? cor : "text-slate-600",
            className
         )}
         {...props}
      />
   );
}

/** Grupo de botões: rótulo curto na barra, por extenso no painel. */
function Grupo({
   nome,
   curto = nome,
   titulo = nome,
   children,
}: {
   nome: string;
   curto?: string;
   titulo?: string;
   children: ReactNode;
}) {
   return (
      <div
         role="group"
         aria-label={nome}
         className="flex gap-2 max-xl:flex-col max-xl:gap-1.5 xl:items-center"
      >
         <span aria-hidden className="text-xs font-medium text-slate-600">
            <span className="xl:hidden">{titulo}</span>
            <span className="max-xl:hidden">{curto}</span>
         </span>
         <div className="flex flex-wrap gap-1">{children}</div>
      </div>
   );
}

export function Filtros({
   filtros: f,
   carregando,
}: {
   filtros: ReturnType<typeof useSeboFilters>;
   carregando: boolean;
}) {
   const total = f.trips.length;
   // O painel do gráfico só existe com a tabela: no carregamento, no vazio e no
   // erro sem dados o botão não aponta para ele.
   const temGrafico = f.mostrarGrafico && !carregando && total > 0;
   const funcoes = f.catalogo.funcoes.length
      ? f.catalogo.funcoes
      : [{ cod: f.seboFunc, nome: f.catalogo.label(f.seboFunc) }];

   return (
      <ListFilters
         className="bg-white max-md:shrink-0 md:rounded md:border md:border-slate-200 md:shadow-sm"
         antes={
            <div className="md:w-48 xl:w-32">
               <NativeSelect
                  aria-label="Função"
                  value={f.seboFunc}
                  disabled={f.catalogo.isLoading}
                  onChange={(e) => f.setSeboFunc(e.target.value)}
               >
                  {funcoes.map((func) => (
                     <option key={func.cod} value={func.cod}>
                        {func.nome}
                     </option>
                  ))}
               </NativeSelect>
            </div>
         }
         acao={
            <Chip
               ativo={f.mostrarGrafico}
               aria-controls={temGrafico ? "sebo-grafico" : undefined}
               onClick={() => f.setMostrarGrafico(!f.mostrarGrafico)}
               className="ml-auto hidden xl:inline-flex"
            >
               Gráfico
            </Chip>
         }
         painelAbaixoDe="xl"
         chips={[]}
         onClear={f.limpar}
         podeLimpar={f.foraDoPadrao}
         resumo={f.resumo}
         resultado={
            carregando
               ? "Ver tripulantes"
               : `Ver ${total} tripulante${total === 1 ? "" : "s"}`
         }
      >
         <div className="flex min-w-0 gap-x-4 gap-y-3 max-xl:flex-col xl:flex-1 xl:items-center">
            <Grupo nome="Operacionalidade" curto="Oper.">
               {f.opers.map((oper) => (
                  <Chip
                     key={oper.id}
                     ativo={oper.ativo}
                     cor={corOper(oper.id)}
                     onClick={() => oper.set(!oper.ativo)}
                  >
                     {getOperSigla(oper.id, f.isPilot)}
                  </Chip>
               ))}
            </Grupo>
            {f.isPilot && (
               <Grupo nome="OE">
                  <Chip ativo={f.soO3} onClick={() => f.setSoO3(!f.soO3)}>
                     O3
                  </Chip>
               </Grupo>
            )}
            {/* Validade é estado atual: num ano anterior não há coluna de
                cartão a ligar. A preferência fica guardada. */}
            {!f.anoAnterior && (
               <Grupo nome="Cartões" titulo="Cartões à vista">
                  {colunasDaFuncao(f.isPilot).map((col) => (
                     <Chip
                        key={col.key}
                        ativo={f.infoCols[col.key]}
                        onClick={() =>
                           f.setInfoCols({
                              ...f.infoCols,
                              [col.key]: !f.infoCols[col.key],
                           })
                        }
                     >
                        {col.label}
                     </Chip>
                  ))}
               </Grupo>
            )}
         </div>
      </ListFilters>
   );
}
