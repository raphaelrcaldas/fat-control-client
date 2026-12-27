/** A missão excluída tira a tela dela: a lista devolve o foco à aba. */
export const exclusaoDeMissao = { feita: false };

export function focarAba() {
   document
      .querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
      ?.focus({ preventScroll: true });
}
