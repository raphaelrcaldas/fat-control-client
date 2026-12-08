// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import type {
   CartoesPublic,
   TripCartoesOut,
} from "services/routes/instrucao/cartoes";

// Navegação mínima: `replace` grava a query na hora, e cada escrita fica em
// `escritas` para contar quantas a ação fez. O `useSearchParams` devolve o
// objeto vigente, que troca de identidade a cada escrita, como o do Next.
let qs = new URLSearchParams();
const escritas: string[] = [];
const replace = vi.fn((url: string) => {
   escritas.push(url);
   qs = new URLSearchParams(url.split("?")[1] ?? "");
});
vi.mock("next/navigation", () => ({
   useSearchParams: () => qs,
   useRouter: () => ({ replace, push: replace }),
   usePathname: () => "/instrucao/cartoes",
}));

const { useCartoes } = vi.hoisted(() => ({ useCartoes: vi.fn() }));
vi.mock("@/hooks/queries", () => ({ useCartoes }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: () => null,
   usePermBased: () => ({ hasPerm: () => true }),
}));
// O modal é da outra frente; aqui basta saber quem abriu e poder fechar.
vi.mock("@/app/(home)/instrucao/cartoes/components/EditCartoesModal", () => ({
   default: ({
      item,
      onClose,
   }: {
      item: TripCartoesOut;
      onClose: () => void;
   }) => (
      <button type="button" data-testid="modal" onClick={onClose}>
         {item.nome_guerra}
      </button>
   ),
}));
vi.mock("@/app/(home)/instrucao/cartoes/components/OrfaosAlert", () => ({
   default: () => null,
}));

import CartoesPage from "@/app/(home)/instrucao/cartoes/page";

// Datas longe de hoje: o status não depende do dia em que o teste roda.
const VENCIDA = "2000-01-01";
const REGULAR = "2099-01-01";

function cartao(over: Partial<CartoesPublic> = {}): CartoesPublic {
   return {
      id: 1,
      user_id: 1,
      ptai_validade: null,
      tai_s_validade: null,
      tai_s1_validade: null,
      cvi_validade: null,
      hab_espanhol: null,
      val_espanhol: null,
      hab_ingles: null,
      val_ingles: null,
      ...over,
   };
}

function pilotos(ptaiJoao: string | null): TripCartoesOut[] {
   return [
      {
         trip_id: 1,
         user_id: 1,
         p_g: "cp",
         nome_guerra: "joao",
         nome_completo: "joão da silva",
         saram: "1234567",
         cartao: cartao({ ptai_validade: ptaiJoao }),
      },
      {
         trip_id: 2,
         user_id: 2,
         p_g: "1t",
         nome_guerra: "maria",
         nome_completo: null,
         saram: null,
         cartao: null,
      },
   ];
}

function consulta(data: TripCartoesOut[]) {
   return {
      data,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
   };
}

const contador = () => screen.getByText(/Exibindo/).textContent;
// Botão do nome na tabela (o card tem o mesmo verbo, mas o nome dele inclui
// os documentos).
const botaoJoao = () =>
   screen.queryAllByRole("button", { name: /^Editar cartão de cp joao$/i });

// `act` assíncrono: a escolha roda em transição.
const clicar = (el: HTMLElement) =>
   act(async () => {
      fireEvent.click(el);
   });

beforeEach(() => {
   qs = new URLSearchParams();
   escritas.length = 0;
   replace.mockClear();
   useCartoes.mockReturnValue(consulta(pilotos(VENCIDA)));
});
afterEach(cleanup);

describe("página de cartões de instrução", () => {
   it("URL inválida cai no padrão em vez de esvaziar a lista", () => {
      qs = new URLSearchParams("doc=xyz&status=foo&cartao=bar&pg=ZZ");
      render(<CartoesPage />);
      expect(contador()).toMatch(/2\s*de\s*2/);
      expect(
         screen.queryByRole("button", { name: /Limpar filtros/ })
      ).toBeNull();
   });

   it("pg=1T na URL casa o 1t da API", () => {
      qs = new URLSearchParams("pg=1T");
      render(<CartoesPage />);
      expect(contador()).toMatch(/1\s*de\s*2/);
   });

   it("ordenar por PTAI marca aria-sort no cabeçalho e cicla", async () => {
      render(<CartoesPage />);
      const ptai = screen.getByRole("button", { name: "PTAI" });
      const th = () => ptai.closest("th")?.getAttribute("aria-sort");
      expect(th()).toBe("none");
      await clicar(ptai);
      expect(th()).toBe("ascending");
      await clicar(ptai);
      expect(th()).toBe("descending");
      await clicar(ptai);
      expect(th()).toBe("none");
   });

   it("Limpar zera tudo numa única escrita de URL", async () => {
      qs = new URLSearchParams(
         "pg=1t&cartao=sem&doc=ptai&status=empty&search=mar"
      );
      render(<CartoesPage />);
      const [limpar] = screen.getAllByRole("button", {
         name: /Limpar filtros/,
      });
      await clicar(limpar);
      expect(escritas).toHaveLength(1);
      expect(escritas[0]).not.toContain("?");
      expect(contador()).toMatch(/2\s*de\s*2/);
   });

   it("piloto editado fica visível ao sair do recorte e é solto quando o filtro muda", async () => {
      qs = new URLSearchParams("doc=ptai&status=danger");
      const { rerender } = render(<CartoesPage />);
      expect(contador()).toMatch(/1\s*de\s*2/);

      await clicar(botaoJoao()[0]);
      // Salvou: a PTAI ficou em dia e ele saiu do recorte "Vencido".
      useCartoes.mockReturnValue(consulta(pilotos(REGULAR)));
      rerender(<CartoesPage />);
      await clicar(screen.getByTestId("modal"));

      expect(contador()).toMatch(/0\s*de\s*2/);
      expect(botaoJoao()).toHaveLength(1);

      // Outro filtro: o fixado é solto e a lista fica vazia de verdade.
      await clicar(screen.getByLabelText("Com"));
      expect(botaoJoao()).toHaveLength(0);
      expect(screen.getAllByText("Nenhum piloto neste recorte")).toHaveLength(
         2
      );
   });

   it("clicar num contador do resumo não muda o número dele", async () => {
      render(<CartoesPage />);
      const vencido = () =>
         screen.getByRole("button", { name: /^PTAI: Vencido, \d+/ });
      expect(vencido().getAttribute("aria-label")).toMatch(/Vencido, 1 /);

      await clicar(vencido());
      expect(vencido().getAttribute("aria-pressed")).toBe("true");
      expect(vencido().getAttribute("aria-label")).toMatch(/Vencido, 1 /);
      // E os demais contadores do mesmo documento também não mudam: a base
      // é a lista antes do recorte.
      expect(
         screen
            .getByRole("button", { name: /^PTAI: Sem data, \d+/ })
            .getAttribute("aria-label")
      ).toMatch(/Sem data, 1 /);
      expect(contador()).toMatch(/1\s*de\s*2/);
   });
});
