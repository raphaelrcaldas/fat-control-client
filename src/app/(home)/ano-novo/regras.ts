/**
 * Saudação de Ano Novo 2027: temporária. Passado o prazo, apague esta pasta,
 * a linha no layout `(home)`, `public/ano-novo/` e `tests/ano-novo/` (mais o
 * mock em `tests/components/saidaLayout.test.tsx`).
 */

/** Primeiro instante em que a saudação já não aparece (fim de 07/01 em Brasília). */
export const FIM_DA_SAUDACAO = Date.parse("2027-01-08T00:00:00-03:00");

export function dentroDoPrazo(agora: number): boolean {
   return agora < FIM_DA_SAUDACAO;
}

const chave = (userId: number) => `ano-novo-2027:${userId}`;

/** Armazenamento bloqueado conta como não vista: a saudação aparece e fecha. */
export function jaViu(userId: number): boolean {
   try {
      return window.localStorage.getItem(chave(userId)) !== null;
   } catch {
      return false;
   }
}

export function marcarVista(userId: number): void {
   try {
      window.localStorage.setItem(chave(userId), "1");
   } catch {
      // Sem armazenamento, a entrada não pode travar: reaparece na próxima.
   }
}
