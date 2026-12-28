import { useState } from "react";
import { useUpdateEsfAer } from "@/hooks/queries";
import { useToast } from "@/app/context/toast";
import {
   fieldErrorsFrom,
   humanizeValidationErrors,
} from "@/../utils/apiErrors";
import type { EsfAerImportRow } from "../utils";
import type {
   EsfAerUpdateItem,
   EsfAerImportResponse,
} from "services/routes/estatistica/esfAer";

/** Resposta da importação mais o que foi enviado (de onde saem os nomes). */
export type ResultadoImportacao = EsfAerImportResponse & {
   enviados: EsfAerImportRow[];
};

function toUpdateItems(rows: EsfAerImportRow[]): EsfAerUpdateItem[] {
   return rows.map((r) => ({
      tipo: r.tipo,
      modelo: r.modelo,
      grupo: r.grupo,
      programa: r.programa,
      subprograma: r.subprograma,
      aplicacao: r.aplicacao,
      horas_alocadas: r.horasAlocadas,
      meses_sagem: r.meses,
   }));
}

/** Envio da importação: mutation, resultado e erro na linha original. */
export function useEsfAerImport(anoRef: number) {
   const [importResult, setImportResult] = useState<ResultadoImportacao | null>(
      null
   );
   const mutation = useUpdateEsfAer();
   const { push } = useToast();

   const enviar = async (rows: EsfAerImportRow[]): Promise<boolean> => {
      try {
         const result = await mutation.mutateAsync({
            ano_ref: anoRef,
            items: toUpdateItems(rows),
         });
         setImportResult({ ...result, enviados: rows });
         if (result.rows.length > 0) {
            push({
               message: `Importação concluída para ${anoRef}`,
               type: "success",
            });
         }
         return true;
      } catch (err: unknown) {
         const fieldErrors = fieldErrorsFrom(err);
         const sourceLineErrors = fieldErrors
            ? Object.fromEntries(
                 Object.entries(fieldErrors).map(([key, value]) => [
                    key.replace(
                       /(^|\.)items\.(\d+)(?=\.|$)/,
                       (match, prefix: string, index: string) => {
                          const row = rows[Number(index)];
                          // O humanizador soma 1 ao índice para exibir a linha.
                          return row
                             ? `${prefix}items.${row.linha - 1}`
                             : match;
                       }
                    ),
                    value,
                 ])
              )
            : null;
         const message =
            err instanceof Error ? err.message : "Erro ao importar dados";
         const details = sourceLineErrors
            ? humanizeValidationErrors(sourceLineErrors, {
                 fields: {
                    items: "Linha",
                    horas_alocadas: "Alocadas",
                    meses_sagem: "Meses",
                    ano_ref: "Ano",
                 },
                 arrays: { items: "Linha" },
              })
            : [];
         push({
            message: [message, ...details.map((detail) => `• ${detail}`)].join(
               "\n"
            ),
            type: "error",
         });
         return false;
      }
   };

   return {
      importResult,
      setImportResult,
      isPending: mutation.isPending,
      enviar,
   };
}
