import { useRef, type MouseEvent as CliqueReact } from "react";

/**
 * A linha da tabela e o cabeçalho do cartão abrem o registro pelo link dele: o
 * clique fora do link é repassado a ele, com o Ctrl de abrir em nova aba. Quem
 * só selecionou um texto não navega.
 */
export function useLinhaLink() {
   const linkRef = useRef<HTMLAnchorElement>(null);

   const abrir = (e: CliqueReact) => {
      if ((e.target as Element).closest("a")) return;
      if (window.getSelection()?.toString()) return;
      linkRef.current?.dispatchEvent(new MouseEvent("click", e.nativeEvent));
   };

   return { linkRef, abrir };
}
