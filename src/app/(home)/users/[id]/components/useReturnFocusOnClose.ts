import { useLayoutEffect, useRef } from "react";

/** Devolve o foco ao lápis quando a edição fecha — só se o foco ficou órfão. */
export function useReturnFocusOnClose(editing: boolean) {
   const ref = useRef<HTMLButtonElement>(null);
   const wasEditing = useRef(false);
   useLayoutEffect(() => {
      if (wasEditing.current && !editing) {
         const active = document.activeElement;
         if (!active || active === document.body) ref.current?.focus();
      }
      wasEditing.current = editing;
   }, [editing]);
   return ref;
}
