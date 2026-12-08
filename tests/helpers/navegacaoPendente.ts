// Dublê de `next/navigation` em que `router.replace`/`push` NÃO comita na
// hora: a URL nova fica pendente até `comitar()`, como a transição do App
// Router com latência.
//
// O que imita do Next 16 (`app-router-instance.js`, `sequential-router-queue.js`):
// - `replace`/`push` rodam `startTransition` e, dentro dela, entregam ao
//   consumidor uma PROMESSA do estado do roteador que só resolve no commit. O
//   consumidor (`useSearchParams`) a lê com `use()` e suspende: a transição
//   fica pendente, o render antigo continua na tela, e um `useOptimistic`
//   atualizado dentro de uma transição enredada nesta segue valendo. Com
//   `comitar()` a promessa resolve, a URL muda e a transição termina.
// - Cada escrita cria uma promessa NOVA, como o `dispatchAction` do Next
//   (`app-router-instance.js`: uma promessa por navegação). Uma escrita antes
//   do commit SUPERA a pendente: a superada é descartada e a promessa dela
//   NUNCA resolve (`action.discarded`: `handleResult` só retorna). Um único
//   `comitar()` aplica só a última; as transições das superadas terminam, se
//   terminarem, pelo que o React fizer com elas — não por este dublê.
// - `irPara(query)` é a navegação por fora (voltar/avançar, link): vale na
//   hora e supera qualquer escrita pendente, também sem resolver a promessa
//   dela.
// - O commit entrega a URL nova também a quem montou durante a transição
//   pendente (um componente que aparece no mesmo clique que navega).
//
// O que NÃO imita: busca de RSC, scroll, prefetch.
// `useRouter().push/replace` não devolvem promessa, como no Next.
//
// Uso:
//   vi.mock("next/navigation", async () =>
//      (await import("../helpers/navegacaoPendente")).moduloNavegacao("/rota"));
//   // ... render ...
//   await comitar();   // aplica a URL pendente dentro de `act`

import { act } from "@testing-library/react";
import { startTransition, use, useEffect, useState } from "react";

// O `use()` do React lê `status`/`value` do thenable quando existem; sem eles,
// mesmo uma promessa já resolvida suspende uma vez.
type EstadoDaUrl = Promise<URLSearchParams>;

/** Promessa já resolvida, com `status`/`value` para o `use()` ler sem suspender. */
function resolvido(valor: URLSearchParams): EstadoDaUrl {
   return Object.assign(Promise.resolve(valor), {
      status: "fulfilled",
      value: valor,
   });
}

let atual = new URLSearchParams();
let estadoAtual: EstadoDaUrl = resolvido(atual);
let pendente: {
   url: string;
   estado: EstadoDaUrl;
   resolver: () => void;
} | null = null;
const consumidores = new Set<(estado: EstadoDaUrl) => void>();

export const escritas: string[] = [];

function distribuir(estado: EstadoDaUrl) {
   startTransition(() => consumidores.forEach((definir) => definir(estado)));
}

/**
 * Escreve uma URL como o `router.replace`: pendente até `comitar()`. Uma
 * escrita anterior ainda pendente é superada e a promessa dela nunca resolve.
 */
export function escrever(url: string) {
   escritas.push(url);
   let resolverPromessa!: (valor: URLSearchParams) => void;
   const estado = Object.assign(
      new Promise<URLSearchParams>((resolve) => {
         resolverPromessa = resolve;
      }),
      { status: "pending" }
   );
   pendente = {
      url,
      estado,
      resolver: () => {
         Object.assign(estado, { status: "fulfilled", value: atual });
         resolverPromessa(atual);
      },
   };
   distribuir(estado);
}

/** Define a URL vigente já (navegação por fora: link, voltar/avançar). */
export function irPara(query: string) {
   atual = new URLSearchParams(query);
   // A escrita pendente é superada: a promessa dela fica sem resolver.
   pendente = null;
   estadoAtual = resolvido(atual);
   distribuir(estadoAtual);
}

/** Comita a navegação pendente, se houver. Chame dentro de `act`. */
export function comitar() {
   if (!pendente) return;
   const { url, resolver } = pendente;
   pendente = null;
   atual = new URLSearchParams(url.split("?")[1] ?? "");
   estadoAtual = resolvido(atual);
   resolver();
   // Quem montou durante a transição pendente nasceu com a URL antiga (o
   // `useState` de `useSearchParams` parte de `estadoAtual`) e nunca recebeu a
   // promessa dela: no Next, o contexto entrega a URL nova a todos no commit.
   distribuir(estadoAtual);
}

/** `comitar()` dentro de `act` assíncrono: a transição termina antes de seguir. */
export async function comitarEAguardar() {
   await act(async () => {
      comitar();
   });
}

/** Há navegação pendente (a transição ainda não terminou). */
export function haPendente() {
   return pendente !== null;
}

export function reiniciar(query = "") {
   atual = new URLSearchParams(query);
   estadoAtual = resolvido(atual);
   pendente = null;
   escritas.length = 0;
}

export function moduloNavegacao(pathname: string) {
   const router = {
      replace: (url: string) => escrever(url),
      push: (url: string) => escrever(url),
   };
   return {
      useRouter: () => router,
      usePathname: () => pathname,
      useSearchParams: () => {
         const [estado, definir] = useState(() => estadoAtual);
         useEffect(() => {
            consumidores.add(definir);
            return () => {
               consumidores.delete(definir);
            };
         }, [definir]);
         return use(estado);
      },
   };
}
