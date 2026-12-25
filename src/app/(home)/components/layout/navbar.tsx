"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { HiMenuAlt1 } from "react-icons/hi";
import {
   HiOutlineChevronDoubleLeft,
   HiOutlineChevronDoubleRight,
} from "react-icons/hi2";
import { MdOutlineRateReview } from "react-icons/md";
import { NotificacoesBell } from "./NotificacoesBell";
import { Button } from "@/components/ui/button";
import { Marca } from "./marca";
import { OrgSwitcher } from "./OrgSwitcher";
import { useAuth } from "@/app/context/auth";
import { EnviarFeedbackModal } from "@/components/feedback/EnviarFeedbackModal";

interface NavbarProps {
   menuExpandido: boolean;
   onAlternarMenu: () => void;
   onAbrirMenu: () => void;
}

export default function Navbar({
   menuExpandido,
   onAlternarMenu,
   onAbrirMenu,
}: NavbarProps) {
   const { activeOrg } = useAuth();
   const rotulo = menuExpandido ? "Recolher menu" : "Expandir menu";
   const isSistema = activeOrg === null;

   const [feedbackAberto, setFeedbackAberto] = useState(false);
   // O feedback nasce colado na tela onde a pessoa está: é isso que
   // transforma "o sistema travou" em "a escala travou ao filtrar por
   // função". Na própria caixa de feedbacks não há tela de origem útil.
   const pathname = usePathname();
   const rotaOrigem = pathname === "/admin/feedback" ? null : pathname;

   return (
      <nav
         aria-label="Barra superior"
         className="to-primary-100 fixed top-0 right-0 left-0 z-50 flex h-16 items-center justify-between gap-2 bg-linear-to-r from-white px-3 shadow-lg sm:px-4"
      >
         {/* min-w-0: deixa o bloco da marca ceder espaço ao OrgSwitcher em vez
             de empurrá-lo — em 360px os dois somavam a viewport inteira. */}
         <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
               type="button"
               onClick={onAbrirMenu}
               aria-label="Abrir menu"
               aria-haspopup="dialog"
               className="hover:bg-primary-100 focus-visible:ring-primary-600 flex shrink-0 items-center justify-center rounded transition-colors focus-visible:ring-2 focus-visible:outline-none lg:hidden"
            >
               <HiMenuAlt1 className="text-primary-600 h-7 w-7" />
            </button>
            {/* `-ml-1.5`: ícone no eixo dos do trilho, logo abaixo. */}
            <Button
               variant="ghost"
               size="icon"
               onClick={onAlternarMenu}
               aria-label={rotulo}
               title={rotulo}
               className="-ml-1.5 max-lg:hidden"
            >
               {menuExpandido ? (
                  <HiOutlineChevronDoubleLeft aria-hidden className="size-5" />
               ) : (
                  <HiOutlineChevronDoubleRight aria-hidden className="size-5" />
               )}
            </Button>

            <Marca />
         </div>

         <div className="flex shrink-0 items-center gap-1">
            {/* Some no contexto Sistema: o backend congela o `uae` a partir
                da org ativa, então sem unidade não há a quem endereçar. */}
            {!isSistema && (
               <button
                  type="button"
                  onClick={() => setFeedbackAberto(true)}
                  aria-label="Enviar feedback"
                  title="Enviar feedback"
                  className="hover:bg-primary-100 focus-visible:ring-primary-600 flex items-center justify-center rounded p-1 transition-colors focus-visible:ring-2 focus-visible:outline-none sm:p-1.5"
               >
                  <MdOutlineRateReview className="text-primary-600 h-5 w-5" />
               </button>
            )}
            {/* Diretas ignoram a org ativa (dado da pessoa): o sino aparece
                mesmo no contexto Sistema, ao contrário do botão de feedback
                acima (que precisa de uma `uae` para gravar). */}
            <NotificacoesBell />
            <OrgSwitcher />
         </div>

         <EnviarFeedbackModal
            show={feedbackAberto}
            onClose={() => setFeedbackAberto(false)}
            rota={rotaOrigem}
         />
      </nav>
   );
}
