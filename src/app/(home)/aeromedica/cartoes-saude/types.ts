/** Documentos do cartão de saúde, na ordem de leitura. */
export const DOCS = ["cemal", "tovn", "imae"] as const;
export type Documento = (typeof DOCS)[number];
