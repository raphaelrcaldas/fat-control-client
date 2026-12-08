// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import { startTransition, use, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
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

// Controle mínimo ligado à URL: `pagina` vem de `useSearchParams` e a escolha
// grava por `router.replace`. `limpar` é uma escrita fora do controle.
function Pagina() {
   const router = useRouter();
   const sp = useSearchParams();
   const url = Number(sp.get("page") ?? "1");
   const [exibida, escolher, pendente] = useEscolhaDaUrl(url, (p: number) =>
      router.replace(p === 1 ? "/rota" : `/rota?page=${p}`)
   );
   return (
      <div>
         <output data-testid="valor">{exibida}</output>
         <output data-testid="pendente">{String(pendente)}</output>
         <button onClick={() => escolher(exibida + 1)}>proxima</button>
         <button onClick={() => escolher(1)}>primeira</button>
         <button onClick={() => router.replace("/rota")}>limpar</button>
      </div>
   );
}

const valor = () => screen.getByTestId("valor").textContent;
const pendente = () => screen.getByTestId("pendente").textContent;
// `act` assíncrono: o consumidor suspende (transição pendente) e o `act`
// síncrono deixaria o render seguinte para depois do teste.
const clicar = (nome: string) =>
   act(async () => {
      fireEvent.click(screen.getByRole("button", { name: nome }));
   });

beforeEach(() => reiniciar());
afterEach(cleanup);

describe("useEscolhaDaUrl", () => {
   it("mostra a escolha na hora e segura até a URL comitar", async () => {
      render(<Pagina />);
      expect(valor()).toBe("1");

      await clicar("proxima");
      expect(valor()).toBe("2");
      expect(pendente()).toBe("true");
      expect(haPendente()).toBe(true);

      await comitarEAguardar();
      expect(valor()).toBe("2");
      expect(pendente()).toBe("false");
   });

   it("dois cliques antes do commit andam duas casas", async () => {
      render(<Pagina />);
      await clicar("proxima");
      await clicar("proxima");
      expect(valor()).toBe("3");

      await comitarEAguardar();
      expect(valor()).toBe("3");
      expect(escritas.at(-1)).toBe("/rota?page=3");
   });

   it("escolha superada por outra escrita que devolve a URL ao que era volta ao valor da URL", async () => {
      render(<Pagina />);
      await clicar("proxima");
      expect(valor()).toBe("2");

      // "Limpar" grava a URL de volta ao valor que ela já tinha: o externo
      // não muda, e o espelho antigo ficava preso em 2.
      await clicar("limpar");
      await comitarEAguardar();

      expect(valor()).toBe("1");
      expect(pendente()).toBe("false");
   });

   it("escolha e volta ao valor original antes do commit termina no valor da URL", async () => {
      render(<Pagina />);
      await clicar("proxima");
      await clicar("primeira");
      expect(valor()).toBe("1");

      await comitarEAguardar();
      expect(valor()).toBe("1");
   });

   it("URL nova por fora (voltar/avançar) realinha", async () => {
      render(<Pagina />);
      await clicar("proxima");
      await comitarEAguardar();

      await act(async () => irPara("page=7"));
      expect(valor()).toBe("7");

      await act(async () => irPara(""));
      expect(valor()).toBe("1");
   });

   it("navegação por fora supera a escolha pendente", async () => {
      render(<Pagina />);
      await clicar("proxima");
      expect(valor()).toBe("2");

      await act(async () => irPara("page=5"));
      expect(valor()).toBe("5");
      expect(pendente()).toBe("false");
   });

   it("aceita lista nova a cada render sem laço de render", async () => {
      function Lista() {
         const sp = useSearchParams();
         const router = useRouter();
         // Array novo a cada render, como `parseCommaSeparated` nas telas.
         const lista = (sp.get("l") ?? "").split(",").filter(Boolean);
         const [exibida, escolher] = useEscolhaDaUrl(lista, (v: string[]) =>
            router.replace(`/rota?l=${v.join(",")}`)
         );
         return (
            <button onClick={() => escolher([...exibida, "x"])}>
               {exibida.join("+") || "vazio"}
            </button>
         );
      }
      render(<Lista />);
      await act(async () => {
         fireEvent.click(screen.getByRole("button"));
      });
      expect(screen.getByRole("button").textContent).toBe("x");
      await act(async () => {
         fireEvent.click(screen.getByRole("button"));
      });
      expect(screen.getByRole("button").textContent).toBe("x+x");

      await comitarEAguardar();
      expect(screen.getByRole("button").textContent).toBe("x+x");
   });

   it("o callback de um render de transição que não comitou não fica na ref", async () => {
      // Um render de transição que suspende é descartado, mas o corpo do
      // componente já rodou: atribuir a ref durante o render deixava nela o
      // callback desse render, e o clique seguinte gravava com ele.
      const NUNCA = new Promise<void>(() => {});
      function Trava({ ativo }: { ativo: boolean }) {
         if (ativo) use(NUNCA);
         return null;
      }
      const gravadas: string[] = [];
      function Teste() {
         const [marca, setMarca] = useState("antiga");
         const [, escolher] = useEscolhaDaUrl("a", () => {
            gravadas.push(marca);
         });
         return (
            <>
               <button onClick={() => startTransition(() => setMarca("nova"))}>
                  mudar
               </button>
               <button onClick={() => escolher("b")}>escolher</button>
               <Trava ativo={marca === "nova"} />
            </>
         );
      }
      render(<Teste />);
      await act(async () => {
         fireEvent.click(screen.getByText("mudar"));
      });
      await act(async () => {
         fireEvent.click(screen.getByText("escolher"));
      });

      expect(gravadas).toEqual(["antiga"]);
   });

   it("escolher com `gravar: false` zera o exibido e deixa a escrita para quem chama, numa só", async () => {
      function Controle() {
         const router = useRouter();
         const sp = useSearchParams();
         const url = sp.get("x") ?? "";
         const [exibido, escolher] = useEscolhaDaUrl(url, (v: string) =>
            router.replace(`/rota?x=${v}`)
         );
         return (
            <>
               <output data-testid="valor">{exibido || "vazio"}</output>
               <button onClick={() => escolher("a")}>a</button>
               <button
                  onClick={() => {
                     // "Limpar": zera o controle e grava a query uma vez.
                     startTransition(() => {
                        escolher("", { gravar: false });
                        router.replace("/rota");
                     });
                  }}
               >
                  limpar
               </button>
            </>
         );
      }
      render(<Controle />);
      await act(async () => {
         irPara("x=a");
      });
      expect(screen.getByTestId("valor").textContent).toBe("a");

      await act(async () => {
         fireEvent.click(screen.getByText("limpar"));
      });
      // Antes do commit: o exibido já está limpo, com uma escrita só.
      expect(screen.getByTestId("valor").textContent).toBe("vazio");
      expect(escritas).toEqual(["/rota"]);

      await comitarEAguardar();
      expect(screen.getByTestId("valor").textContent).toBe("vazio");
   });
});
