"use client";

import { useState } from "react";
import { FaListOl, FaUserGroup } from "react-icons/fa6";
import {
   ListaCadastro,
   type ColunaCadastro,
} from "@/components/lista/ListaCadastro";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getFuncColors } from "@/constants/tripulantes/funcoes";
import { useFuncoesCatalogo } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import type { Funcao } from "services/routes/funcs";
import { FuncaoModal } from "./FuncaoModal";
import { PosicoesModal } from "./PosicoesModal";

const Codigo = ({ funcao }: { funcao: Funcao }) => (
   <span
      className={cn(
         "grid size-8 shrink-0 place-items-center rounded-md text-xs font-bold uppercase",
         getFuncColors(funcao.cor).badge
      )}
   >
      {funcao.cod}
   </span>
);

const Posicoes = ({ funcao }: { funcao: Funcao }) =>
   funcao.posicoes.length > 0 ? (
      <span className="flex flex-wrap gap-1">
         {funcao.posicoes.map((p) => (
            <span
               key={p.id}
               title={p.nome}
               className="rounded border border-slate-200 bg-slate-50 px-1.5 text-xs leading-5 font-semibold text-slate-700"
            >
               {p.cod}
            </span>
         ))}
      </span>
   ) : (
      <span className="text-slate-500">
         {funcao.esporadica ? "Esporádica, sem controle" : "Nenhuma"}
      </span>
   );

/** Catálogo comum a todas as unidades; cada uma escolhe em `/config` quais
 *  opera. */
export default function AdminFuncoesPage() {
   const consulta = useFuncoesCatalogo(true);
   const [posicoesDe, setPosicoesDe] = useState<Funcao | null>(null);

   const colunas: ColunaCadastro<Funcao>[] = [
      {
         label: "Código",
         className: "w-20",
         esqueleto: "size-8",
         celula: (f) => <Codigo funcao={f} />,
      },
      {
         label: "Nome",
         esqueleto: "w-28",
         celula: (f) => (
            <span className="font-medium text-slate-800">{f.nome}</span>
         ),
      },
      { label: "Curto", esqueleto: "w-16", celula: (f) => f.nome_curto },
      {
         label: "Ordem",
         className: "w-20 tabular-nums",
         esqueleto: "w-4",
         celula: (f) => f.ordem,
      },
      {
         label: "Posições a bordo",
         esqueleto: "h-5 w-32",
         celula: (f) => <Posicoes funcao={f} />,
      },
      {
         label: "Situação",
         className: "w-24",
         esqueleto: "h-5 w-12",
         celula: (f) => (
            <Badge
               className={
                  f.active
                     ? "bg-green-100 text-green-800"
                     : "bg-slate-100 text-slate-600"
               }
            >
               {f.active ? "Ativa" : "Inativa"}
            </Badge>
         ),
      },
      {
         label: "Ações",
         oculto: true,
         className: "w-12 pr-0",
         esqueleto: "size-8",
         noCelular: true,
         celula: (f) => (
            <Button
               variant="ghost"
               size="icon"
               className="size-8"
               aria-label={`Posições a bordo de ${f.nome}`}
               title="Posições a bordo"
               onClick={() => setPosicoesDe(f)}
            >
               <FaListOl />
            </Button>
         ),
      },
   ];

   return (
      <ListaCadastro
         icon={FaUserGroup}
         title="Funções"
         nome="as funções"
         termo={["função", "funções"]}
         consulta={consulta}
         chave={(f) => f.cod}
         rotulo={(f) => f.nome}
         colunas={colunas}
         linha={(f) => (
            <>
               <Codigo funcao={f} />
               <span className="min-w-0 flex-1 text-xs">
                  <span className="flex items-center gap-2">
                     <span
                        className="truncate text-sm font-semibold text-slate-800"
                        title={f.nome}
                     >
                        {f.nome}
                     </span>
                     {!f.active && (
                        <Badge className="bg-slate-100 text-slate-600">
                           Inativa
                        </Badge>
                     )}
                  </span>
                  <Posicoes funcao={f} />
               </span>
            </>
         )}
         linhasNoCelular={2}
         novo="Nova função"
         vazio={{
            title: "Nenhuma função cadastrada",
            description: "Cadastre as funções que as unidades podem operar.",
         }}
         janela={(funcao, onClose) => (
            <FuncaoModal funcao={funcao} onClose={onClose} />
         )}
      >
         {posicoesDe && (
            <PosicoesModal
               funcao={posicoesDe}
               onClose={() => setPosicoesDe(null)}
            />
         )}
      </ListaCadastro>
   );
}
