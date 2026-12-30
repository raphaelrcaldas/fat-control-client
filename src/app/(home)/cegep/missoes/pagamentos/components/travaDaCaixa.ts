/**
 * Caixa que não aceita marcação sem sair do Tab: `disabled` tiraria o foco de
 * quem está no teclado.
 */
export const travaDaCaixa = (travada: boolean) => ({
   readOnly: travada,
   "aria-disabled": travada || undefined,
   className: "data-[readonly]:cursor-default data-[readonly]:opacity-50",
});
