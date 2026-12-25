// @vitest-environment jsdom

import { startTransition, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import { useRouter, useSearchParams } from "next/navigation";
import { MultiSelect } from "@/components/MultiSelect";
import { Pagination } from "@/components/ui/pagination";
import { SegmentedControl } from "@/components/SegmentedControl";
import { SelectDaUrl } from "@/components/SelectDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import {
   comitarEAguardar,
   escritas,
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao("/rota")
);

beforeEach(() => reiniciar());
afterEach(cleanup);

// Controles ligados à URL por `router.replace` com a navegação pendente até
// `comitar()` (ver `tests/helpers/navegacaoPendente.ts`). `act` assíncrono: o
// consumidor da URL suspende enquanto a transição está pendente.
const agir = (fn: () => void) => act(async () => fn());

function BotaoLimpar() {
   const router = useRouter();
   return <button onClick={() => router.replace("/rota")}>Limpar</button>;
}

describe("MultiSelect controlado", () => {
   const options = [
      { value: "a", label: "Alfa" },
      { value: "b", label: "Bravo" },
   ];
   const marcada = (nome: string) =>
      screen.getByRole("option", { name: nome }).getAttribute("aria-selected");
   const abrir = () =>
      agir(() =>
         fireEvent.click(screen.getByRole("button", { name: "Posto" }))
      );
   const escolher = (nome: string) =>
      agir(() => fireEvent.click(screen.getByRole("option", { name: nome })));

   it("mostra o `selected` recebido e entrega o toggle sem mudar sozinho", async () => {
      const onChange = vi.fn();
      render(
         <MultiSelect
            options={options}
            selected={["a"]}
            onChange={onChange}
            ariaLabel="Posto"
         />
      );
      await abrir();
      expect(marcada("Alfa")).toBe("true");
      expect(marcada("Bravo")).toBe("false");

      await escolher("Bravo");
      expect(onChange).toHaveBeenCalledWith(["a", "b"]);
      // Controlado: quem manda é o pai, que não atualizou.
      expect(marcada("Bravo")).toBe("false");

      await escolher("Alfa");
      expect(onChange).toHaveBeenLastCalledWith([]);
   });

   it("acompanha o `selected` quando o pai o troca", async () => {
      const { rerender } = render(
         <MultiSelect
            options={options}
            selected={[]}
            onChange={() => {}}
            ariaLabel="Posto"
         />
      );
      await abrir();
      expect(marcada("Alfa")).toBe("false");

      rerender(
         <MultiSelect
            options={options}
            selected={["a", "b"]}
            onChange={() => {}}
            ariaLabel="Posto"
         />
      );
      expect(marcada("Alfa")).toBe("true");
      expect(marcada("Bravo")).toBe("true");
   });

   describe("numa tela com o exibido em `useEscolhaDaUrl` e a navegação pendente", () => {
      function Tela() {
         const router = useRouter();
         const sp = useSearchParams();
         const urlSel = (sp.get("posto") ?? "").split(",").filter(Boolean);
         const [exibido, escolher] = useEscolhaDaUrl(urlSel, (v) =>
            router.replace(v.length ? `/rota?posto=${v.join(",")}` : "/rota")
         );
         return (
            <>
               <MultiSelect
                  options={options}
                  selected={exibido}
                  onChange={escolher}
                  ariaLabel="Posto"
               />
               <button
                  onClick={() =>
                     startTransition(() => {
                        escolher([], { gravar: false });
                        router.replace("/rota");
                     })
                  }
               >
                  Limpar
               </button>
            </>
         );
      }

      it("dois cliques antes do commit acumulam e a URL termina com os dois", async () => {
         render(<Tela />);
         await abrir();
         await escolher("Alfa");
         await escolher("Bravo");

         expect(marcada("Alfa")).toBe("true");
         expect(marcada("Bravo")).toBe("true");
         expect(escritas.at(-1)).toBe("/rota?posto=a,b");

         await comitarEAguardar();
         expect(marcada("Alfa")).toBe("true");
         expect(marcada("Bravo")).toBe("true");
      });

      it("escolha e Limpar antes do commit: zera na hora e depois do commit", async () => {
         render(<Tela />);
         await abrir();
         await escolher("Alfa");
         await agir(() => fireEvent.click(screen.getByText("Limpar")));
         expect(marcada("Alfa")).toBe("false");

         await comitarEAguardar();
         expect(marcada("Alfa")).toBe("false");
      });

      it("URL nova por fora realinha", async () => {
         render(<Tela />);
         await abrir();
         await agir(() => irPara("posto=b"));
         expect(marcada("Alfa")).toBe("false");
         expect(marcada("Bravo")).toBe("true");
      });
   });

   it("com o pai em estado local (sem URL) o toggle comita junto", async () => {
      function Pai() {
         const [sel, setSel] = useState<string[]>([]);
         const [exibido, escolher] = useEscolhaDaUrl(sel, (v) => setSel(v));
         return (
            <MultiSelect
               options={options}
               selected={exibido}
               onChange={escolher}
               ariaLabel="Posto"
            />
         );
      }
      render(<Pai />);
      await abrir();
      await escolher("Alfa");
      expect(marcada("Alfa")).toBe("true");
      await escolher("Alfa");
      expect(marcada("Alfa")).toBe("false");
   });
});

describe("SegmentedControl controlado", () => {
   const options = [
      { label: "Ativos", value: "true" },
      { label: "Inativos", value: "false" },
   ];
   const radio = (nome: string) =>
      screen.getByRole("radio", { name: nome }) as HTMLInputElement;

   it("marca o `value` recebido e entrega a escolha sem mudar sozinho", async () => {
      const onChange = vi.fn();
      render(
         <SegmentedControl
            options={options}
            value="true"
            onChange={onChange}
            ariaLabel="Situação"
         />
      );
      expect(radio("Ativos").checked).toBe(true);

      await agir(() => fireEvent.click(radio("Inativos")));
      expect(onChange).toHaveBeenCalledWith("false");
      // Controlado: quem manda é o pai, que não atualizou.
      expect(radio("Ativos").checked).toBe(true);
      expect(radio("Inativos").checked).toBe(false);
   });

   describe("numa tela com o exibido em `useEscolhaDaUrl` e a navegação pendente", () => {
      function Tela() {
         const router = useRouter();
         const sp = useSearchParams();
         const [exibido, escolher] = useEscolhaDaUrl(
            (sp.get("active") ?? "true") as "true" | "false",
            (v) => router.replace(v === "true" ? "/rota" : "/rota?active=false")
         );
         return (
            <>
               <SegmentedControl
                  options={options}
                  value={exibido}
                  onChange={escolher}
                  ariaLabel="Situação"
               />
               <button
                  onClick={() =>
                     startTransition(() => {
                        escolher("true", { gravar: false });
                        router.replace("/rota");
                     })
                  }
               >
                  Limpar
               </button>
            </>
         );
      }

      it("o radio escolhido fica marcado até o commit e depois", async () => {
         render(<Tela />);
         await agir(() => fireEvent.click(radio("Inativos")));
         expect(radio("Inativos").checked).toBe(true);
         expect(radio("Ativos").checked).toBe(false);

         await comitarEAguardar();
         expect(radio("Inativos").checked).toBe(true);
      });

      it("escolha e Limpar com a escrita pendente: volta ao default na hora e depois do commit", async () => {
         render(<Tela />);
         await agir(() => fireEvent.click(radio("Inativos")));
         await agir(() => fireEvent.click(screen.getByText("Limpar")));
         expect(radio("Ativos").checked).toBe(true);
         expect(radio("Inativos").checked).toBe(false);

         await comitarEAguardar();
         expect(radio("Ativos").checked).toBe(true);
         expect(radio("Inativos").checked).toBe(false);
      });

      it("voltar/avançar (URL por fora) realinha", async () => {
         render(<Tela />);
         await agir(() => fireEvent.click(radio("Inativos")));
         await comitarEAguardar();

         await agir(() => irPara(""));
         expect(radio("Ativos").checked).toBe(true);
         await agir(() => irPara("active=false"));
         expect(radio("Inativos").checked).toBe(true);
      });
   });
});

describe("Pagination ligada à URL", () => {
   const seletor = () =>
      screen.getByLabelText("Ir para a página") as HTMLSelectElement;

   function Lista({ totalPages = 5 }: { totalPages?: number }) {
      const router = useRouter();
      const sp = useSearchParams();
      const pagina = Number(sp.get("page") ?? "1");
      return (
         <>
            <Pagination
               currentPage={pagina}
               totalPages={totalPages}
               onPageChange={(p) =>
                  router.replace(p === 1 ? "/rota" : `/rota?page=${p}`)
               }
            />
            {/* Trocar um filtro grava `page: undefined`: a URL sai da página 2. */}
            <button onClick={() => router.replace("/rota?per_page=50")}>
               Filtrar
            </button>
         </>
      );
   }
   const proxima = () => screen.getAllByRole("button", { name: /próxima/i })[0];

   it("o select compacto mostra a página escolhida até o commit e depois", async () => {
      render(<Lista />);
      await agir(() => fireEvent.change(seletor(), { target: { value: "3" } }));
      expect(seletor().value).toBe("3");

      await comitarEAguardar();
      expect(seletor().value).toBe("3");
   });

   it("dois cliques em próxima andam duas páginas, e a URL termina na terceira", async () => {
      render(<Lista />);
      await agir(() => fireEvent.click(proxima()));
      await agir(() => fireEvent.click(proxima()));
      expect(seletor().value).toBe("3");
      expect(escritas.at(-1)).toBe("/rota?page=3");

      await comitarEAguardar();
      expect(seletor().value).toBe("3");
   });

   it("página 2 e depois um filtro que zera a página: depois do commit a pastilha está em 1", async () => {
      render(<Lista />);
      await agir(() => fireEvent.click(proxima()));
      expect(seletor().value).toBe("2");

      await agir(() => fireEvent.click(screen.getByText("Filtrar")));
      await comitarEAguardar();

      expect(seletor().value).toBe("1");
   });

   it("voltar/avançar realinha", async () => {
      render(<Lista />);
      await agir(() => fireEvent.change(seletor(), { target: { value: "3" } }));
      await comitarEAguardar();

      await agir(() => irPara("page=4"));
      expect(seletor().value).toBe("4");
   });
});

describe("Pagination com o pai em estado local (sem URL)", () => {
   // Como `admin/logs`: `onPageChange={setPage}` do pai, sem navegação.
   function Pai() {
      const [page, setPage] = useState(1);
      return (
         <Pagination currentPage={page} totalPages={5} onPageChange={setPage} />
      );
   }
   const seletor = () =>
      screen.getByLabelText("Ir para a página") as HTMLSelectElement;
   const proxima = () => screen.getAllByRole("button", { name: /próxima/i })[0];

   it("a página escolhida comita junto do otimista e fica", async () => {
      render(<Pai />);
      await agir(() => fireEvent.click(proxima()));
      expect(seletor().value).toBe("2");
      await agir(() => fireEvent.click(proxima()));
      expect(seletor().value).toBe("3");
   });

   it("o salto pelo select fica na página escolhida", async () => {
      render(<Pai />);
      await agir(() => fireEvent.change(seletor(), { target: { value: "4" } }));
      expect(seletor().value).toBe("4");
   });
});

describe("SelectDaUrl", () => {
   const filhos = [
      <option key="1" value="1">
         Janeiro
      </option>,
      <option key="2" value="2">
         Fevereiro
      </option>,
      <option key="3" value="3">
         Março
      </option>,
   ];

   function Mes() {
      const router = useRouter();
      const sp = useSearchParams();
      return (
         <>
            <SelectDaUrl
               aria-label="Mês"
               value={Number(sp.get("mes") ?? "1")}
               onChange={(v) => router.replace(`/rota?mes=${v}`)}
            >
               {filhos}
            </SelectDaUrl>
            <BotaoLimpar />
         </>
      );
   }
   const select = () => screen.getByLabelText("Mês") as HTMLSelectElement;

   it("mostra a escolha na hora, entrega a string e a mantém depois do commit", async () => {
      render(<Mes />);
      await agir(() => fireEvent.change(select(), { target: { value: "2" } }));
      expect(select().value).toBe("2");
      expect(escritas.at(-1)).toBe("/rota?mes=2");

      await comitarEAguardar();
      expect(select().value).toBe("2");
   });

   it("escolha e Limpar: depois do commit volta ao valor da URL", async () => {
      render(<Mes />);
      await agir(() => fireEvent.change(select(), { target: { value: "2" } }));
      await agir(() => fireEvent.click(screen.getByText("Limpar")));
      await comitarEAguardar();

      expect(select().value).toBe("1");
   });

   it("realinha quando a URL muda por fora", async () => {
      render(<Mes />);
      await agir(() => fireEvent.change(select(), { target: { value: "2" } }));
      await comitarEAguardar();

      await agir(() => irPara("mes=3"));
      expect(select().value).toBe("3");
   });

   it("aceita valor string (ex.: tipo) sem converter para número", async () => {
      function Tipo() {
         const router = useRouter();
         const sp = useSearchParams();
         return (
            <SelectDaUrl
               aria-label="Tipo"
               value={sp.get("tipo") ?? ""}
               onChange={(v) => router.replace(`/rota?tipo=${v}`)}
            >
               <option value="">Todos</option>
               <option value="extra">Extra</option>
            </SelectDaUrl>
         );
      }
      render(<Tipo />);
      const sel = () => screen.getByLabelText("Tipo") as HTMLSelectElement;
      await agir(() => fireEvent.change(sel(), { target: { value: "extra" } }));
      expect(sel().value).toBe("extra");
      expect(escritas.at(-1)).toBe("/rota?tipo=extra");
   });
});
