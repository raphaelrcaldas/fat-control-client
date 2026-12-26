import type { UseQueryResult } from "@tanstack/react-query";

/** Várias consultas como uma só, para a tela que precisa de todas. Tentar de novo
 *  refaz só as que falharam. */
export function juntarConsultas<T>(
   consultas: UseQueryResult<unknown>[],
   montar: () => T
) {
   const falhas = consultas.filter((c) => c.isError);
   return {
      data: consultas.every((c) => c.data !== undefined) ? montar() : undefined,
      isError: falhas.length > 0,
      isFetching: consultas.some((c) => c.isFetching),
      isPlaceholderData: consultas.some((c) => c.isPlaceholderData),
      error: falhas[0]?.error ?? null,
      refetch: () => falhas.forEach((c) => c.refetch()),
   };
}
