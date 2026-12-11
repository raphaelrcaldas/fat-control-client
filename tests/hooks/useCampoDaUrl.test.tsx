// @vitest-environment jsdom

import {
   act,
   cleanup,
   fireEvent,
   render,
   renderHook,
   screen,
} from "@testing-library/react";
import { startTransition, use, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import {
   comitarEAguardar,
   escritas,
   haPendente,
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao("/rota")
);

beforeEach(() => {
   reiniciar();
   // Só os timers do debounce: o `act` assíncrono precisa do resto vivo.
   vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
});

afterEach(() => {
   cleanup();
   vi.useRealTimers();
});

// O campo ligado à URL como nas telas: `q` de `useSearchParams`, gravado por
// `setParams` (router.replace pendente até `comitarEAguardar`).
function montar(aceita?: (valor: string) => boolean, atraso = 400) {
   return renderHook(() => {
      const { searchParams, setParams } = useSearchParamsUpdater();
      const valorUrl = searchParams.get("q") ?? "";
      const campo = useCampoDaUrl(
         valorUrl,
         (valor) => setParams({ q: valor || undefined }),
         atraso,
         aceita
      );
      return { campo, valorUrl, setParams };
   });
}

const rascunho = (r: ReturnType<typeof montar>) => r.result.current.campo[0];
const digitar = (r: ReturnType<typeof montar>, valor: string) =>
   act(async () => r.result.current.campo[1](valor));
const limpar = (r: ReturnType<typeof montar>, valor?: string) =>
   act(async () => r.result.current.campo[2](valor));
const esperar = (ms: number) =>
   act(async () => {
      vi.advanceTimersByTime(ms);
   });

describe("useCampoDaUrl", () => {
   it("mostra a digitação na hora e grava uma vez, depois da pausa", async () => {
      const r = montar();

      await digitar(r, "a");
      await digitar(r, "ab");
      expect(rascunho(r)).toBe("ab");
      expect(escritas).toHaveLength(0);

      await esperar(400);
      expect(escritas).toEqual(["/rota?q=ab"]);

      await comitarEAguardar();
      expect(rascunho(r)).toBe("ab");
      expect(r.result.current.valorUrl).toBe("ab");
   });

   it("a URL que comita um valor antigo não desfaz o que foi digitado depois", async () => {
      const r = montar();

      await digitar(r, "abc");
      await esperar(400);
      await digitar(r, "abcde");

      await comitarEAguardar();
      expect(r.result.current.valorUrl).toBe("abc");
      expect(rascunho(r)).toBe("abcde");

      await esperar(400);
      await comitarEAguardar();
      expect(r.result.current.valorUrl).toBe("abcde");
      expect(rascunho(r)).toBe("abcde");
   });

   it("gravações em sequência, comitadas em ordem, não mexem no rascunho", async () => {
      const r = montar();

      await digitar(r, "ab");
      await esperar(400);
      await comitarEAguardar();
      await digitar(r, "abc");
      await esperar(400);
      await digitar(r, "abcd");

      await comitarEAguardar();
      expect(r.result.current.valorUrl).toBe("abc");
      expect(rascunho(r)).toBe("abcd");
   });

   it("um valor que o campo nunca gravou (voltar/avançar, link) realinha o rascunho", async () => {
      const r = montar();
      await digitar(r, "abc");
      await esperar(400);
      await comitarEAguardar();

      await act(async () => irPara("q=xyz"));
      expect(rascunho(r)).toBe("xyz");

      // Depois de realinhar, a URL volta a ser a referência: o voltar para
      // "abc" (que o campo gravou antes) também realinha.
      await act(async () => irPara("q=abc"));
      expect(rascunho(r)).toBe("abc");
   });

   it("mudança por fora descarta a gravação pendente", async () => {
      const r = montar();
      await digitar(r, "abc");

      await act(async () => irPara("q=xyz"));
      await esperar(1000);

      expect(rascunho(r)).toBe("xyz");
      expect(escritas).toHaveLength(0);
   });

   it("limpar cancela a gravação pendente e zera o rascunho", async () => {
      const r = montar();
      await digitar(r, "abc");

      await limpar(r);
      await esperar(1000);

      expect(rascunho(r)).toBe("");
      expect(escritas).toHaveLength(0);
   });

   it("limpar com um valor (default de data) deixa o rascunho nele, a URL gravada por quem chama", async () => {
      const r = montar();
      await act(async () => irPara("q=2026-03-15"));

      await act(async () => {
         r.result.current.campo[2]("2026-01-01");
         // Quem chama grava a query no mesmo tique, como nas telas.
         r.result.current.setParams({ q: "2026-01-01" });
      });
      expect(rascunho(r)).toBe("2026-01-01");

      await comitarEAguardar();
      expect(r.result.current.valorUrl).toBe("2026-01-01");
      expect(rascunho(r)).toBe("2026-01-01");
   });

   it("limpar com a URL já no valor não deixa o conjunto de gravados preso", async () => {
      const r = montar();
      await digitar(r, "ab");
      await limpar(r);
      expect(r.result.current.valorUrl).toBe("");

      // Nenhuma gravação chegou: `""` não pode ficar como eco esperado.
      await act(async () => irPara("q=xyz"));
      expect(rascunho(r)).toBe("xyz");
      await act(async () => irPara(""));
      expect(rascunho(r)).toBe("");
   });

   it("limpar com a gravação anterior ainda a caminho: só a limpeza comita e o campo fica vazio", async () => {
      const r = montar();
      await digitar(r, "abc");
      await esperar(400);
      await act(async () => {
         r.result.current.campo[2]();
         r.result.current.setParams({ q: undefined });
      });
      expect(rascunho(r)).toBe("");

      // A navegação de "abc" foi superada: o Next nunca a comita.
      await comitarEAguardar();
      expect(escritas).toEqual(["/rota?q=abc", "/rota"]);
      expect(r.result.current.valorUrl).toBe("");
      expect(rascunho(r)).toBe("");
   });

   it("valor recusado muda o rascunho, não agenda e descarta a gravação anterior", async () => {
      const r = montar((v) => /^\d{4}$/.test(v));

      await digitar(r, "2026");
      await digitar(r, "202");
      await esperar(1000);

      expect(rascunho(r)).toBe("202");
      expect(escritas).toHaveLength(0);

      await digitar(r, "2027");
      await esperar(400);
      expect(escritas).toEqual(["/rota?q=2027"]);
   });

   // Defeito 1 (a): o conjunto de valores gravados só esvaziava quando o
   // último chegava pela URL. Gravar "ab", apagar e gravar "" (igual à URL
   // vigente) deixava `{ab, ""}` para sempre, e um voltar/link para `?q=ab`
   // era tomado por eco: campo vazio com o filtro aplicado.
   it("gravação superada e depois igual à URL vigente: voltar para o valor superado realinha o campo", async () => {
      const r = montar();

      await digitar(r, "ab");
      await esperar(400);
      await digitar(r, "");
      await esperar(400);
      expect(escritas).toEqual(["/rota?q=ab", "/rota"]);
      await comitarEAguardar();
      expect(r.result.current.valorUrl).toBe("");
      expect(rascunho(r)).toBe("");

      await act(async () => irPara("q=ab"));
      expect(r.result.current.valorUrl).toBe("ab");
      expect(rascunho(r)).toBe("ab");
   });

   // Defeito 1 (b): a gravação descartada por uma navegação que deixa
   // `valorUrl` igual não dispara o efeito de `valorUrl`; o rascunho ficava em
   // "ab" sem filtro algum.
   it("gravação descartada por navegação que deixa a URL igual: o rascunho volta à URL", async () => {
      const r = montar();

      await digitar(r, "ab");
      await esperar(400);
      expect(haPendente()).toBe(true);
      expect(rascunho(r)).toBe("ab");

      await act(async () => irPara(""));
      expect(r.result.current.valorUrl).toBe("");
      expect(rascunho(r)).toBe("");
   });

   it("gravar que devolve false não deixa o valor como eco: a URL que o traz por fora realinha", async () => {
      const r = renderHook(() => {
         const { searchParams } = useSearchParamsUpdater();
         const valorUrl = searchParams.get("q") ?? "";
         return useCampoDaUrl(valorUrl, () => false, 400);
      });

      await act(async () => r.result.current[1]("ab"));
      await esperar(400);
      await act(async () => r.result.current[1]("abc"));
      await esperar(400);
      expect(escritas).toHaveLength(0);

      // "ab" nunca foi gravado: tomado por eco, o campo ficaria em "abc".
      await act(async () => irPara("q=ab"));
      expect(r.result.current[0]).toBe("ab");
   });

   it("o callback de gravar de um render de transição que não comitou não fica na ref", async () => {
      // Render de transição que suspende é descartado, mas o corpo do
      // componente já rodou: atribuir a ref no render deixava nela o callback
      // desse render, e a gravação adiada o usava.
      const NUNCA = new Promise<void>(() => {});
      function Trava({ ativo }: { ativo: boolean }) {
         if (ativo) use(NUNCA);
         return null;
      }
      const gravadas: string[] = [];
      function Teste() {
         const [marca, setMarca] = useState("antiga");
         const [, digitar] = useCampoDaUrl(
            "",
            (valor) => {
               gravadas.push(`${marca}:${valor}`);
            },
            400
         );
         return (
            <>
               <button onClick={() => startTransition(() => setMarca("nova"))}>
                  mudar
               </button>
               <button onClick={() => digitar("ab")}>digitar</button>
               <Trava ativo={marca === "nova"} />
            </>
         );
      }
      render(<Teste />);
      await act(async () => {
         fireEvent.click(screen.getByText("digitar"));
         fireEvent.click(screen.getByText("mudar"));
      });
      await esperar(400);

      expect(gravadas).toEqual(["antiga:ab"]);
   });
});
