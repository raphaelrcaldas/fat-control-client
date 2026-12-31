"use client";

import { useRef, useState } from "react";
import { HiX } from "react-icons/hi";
import type { MissaoCustos, Pernoite } from "services/routes/cegep/missoes";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
   Popover,
   PopoverContent,
   PopoverTrigger,
} from "@/components/ui/popover";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import { CustoGatilho } from "./CustoGatilho";
import { CustoPainel } from "./CustoPainel";
import { CustoPrevia } from "./CustoPrevia";
import { TEXTOS_CUSTO } from "./custosMissao";

interface CustoMissaoProps {
   custos: MissaoCustos;
   /** Recarregando a missão com o valor antigo em tela: o gatilho esmaece. */
   atualizando?: boolean;
   pernoitesMissao: Pick<
      Pernoite,
      "id" | "data_ini" | "data_fim" | "cidade_id"
   >[];
}

/**
 * Custo da missão no cabeçalho: o botão, a prévia (balão; no celular, folha de
 * baixo) e o painel com a memória de cálculo. Um aberto por vez.
 */
export function CustoMissao({
   custos,
   atualizando = false,
   pernoitesMissao,
}: CustoMissaoProps) {
   const [aberto, setAberto] = useState<"previa" | "painel" | null>(null);
   // Continua valendo com o painel fechado: ele ainda aparece ao deslizar.
   const [militarId, setMilitarId] = useState<number | null>(null);
   const celular = useAbaixoDe("sm");
   // Mudou o tamanho da tela com a prévia aberta: ela trocaria de janela, então
   // fecha.
   const [celularAnterior, setCelularAnterior] = useState(celular);
   if (celularAnterior !== celular) {
      setCelularAnterior(celular);
      if (aberto === "previa") setAberto(null);
   }
   const gatilhoRef = useRef<HTMLButtonElement>(null);
   const abrindoPainel = useRef(false);

   const mudarPrevia = (abrir: boolean) => {
      abrindoPainel.current = false;
      setAberto(abrir ? "previa" : null);
   };
   const abrirPainel = (id: number | null) => {
      abrindoPainel.current = true;
      setMilitarId(id);
      setAberto("painel");
   };
   // A prévia que dá lugar ao painel não devolve o foco ao botão.
   const focoAoFechar = () =>
      abrindoPainel.current ? false : gatilhoRef.current;

   const previa = <CustoPrevia custos={custos} onAbrirPainel={abrirPainel} />;

   return (
      <>
         <Popover
            open={aberto === "previa" && !celular}
            onOpenChange={mudarPrevia}
         >
            <PopoverTrigger
               render={
                  <CustoGatilho
                     ref={gatilhoRef}
                     custos={custos}
                     atualizando={atualizando}
                     aria-expanded={aberto === "previa"}
                  />
               }
            />
            <PopoverContent
               align="end"
               aria-label={TEXTOS_CUSTO.titulo}
               finalFocus={focoAoFechar}
               className="flex max-h-[min(480px,var(--available-height))] w-[320px] flex-col overflow-hidden"
            >
               {previa}
            </PopoverContent>
         </Popover>

         <Dialog
            open={aberto === "previa" && celular}
            onOpenChange={mudarPrevia}
         >
            <DialogContent
               aria-label={TEXTOS_CUSTO.titulo}
               finalFocus={focoAoFechar}
               className="relative"
            >
               <button
                  type="button"
                  onClick={() => mudarPrevia(false)}
                  aria-label={`${TEXTOS_CUSTO.fechar} ${TEXTOS_CUSTO.titulo.toLowerCase()}`}
                  className="focus-visible:ring-primary absolute top-1.5 right-1.5 grid size-9 place-items-center rounded text-slate-500 outline-hidden hover:bg-slate-100 focus-visible:ring-2"
               >
                  <HiX aria-hidden className="size-5" />
               </button>
               {previa}
            </DialogContent>
         </Dialog>

         <CustoPainel
            open={aberto === "painel"}
            onClose={() => setAberto(null)}
            finalFocus={gatilhoRef}
            custos={custos}
            militarId={militarId}
            onSelecionar={setMilitarId}
            pernoitesMissao={pernoitesMissao}
         />
      </>
   );
}
