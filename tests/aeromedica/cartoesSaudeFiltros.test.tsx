// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";

// `replace` NÃO comita na hora: simula a transição do App Router, em que
// `useSearchParams` só reflete a URL nova depois do commit
// (`tests/helpers/navegacaoPendente.ts`).
const { useCartoesSaude } = vi.hoisted(() => ({ useCartoesSaude: vi.fn() }));
vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/aeromedica/cartoes-saude"
   )
);
vi.mock("@/hooks/queries", () => ({
   useCartoesSaude,
   useFuncoes: () => ({ principais: [] }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: () => null,
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/components/export/ExportColumnsModal", () => ({
   ExportColumnsModal: () => null,
}));
vi.mock("@/components/export/ExportCartDrawer", () => ({
   ExportCartDrawer: () => null,
}));
vi.mock(
   "@/app/(home)/aeromedica/cartoes-saude/components/CartoesSaudeTable",
   () => ({
      default: () => null,
   })
);
vi.mock(
   "@/app/(home)/aeromedica/cartoes-saude/components/CartoesSaudeCardList",
   () => ({
      default: () => null,
   })
);
vi.mock(
   "@/app/(home)/aeromedica/cartoes-saude/components/EditCartaoDrawer",
   () => ({
      default: () => null,
   })
);

import CartoesSaudePage from "@/app/(home)/aeromedica/cartoes-saude/page";

import {
   comitarEAguardar,
   escritas,
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";

function ultimaUrl() {
   return new URL(String(escritas[escritas.length - 1]), "http://x");
}

// `act` assíncrono: o consumidor da URL suspende enquanto a transição está
// pendente e o `act` síncrono deixaria o render seguinte para depois.
const clicar = (nome: RegExp) =>
   act(async () => {
      fireEvent.click(screen.getByRole("button", { name: nome }));
   });

beforeEach(() => {
   reiniciar();
   useCartoesSaude.mockReturnValue({
      data: [],
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
   });
});

afterEach(() => {
   cleanup();
   vi.clearAllMocks();
});

describe("filtros dos cartões de saúde escrevem pelo setParams compartilhado", () => {
   it("duas escritas antes do commit se acumulam na URL", async () => {
      render(<CartoesSaudePage />);

      await clicar(/Não Trip\./);
      await clicar(/Sem ata/);

      expect(ultimaUrl().searchParams.get("trip")).toBe("naoTrip");
      expect(ultimaUrl().searchParams.get("sem_ata")).toBe("1");
   });

   it('"Todos" grava trip=todos e o padrão (Tripulantes) sai da URL', async () => {
      reiniciar("trip=naoTrip&page=2");
      render(<CartoesSaudePage />);

      await clicar(/Todos/);
      expect(ultimaUrl().searchParams.get("trip")).toBe("todos");
      expect(ultimaUrl().searchParams.has("page")).toBe(false);

      await clicar(/Tripulantes/);
      expect(ultimaUrl().searchParams.has("trip")).toBe(false);
   });

   it("limpar filtros remove todos os parâmetros da tela", async () => {
      reiniciar(
         "search=abc&pg=1T&trip=naoTrip&sem_ata=1&doc=cemal&status=expired"
      );
      render(<CartoesSaudePage />);

      await clicar(/Limpar filtros/);

      expect(escritas[escritas.length - 1]).toBe("/aeromedica/cartoes-saude");
      await comitarEAguardar();
   });
});

describe("cartões de saúde — escolha na hora com a navegação pendente", () => {
   const botao = (nome: RegExp) =>
      screen.getByRole("button", { name: nome }) as HTMLButtonElement;

   it('"Sem ata" ligado e desligado antes do commit termina sem sem_ata', async () => {
      render(<CartoesSaudePage />);

      await clicar(/Sem ata/);
      expect(botao(/Sem ata/).getAttribute("aria-pressed")).toBe("true");
      await clicar(/Sem ata/);
      expect(botao(/Sem ata/).getAttribute("aria-pressed")).toBe("false");

      await comitarEAguardar();
      expect(ultimaUrl().searchParams.has("sem_ata")).toBe(false);
      expect(botao(/Sem ata/).getAttribute("aria-pressed")).toBe("false");
   });

   it("os botões de tripulante mostram o escolhido na hora (aria-pressed)", async () => {
      render(<CartoesSaudePage />);
      expect(botao(/Tripulantes/).getAttribute("aria-pressed")).toBe("true");

      await clicar(/Não Trip\./);
      expect(botao(/Não Trip\./).getAttribute("aria-pressed")).toBe("true");
      expect(botao(/Tripulantes/).getAttribute("aria-pressed")).toBe("false");

      // Voltar/avançar: a URL por fora realinha.
      await act(async () => irPara("trip=todos"));
      expect(botao(/Todos/).getAttribute("aria-pressed")).toBe("true");
      expect(botao(/Não Trip\./).getAttribute("aria-pressed")).toBe("false");
   });

   it("o contador do resumo mostra o recorte na hora", async () => {
      useCartoesSaude.mockReturnValue({
         data: [
            {
               user: { id: 1, posto: { short: "1t" }, nome_guerra: "A" },
               cartao: null,
               cemal_tem_ata: true,
            },
         ],
         isLoading: false,
         isFetching: false,
         isError: false,
         error: null,
         refetch: vi.fn(),
      });
      render(<CartoesSaudePage />);
      const contador = screen.getAllByRole("button", {
         name: /^CEMAL: .*filtrar$/,
      })[0];
      expect(contador.getAttribute("aria-pressed")).toBe("false");

      await act(async () => {
         fireEvent.click(contador);
      });
      expect(
         screen
            .getAllByRole("button", { name: /^CEMAL: .*filtrar$/ })[0]
            .getAttribute("aria-pressed")
      ).toBe("true");
      expect(ultimaUrl().searchParams.get("doc")).toBe("cemal");
   });
});

describe("cartões de saúde — busca com a navegação pendente", () => {
   const busca = () =>
      screen.getByPlaceholderText(/Buscar por nome/) as HTMLInputElement;
   const digitar = (value: string) =>
      act(async () => {
         fireEvent.change(busca(), { target: { value } });
      });
   const avancar = (ms: number) =>
      act(async () => {
         vi.advanceTimersByTime(ms);
      });
   const query = () => new URLSearchParams(escritas.at(-1)!.split("?")[1]);

   beforeEach(() => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
   });
   afterEach(() => {
      vi.useRealTimers();
   });

   it("apagar o campo antes do commit da gravação anterior não devolve o texto", async () => {
      render(<CartoesSaudePage />);

      await digitar("ab");
      await avancar(500);
      expect(query().get("search")).toBe("ab");

      await digitar("");
      await avancar(500);

      await comitarEAguardar();
      expect(busca().value).toBe("");
      expect(query().has("search")).toBe(false);
      // A consulta também não volta ao termo apagado.
      expect(useCartoesSaude).toHaveBeenLastCalledWith(
         expect.objectContaining({ search: undefined })
      );
   });

   it("não perde caractere digitado entre a gravação e o commit", async () => {
      render(<CartoesSaudePage />);

      await digitar("ab");
      await avancar(500);
      await digitar("abc");

      await comitarEAguardar();
      expect(busca().value).toBe("abc");
   });

   it("voltar/avançar troca o texto do campo", async () => {
      render(<CartoesSaudePage />);
      await digitar("ab");
      await avancar(500);
      await comitarEAguardar();

      await act(async () => irPara("search=xyz"));
      expect(busca().value).toBe("xyz");
   });
});

describe("cartões de saúde — Limpar e contadores pelo exibido", () => {
   const botao = (nome: RegExp) =>
      screen.getByRole("button", { name: nome }) as HTMLButtonElement;
   const query = () => new URLSearchParams(escritas.at(-1)!.split("?")[1]);

   it("Limpar zera busca, recortes e contador na hora, numa só escrita", async () => {
      reiniciar("search=abc&trip=naoTrip&sem_ata=1&pg=1T&func=pil");
      render(<CartoesSaudePage />);
      expect(botao(/Sem ata/).getAttribute("aria-pressed")).toBe("true");
      expect(botao(/^Filtros/).textContent).toContain("(4)");

      await clicar(/Limpar filtros/);

      // A URL ainda não comitou.
      expect(
         (screen.getByPlaceholderText(/Buscar por nome/) as HTMLInputElement)
            .value
      ).toBe("");
      expect(botao(/Sem ata/).getAttribute("aria-pressed")).toBe("false");
      expect(botao(/Tripulantes/).getAttribute("aria-pressed")).toBe("true");
      expect(botao(/^Filtros/).textContent).not.toMatch(/\d/);
      expect(
         screen.queryByRole("button", { name: /Limpar filtros/ })
      ).toBeNull();
      expect(escritas).toHaveLength(1);
      expect(escritas[0]).toBe("/aeromedica/cartoes-saude");

      await comitarEAguardar();
      expect(botao(/Sem ata/).getAttribute("aria-pressed")).toBe("false");
   });

   it("o contador de filtros e o Limpar acendem pela escolha, sem esperar a URL", async () => {
      render(<CartoesSaudePage />);
      expect(
         screen.queryByRole("button", { name: /Limpar filtros/ })
      ).toBeNull();

      await clicar(/Sem ata/);
      expect(botao(/^Filtros/).textContent).toContain("(1)");
      expect(
         screen.getByRole("button", { name: /Limpar filtros/ })
      ).not.toBeNull();

      await clicar(/Não Trip\./);
      expect(botao(/^Filtros/).textContent).toContain("(2)");
   });

   it("P/G escolhido entra no contador na hora e sai no Limpar", async () => {
      render(<CartoesSaudePage />);

      await clicar(/^P\/G/);
      await act(async () => {
         fireEvent.click(screen.getAllByRole("option")[0]);
      });
      expect(botao(/^Filtros/).textContent).toContain("(1)");
      expect(query().get("pg")).not.toBeNull();

      await clicar(/Limpar filtros/);
      expect(botao(/^Filtros/).textContent).not.toMatch(/\d/);
      expect(query().has("pg")).toBe(false);
      // O seletor também volta ao placeholder, sem esperar a URL: o otimista
      // dele não pode seguir mostrando a escolha feita antes do Limpar.
      expect(botao(/^P\/G$/)).not.toBeNull();
   });

   it('"Não Trip." tira a função do contador junto, numa só escrita', async () => {
      reiniciar("func=pil&sem_ata=1");
      render(<CartoesSaudePage />);
      expect(botao(/^Filtros/).textContent).toContain("(2)");

      // Entra "Não Trip." (+1) e sai a função (-1): ficaria 3 se ela
      // permanecesse no contador até o commit.
      await clicar(/Não Trip\./);
      expect(botao(/^Filtros/).textContent).toContain("(2)");
      expect(escritas).toHaveLength(1);
      expect(query().get("trip")).toBe("naoTrip");
      expect(query().has("func")).toBe(false);
   });
});

describe("cartões de saúde — a consulta segue a URL", () => {
   beforeEach(() => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
   });
   afterEach(() => {
      vi.useRealTimers();
   });

   it("Limpar com busca e P/G ativos: nenhuma consulta com combinação intermediária", async () => {
      reiniciar("search=abc&pg=1T");
      render(<CartoesSaudePage />);
      useCartoesSaude.mockClear();

      await clicar(/Limpar filtros/);
      await comitarEAguardar();
      // Passa o atraso que a consulta tinha antes de seguir a URL.
      await act(async () => {
         vi.advanceTimersByTime(1000);
      });

      const consultas = useCartoesSaude.mock.calls.map(([params]) => ({
         search: params.search,
         p_g: params.p_g,
      }));
      // Só o estado de antes (busca e P/G) ou o de depois (nenhum dos dois).
      for (const c of consultas) {
         expect(
            (c.search === "abc" && c.p_g === "1T") ||
               (c.search === undefined && c.p_g === undefined)
         ).toBe(true);
      }
      expect(consultas.at(-1)).toEqual({ search: undefined, p_g: undefined });
   });
});
