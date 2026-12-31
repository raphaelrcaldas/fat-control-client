"use client";

import { useEffect, useRef } from "react";
import { iniciarCena } from "./motorCena";

export interface CenaProps {
   /** O primeiro quadro saiu. */
   onInicio: () => void;
   /** A mensagem pode entrar. */
   onTexto: () => void;
   /** A animação terminou; é o que libera o botão. */
   onFim: () => void;
}

export default function Cena({ onInicio, onTexto, onFim }: CenaProps) {
   const canvasRef = useRef<HTMLCanvasElement>(null);

   useEffect(
      () =>
         iniciarCena(canvasRef.current!, {
            varBrilho: "--primary-400",
            onInicio,
            onTexto,
            onFim,
         }),
      [onInicio, onTexto, onFim]
   );

   return (
      <canvas
         ref={canvasRef}
         aria-hidden
         className="pointer-events-none fixed inset-0 h-full w-full"
      />
   );
}
