// @vitest-environment jsdom

// Painel ligado à URL: a escolha grava por `router.replace` e o campo mostra o
// escolhido antes do commit.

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
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";
import { EtapasFiltros } from "@/app/(home)/estatistica/etapas/components/EtapasFiltros";
import { useEtapasFilters } from "@/app/(home)/estatistica/etapas/hooks/useEtapasFilters";

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/estatistica/etapas"
   )
);
vi.mock("@/hooks/queries", () => ({
   useEtapas: () => ({ data: [], refetch: () => {} }),
   useFuncoes: () => ({ funcoes: [] }),
}));
vi.mock("@/hooks/queries/useAeronaves", () => ({
   useAllAeronaves: () => ({ data: [] }),
}));
vi.mock("@/hooks/queries/useEsfAer", () => ({
   useEsfAerList: () => ({
      data: [
         { id: 1, descricao: "Instrução" },
         { id: 2, descricao: "Adestramento" },
      ],
   }),
}));
vi.mock("@/hooks/queries/useTiposMissao", () => ({
   useTiposMissao: () => ({ data: [] }),
}));

window.matchMedia = () =>
   ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
   }) as unknown as MediaQueryList;

beforeEach(() => reiniciar("data_ini=2026-01-01&data_fim=2026-02-01"));
afterEach(cleanup);

function Painel() {
   return <EtapasFiltros filtros={useEtapasFilters()} resultado="Ver" />;
}

const agir = (fn: () => void) => act(async () => fn());
const campo = () => screen.getByRole("combobox", { name: /^Esforço aéreo/ });
const escolherAdestramento = async () => {
   render(<Painel />);
   await agir(
      () =>
         void fireEvent.click(screen.getByRole("button", { name: /^Filtros/ }))
   );
   await agir(() => void fireEvent.click(campo()));
   // O Base UI só aceita o clique na opção destacada.
   const opcao = screen.getByRole("option", { name: "Adestramento" });
   await agir(() => void fireEvent.mouseMove(opcao));
   await agir(() => void fireEvent.click(opcao));
};

describe("estatistica/etapas — esforço aéreo com a URL pendente", () => {
   it("mostra a escolha na hora e depois do commit", async () => {
      await escolherAdestramento();
      expect(escritas.at(-1)).toContain("esf_aer_id=2");
      expect(campo().textContent).toContain("Adestramento");

      await comitarEAguardar();
      expect(campo().textContent).toContain("Adestramento");
   });

   it("URL nova por fora realinha o campo", async () => {
      await escolherAdestramento();

      await agir(() => irPara("esf_aer_id=1"));
      expect(campo().textContent).toContain("Instrução");
   });

   it("escolha e depois a URL volta ao que era (Limpar): o campo volta ao default", async () => {
      await escolherAdestramento();

      await agir(() => irPara(""));
      await comitarEAguardar();
      expect(campo().textContent).not.toContain("Adestramento");
   });
});
