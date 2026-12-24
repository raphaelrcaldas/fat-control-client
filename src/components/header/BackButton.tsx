"use client";

import { HiArrowLeft } from "react-icons/hi";
import { useVoltar } from "@/hooks/useVoltar";

interface BackButtonProps {
   /** Lista a que a tela pertence: destino de quem chegou por link direto. */
   href: string;
   /** Nome dessa lista, como em "Voltar para Operações". */
   label: string;
   /** Troca a ação padrão, para telas que confirmam antes de sair. */
   onBack?: () => void;
   /** Nome do botão quando `onBack` leva a outro lugar que não a origem. */
   backTitle?: string;
}

/** Botão de voltar do sistema: só a seta, sempre à esquerda do título. */
export function BackButton({
   href,
   label,
   onBack,
   backTitle,
}: BackButtonProps) {
   const { voltar, vaiParaHref } = useVoltar(href);
   const nome = backTitle ?? (vaiParaHref ? `Voltar para ${label}` : "Voltar");

   return (
      <button
         type="button"
         onClick={onBack ?? voltar}
         aria-label={nome}
         title={nome}
         className="focus-visible:outline-primary-500 -ml-1.5 grid size-9 shrink-0 place-items-center rounded text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2"
      >
         <HiArrowLeft aria-hidden className="size-5" />
      </button>
   );
}
