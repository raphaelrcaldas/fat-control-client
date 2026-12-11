"use client";

import { useCallback, useLayoutEffect, useRef } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";

type ParamUpdates = Record<string, string | undefined>;

/**
 * Atualização de query: o objeto de mudanças, ou uma função que o calcula a
 * partir da query PRETENDIDA (a mais recente escrita por qualquer instância
 * deste hook, comitada ou não) — para quem deriva o próximo valor do atual
 * (toggle, chip).
 */
type ParamsInput = ParamUpdates | ((atual: URLSearchParams) => ParamUpdates);

interface SetParamsOptions {
   /**
    * `true` empilha uma entrada no histórico (`router.push`) em vez de
    * sobrescrever a atual (`router.replace`, o padrão).
    *
    * Use para mudança que o usuário entende como **navegação** e espera
    * desfazer com o botão voltar — trocar de aba, por exemplo. Não use
    * para filtro digitado: cada tecla viraria uma entrada no histórico e
    * o voltar ficaria inútil.
    */
   push?: boolean;
}

/**
 * Query mais recente PRETENDIDA, compartilhada por TODAS as instâncias do hook
 * (escopo de módulo): a URL é uma só, e uma página pode ter várias instâncias
 * escrevendo nela (`cegep/missoes`: página e hooks de filtro dos painéis;
 * `cegep/comiss`: página e `ListaPage`). Com uma ref por instância, duas
 * escritas de instâncias diferentes antes do commit partiam cada uma da sua
 * query, e a segunda desfazia a primeira.
 *
 * - `pathname`: rota a que a query pretendida pertence. Em outra rota ela não
 *   vale e é descartada — a pretendida de `/a` nunca vaza para `/b`.
 * - `comitada`: última URL comitada vista por alguma instância. A
 *   ressincronização só acontece quando a URL comitada MUDA em relação a ela,
 *   não a cada montagem: uma instância que monta durante uma escrita pendente
 *   ainda vê a URL velha (igual a `comitada`) e não desfaz a escrita.
 *
 * SSR: no servidor, estado de módulo é compartilhado entre requisições. Nada
 * aqui é lido nem escrito no render: só nos `useLayoutEffect` (não rodam no
 * servidor) e em `setParams` (roda em handler ou efeito, nunca no render).
 * Não leia este estado no corpo do hook.
 */
let pretendida: {
   pathname: string;
   comitada: string;
   query: string;
} | null = null;

/**
 * Instâncias montadas. Quando a última desmonta, a query pretendida é
 * descartada: sem isso, uma escrita descartada pelo App Router (outra
 * navegação chegou antes do commit) sobreviveria à saída da tela e voltaria
 * ao remontá-la na mesma URL.
 */
let instanciasMontadas = 0;

/**
 * Hook that provides searchParams for reading and a setParams function
 * for batch-updating multiple URL search params at once.
 *
 * When a value is `undefined`, the param is deleted from the URL.
 * Uses `{ scroll: false }` to avoid page scroll; writes with
 * `router.replace()` unless `{ push: true }` is passed.
 *
 * `setParams` also accepts a function `(atual: URLSearchParams) => ParamUpdates`
 * that receives the INTENDED query (see below), not the one of the render:
 * use it when the next value depends on the current one (toggling a chip, an
 * item of a list), so two clicks before the commit accumulate. The function
 * must not mutate `atual`.
 *
 * Escritas compõem sobre a query mais recente PRETENDIDA, não sobre a do
 * render: `router.replace`/`push` é transição, e `useSearchParams` só reflete
 * a URL nova depois que o render urgente e os efeitos já rodaram. Duas
 * escritas nesse intervalo (ex.: um handler e um efeito que reage ao estado
 * que ele mudou) partiam da mesma URL velha e a segunda desfazia a primeira —
 * ver `docs/ai/notes/frontend-armadilhas.md`. A query pretendida é do módulo,
 * não da instância (ver `pretendida` acima), então isso vale também entre
 * instâncias diferentes. Consequência: `setParams` é estável entre renders.
 */
export function useSearchParamsUpdater() {
   const searchParams = useSearchParams();
   const router = useRouter();
   const pathname = usePathname();
   const spString = searchParams.toString();

   // URL comitada vista por esta instância. Só serve de base quando ainda não
   // há query pretendida desta rota: `setParams` chamado no layout effect de
   // um filho, que roda antes do desta instância.
   const comitadaRef = useRef(spString);

   useLayoutEffect(() => {
      instanciasMontadas += 1;
      return () => {
         instanciasMontadas -= 1;
         if (instanciasMontadas === 0) pretendida = null;
      };
   }, []);

   // Ressincroniza com a URL comitada quando ela muda (navegação externa,
   // voltar/avançar, escrita que acabou de comitar) ou a rota muda (o hook
   // pode viver num componente que continua montado ao trocar de rota). Todas
   // as instâncias recebem o mesmo `spString` no mesmo commit: a primeira
   // ressincroniza, as demais comparam igual e não mexem — a ordem dos effects
   // não importa. Layout effect: roda antes de QUALQUER efeito passivo,
   // inclusive os de componentes filhos — um filho que escreva num efeito logo
   // após o voltar já compõe sobre a URL nova.
   useLayoutEffect(() => {
      comitadaRef.current = spString;
      if (
         pretendida === null ||
         pretendida.pathname !== pathname ||
         pretendida.comitada !== spString
      ) {
         pretendida = { pathname, comitada: spString, query: spString };
      }
   }, [pathname, spString]);

   const setParams = useCallback(
      (input: ParamsInput, options?: SetParamsOptions) => {
         const daRota =
            pretendida !== null && pretendida.pathname === pathname
               ? pretendida
               : null;
         const base = daRota ? daRota.query : comitadaRef.current;
         const params = new URLSearchParams(base);
         const updates =
            typeof input === "function"
               ? input(new URLSearchParams(base))
               : input;

         for (const [key, value] of Object.entries(updates)) {
            if (value === undefined || value === "") {
               params.delete(key);
            } else {
               params.set(key, value);
            }
         }

         const queryString = params.toString();
         pretendida = {
            pathname,
            comitada: daRota ? daRota.comitada : comitadaRef.current,
            query: queryString,
         };
         const newUrl = queryString ? `${pathname}?${queryString}` : pathname;
         // Chamado no router, não desestruturado: `push`/`replace` são
         // métodos do AppRouterInstance e podem depender do `this`.
         if (options?.push) {
            router.push(newUrl, { scroll: false });
         } else {
            router.replace(newUrl, { scroll: false });
         }
      },
      [router, pathname]
   );

   return { searchParams, setParams };
}

// --- Helper parsers ---

export function getStringParam(
   searchParams: URLSearchParams,
   key: string,
   defaultValue = ""
): string {
   return searchParams.get(key) ?? defaultValue;
}

export function getNumberParam(
   searchParams: URLSearchParams,
   key: string
): number | undefined {
   const value = searchParams.get(key);
   if (value === null || value === "") return undefined;
   const num = Number(value);
   return Number.isNaN(num) ? undefined : num;
}

export function getArrayParam(
   searchParams: URLSearchParams,
   key: string
): string[] {
   const value = searchParams.get(key);
   if (!value) return [];
   return value.split(",").filter(Boolean);
}

export function getNumberArrayParam(
   searchParams: URLSearchParams,
   key: string
): number[] {
   const value = searchParams.get(key);
   if (!value) return [];
   return value
      .split(",")
      .map(Number)
      .filter((n) => !Number.isNaN(n));
}

// --- Serializers (return undefined to delete param) ---

export function serializeArray(arr: string[]): string | undefined {
   return arr.length > 0 ? arr.join(",") : undefined;
}

export function serializeNumberArray(arr: number[]): string | undefined {
   return arr.length > 0 ? arr.join(",") : undefined;
}

export function serializeNumber(n: number | undefined): string | undefined {
   return n !== undefined ? String(n) : undefined;
}

export function serializeString(
   s: string,
   defaultValue?: string
): string | undefined {
   if (!s || s === defaultValue) return undefined;
   return s;
}
