import type { TripCartoesOut } from "services/routes/instrucao/cartoes";
import type { CartaoStatus, DocKey } from "../types";
import { DOC_FIELDS, LANG_FIELDS, SEVERIDADES } from "../cartoes.config";
import { getCartaoStatus } from "./cartaoStatus";

/** Recorte por existência do cartão. Na URL: `?cartao=com|sem`; ausente = all. */
export type CartaoPresenca = "all" | "com" | "sem";
export type SortField = "militar" | DocKey;
export type SortDirection = "asc" | "desc";

export interface FiltrosLista {
   busca: string;
   pg: string[];
   cartao: CartaoPresenca;
}

/** Valor desconhecido na URL cai no padrão, em vez de esvaziar a lista. */
export function parseCartaoPresenca(raw: string | null): CartaoPresenca {
   return raw === "com" || raw === "sem" ? raw : "all";
}

/** Sem acento e sem caixa: "JOÃO" e "joao" são a mesma busca. */
export function normalizar(s: string): string {
   return s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
}

const soDigitos = (s: string) => s.replace(/\D/g, "");

/** Termo que é só SARAM: dígitos, com ou sem ponto, hífen e espaço. */
const SARAM_PURO = /^[\d.\-\s]+$/;

function casaBusca(p: TripCartoesOut, termo: string, digitos: string | null) {
   // `P/G NOME` é o que a tabela mostra: "1t fulano" acha o FULANO 1T.
   const textos = [`${p.p_g} ${p.nome_guerra}`, p.nome_completo, p.saram];
   if (textos.some((t) => t && normalizar(t).includes(termo))) return true;
   // SARAM digitado com ou sem pontuação casa o gravado com ou sem ela. Só
   // para termo que é SARAM puro: com letra no meio, os dígitos soltos ("jo2")
   // casariam qualquer SARAM que os contivesse.
   return !!digitos && !!p.saram && soDigitos(p.saram).includes(digitos);
}

/**
 * Busca, P/G e Cartão — tudo no navegador, porque o endpoint não filtra.
 * O recorte do resumo (documento + status) fica de fora: os contadores são
 * calculados sobre este resultado, antes dele.
 */
export function filtrarPilotos(
   pilotos: TripCartoesOut[],
   f: FiltrosLista
): TripCartoesOut[] {
   const termo = normalizar(f.busca.trim());
   const digitos = SARAM_PURO.test(termo) ? soDigitos(termo) : null;
   // `p_g` vem minúsculo da API, mas a URL pode chegar com outra caixa.
   const pgs = new Set(f.pg.map((v) => v.toLowerCase()));

   return pilotos.filter((p) => {
      if (f.cartao === "com" && p.cartao === null) return false;
      if (f.cartao === "sem" && p.cartao !== null) return false;
      if (pgs.size > 0 && !pgs.has(p.p_g.toLowerCase())) return false;
      if (termo && !casaBusca(p, termo, digitos)) return false;
      return true;
   });
}

const VALIDADE: Record<string, (typeof DOC_FIELDS)[number]["validade"]> =
   Object.fromEntries(DOC_FIELDS.map((f) => [f.key, f.validade]));

/**
 * `null` = ordem da API, que já é a antiguidade (o `TripCartoesOut` não traz
 * `posto.ant`, então a antiguidade é o índice na resposta). `militar` é essa
 * mesma ordem, e `desc` a inverte. Documento: pela data ISO, com a data vazia
 * sempre no fim nas duas direções. Estável: o empate mantém a ordem da API.
 */
export function ordenarPilotos(
   pilotos: TripCartoesOut[],
   field: SortField | null,
   dir: SortDirection
): TripCartoesOut[] {
   if (!field) return pilotos;
   if (field === "militar") {
      return dir === "asc" ? pilotos : [...pilotos].reverse();
   }

   const validade = VALIDADE[field];
   const sinal = dir === "asc" ? 1 : -1;
   // `sort` é estável desde o ES2019: o empate preserva a ordem de entrada.
   return [...pilotos].sort((a, b) => {
      const da = validade(a.cartao);
      const db = validade(b.cartao);
      if (!da && !db) return 0;
      if (!da) return 1;
      if (!db) return -1;
      return sinal * da.localeCompare(db);
   });
}

/** Pior status entre os seis documentos: danger > warn > ok > empty. */
export function piorStatus(p: TripCartoesOut): CartaoStatus {
   let pior = SEVERIDADES.length - 1;
   for (const f of DOC_FIELDS) {
      const i = SEVERIDADES.indexOf(getCartaoStatus(f.validade(p.cartao)));
      if (i < pior) pior = i;
   }
   return SEVERIDADES[pior];
}

const NIVEL: Record<string, (typeof LANG_FIELDS)[number]["level"]> =
   Object.fromEntries(LANG_FIELDS.map((f) => [f.key, f.level]));

/**
 * Nível do idioma do documento `key` (`null` sem nível); `undefined` quando o
 * documento é prova e não tem nível — é o que `DocValidade` usa para escolher
 * entre o chip do nível e o ponto.
 */
export function nivelDoDoc(
   key: string,
   cartao: TripCartoesOut["cartao"]
): string | null | undefined {
   return NIVEL[key]?.(cartao);
}

/** Verbo do nome acessível: o que o modal vai permitir fazer. */
export function verboDoCartao(
   temCartao: boolean,
   podeCriar: boolean,
   podeEditar: boolean
): string {
   if (temCartao) return podeEditar ? "Editar" : "Ver";
   return podeCriar ? "Cadastrar" : "Ver";
}
