import { formatSaveError, type ApiErrorLabels } from "@/../utils/apiErrors";

/**
 * Tradução dos erros de escrita do catálogo de projetos. Conflitos (409:
 * identificador ou modelo repetido, projeto em uso, associação repetida) e
 * 404 chegam com mensagem pronta do backend; aqui só humanizamos o 422 de
 * validação (`body.modelo` → "Modelo: valor inválido").
 */
const LABELS: ApiErrorLabels = {
   fields: {
      id_projeto: "Identificador",
      modelo: "Modelo",
      projeto: "Projeto",
   },
};

/** Converte o erro da mutation em texto pronto para o toast. */
export function formatProjetoSaveError(err: unknown, fallback: string): string {
   return formatSaveError(err, fallback, LABELS);
}
