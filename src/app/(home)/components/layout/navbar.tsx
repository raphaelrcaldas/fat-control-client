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
         className="border-primary-200 relative z-50 flex h-(--altura-topo) shrink-0 items-center justify-between gap-2 border-b bg-white px-2 lg:px-2.5"
      >
         <div className="flex min-w-0 items-center gap-1 lg:gap-2">
            <Button
               variant="ghost"
               size="icon"
               onClick={onAbrirMenu}
               aria-label="Abrir menu"
               aria-haspopup="dialog"
               className="lg:hidden"
            >
               <HiMenuAlt1 aria-hidden className="size-6" />
            </Button>
            {/* Ícone no eixo dos do trilho, logo abaixo. */}
            <Button
               variant="ghost"
               size="icon"
               onClick={onAlternarMenu}
               aria-label={rotulo}
               title={rotulo}
               className="max-lg:hidden"
            >
               {menuExpandido ? (
                  <HiOutlineChevronDoubleLeft aria-hidden className="size-5" />
               ) : (
                  <HiOutlineChevronDoubleRight aria-hidden className="size-5" />
               )}
            </Button>

            <Marca />
         </div>

         <div className="flex shrink-0 items-center lg:gap-1">
            {/* Some no contexto Sistema: o backend congela o `uae` a partir
                da org ativa, então sem unidade não há a quem endereçar. */}
            {!isSistema && (
               <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setFeedbackAberto(true)}
                  aria-label="Enviar feedback"
                  title="Enviar feedback"
               >
                  <MdOutlineRateReview aria-hidden className="size-5" />
               </Button>
            )}
            {/* Diretas ignoram a org ativa (dado da pessoa): o sino aparece
                mesmo no contexto Sistema, ao contrário do botão de feedback
                acima (que precisa de uma `uae` para gravar). */}
            <NotificacoesBell />
            <span
               aria-hidden
               className="mx-1 h-5 w-px bg-slate-200 max-lg:hidden"
            />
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
