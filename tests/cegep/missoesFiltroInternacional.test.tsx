// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import {
   comitarEAguardar,
   escritas,
   reiniciar,
} from "../helpers/navegacaoPendente";

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/cegep/missoes"
   )
);

const consultas = vi.hoisted(() => ({ missoes: vi.fn() }));
vi.mock("@/hooks/queries/useMissoes", () => ({
   useMissoes: consultas.missoes,
   useMissoesPendentes: () => ({
      data: undefined,
      isError: false,
      isFetching: false,
      refetch: () => {},
   }),
}));
vi.mock("@/hooks/queries/useEtiquetasMissoes", () => {
   const resultado = {
      data: [],
      isError: false,
      isFetching: false,
      refetch: () => {},
   };
   return { useEtiquetasMissoes: () => resultado };
});
vi.mock("@/app/(home)/cegep/missoes/registros/components/cardMission", () => ({
   CardMission: () => null,
}));
vi.mock("@/app/(home)/cegep/missoes/registros/components/tableMission", () => ({
   TableMission: () => null,
}));

import { RegisPage } from "@/app/(home)/cegep/missoes/registros/register";

const consulta = (url: string) => new URLSearchParams(url.split("?")[1] ?? "");

// O rótulo do painel traz o emoji; o chip tem aria-label parecido, então a
// busca é pelo papel do campo.
const seletor = () =>
   screen.getByRole("combobox", { name: /Internacional/ }) as HTMLSelectElement;

// Parâmetros da última chamada de busca de missões feita pela tela.
const ultimaBusca = () => consultas.missoes.mock.calls.at(-1)![0];

beforeEach(() => {
   // O jsdom não implementa `matchMedia`, que `useAbaixoDe` lê: desktop.
   window.matchMedia = (() => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
   })) as unknown as typeof window.matchMedia;
   reiniciar();
   window.localStorage.clear();
   consultas.missoes.mockReturnValue({
      data: { items: [], pages: 1, total: 0 },
      isLoading: false,
      isFetching: false,
      isPlaceholderData: false,
      isError: false,
      error: null,
      refetch: () => {},
   });
});

afterEach(() => {
   cleanup();
   vi.clearAllMocks();
});

describe("cegep/missoes registros — filtro Internacional na busca", () => {
   it("internacional=sim na URL envia internacional: true", () => {
      reiniciar("internacional=sim");
      render(<RegisPage />);

      expect(ultimaBusca().internacional).toBe(true);
   });

   it("internacional=nao na URL envia internacional: false", () => {
      reiniciar("internacional=nao");
      render(<RegisPage />);

      expect(ultimaBusca().internacional).toBe(false);
   });

   it("sem o parâmetro, a busca segue sem internacional", () => {
      render(<RegisPage />);

      expect(ultimaBusca().internacional).toBeUndefined();
   });

   it("valor inválido na URL é ignorado: sem internacional na busca e sem chip", () => {
      reiniciar("internacional=xyz");
      render(<RegisPage />);

      expect(ultimaBusca().internacional).toBeUndefined();
      expect(
         screen.queryByRole("button", { name: "Remover filtro Internacional" })
      ).toBeNull();
      expect(seletor().value).toBe("");
   });
});

describe("cegep/missoes registros — filtro Internacional na URL", () => {
   it("escolher 'Sim' no painel grava internacional=sim e mostra o chip na hora", async () => {
      render(<RegisPage />);

      await act(async () => {
         fireEvent.change(seletor(), {
            target: { value: "sim" },
         });
      });

      expect(consulta(escritas.at(-1)!).get("internacional")).toBe("sim");
      expect(screen.getByText("Internacional: Sim")).toBeTruthy();

      await comitarEAguardar();
      expect(ultimaBusca().internacional).toBe(true);
   });

   it("'Limpar todos' remove a chave internacional da URL", async () => {
      reiniciar("internacional=sim&tipo=tal");
      render(<RegisPage />);
      expect(screen.getByText("Internacional: Sim")).toBeTruthy();

      await act(async () => {
         fireEvent.click(
            screen.getAllByRole("button", { name: "Limpar todos" })[0]
         );
      });

      expect(escritas).toHaveLength(1);
      const q = consulta(escritas[0]);
      expect(q.has("internacional")).toBe(false);
      expect(q.has("tipo")).toBe(false);
      expect(screen.queryByText("Internacional: Sim")).toBeNull();
      expect(seletor().value).toBe("");

      await comitarEAguardar();
      expect(ultimaBusca().internacional).toBeUndefined();
   });

   it("o X do chip remove só a chave internacional", async () => {
      reiniciar("internacional=nao&tipo=tal");
      render(<RegisPage />);

      await act(async () => {
         fireEvent.click(
            screen.getByRole("button", { name: "Remover filtro Internacional" })
         );
      });

      const q = consulta(escritas.at(-1)!);
      expect(q.has("internacional")).toBe(false);
      expect(q.get("tipo")).toBe("tal");
   });
});
