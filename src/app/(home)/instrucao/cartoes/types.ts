import type { CardValidity } from "utils/cardValidity";

export type CartaoStatus = CardValidity;

/**
 * Chave de cada documento com validade — as `key` de `DOC_FIELDS`, na mesma
 * ordem. O config tipa `key` como `string`; a união aqui dá nome às colunas
 * ordenáveis. Um teste (`tests/instrucao/cartoesListagem.test.ts`) confere
 * que as duas listas não divergem.
 */
export type DocKey = "ptai" | "tai_s" | "tai_s1" | "cvi" | "esp" | "ing";
