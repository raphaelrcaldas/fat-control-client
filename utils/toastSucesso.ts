/**
 * Toast de sucesso de uma escrita administrativa a partir da mensagem do
 * servidor. A API acrescenta, depois da frase de sucesso, a lista de missões
 * que continuam sem valor vigente (uma por linha, com a organização): nesse
 * caso o toast vira aviso persistente, com as quebras preservadas, para dar
 * tempo de ler a lista. O aviso leva uma `key` fixa: uma nova escrita com
 * pendência substitui o aviso anterior em vez de empilhar outro por cima.
 */
export function toastSucesso(
   mensagemServidor: string | null | undefined,
   fallback: string
) {
   const message = mensagemServidor?.trim() || fallback;
   if (message.includes("\n")) {
      return {
         key: "pendencias-escrita",
         title: "Concluído com pendências",
         message,
         type: "warning" as const,
         duration: 0,
      };
   }
   return { title: "Sucesso!", message, type: "success" as const };
}
