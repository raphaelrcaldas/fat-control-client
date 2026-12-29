// @vitest-environment jsdom

// Estado vazio de Etapas com a navegação pendente (`replace` só comita depois,
// como a transição do App Router): o texto diz o que a LISTA em tela
// representa (a URL que a consulta usou), não o que o "Limpar" já zerou nos
// controles — e, depois do commit, enquanto a resposta nova não chega, a
// lista vazia que sobrou é a do filtro antigo, então vale o skeleton.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";

const consulta = vi.hoisted(() => ({ fetching: false }));

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/estatistica/etapas"
   )
);
vi.mock("@/hooks/queries", () => ({
   useEtapas: () => ({
      data: [],
      isLoading: false,
      isFetching: consulta.fetching,
      isError: false,
      error: null,
      refetch: vi.fn(),
   }),
   useFuncoes: () => ({ funcoes: [] }),
}));
vi.mock("@/hooks/queries/useAeronaves", () => ({
   useAllAeronaves: () => ({ data: [{ matricula: "2850" }] }),
}));
vi.mock("@/hooks/queries/useEsfAer", () => ({
   useEsfAerList: () => ({ data: [] }),
}));
vi.mock("@/hooks/queries/useTiposMissao", () => ({
   useTiposMissao: () => ({ data: [] }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: () => null,
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/app/(home)/estatistica/etapas/components/EtapasTable", () => ({
   EtapasTable: () => null,
   EtapasTableSkeleton: () => <div data-testid="skeleton" />,
}));
vi.mock(
   "@/app/(home)/estatistica/etapas/components/EtapasSelectionBar",
   () => ({ EtapasSelectionBar: () => null })
);
vi.mock("@/components/export/ExportColumnsModal", () => ({
   ExportColumnsModal: () => null,
}));

import EtapasPage from "@/app/(home)/estatistica/etapas/page";
import {
   getDefaultDataFim,
   getDefaultDataIni,
} from "@/app/(home)/estatistica/etapas/hooks/useEtapasFilters";
import {
   comitarEAguardar,
   escritas,
   reiniciar,
} from "../helpers/navegacaoPendente";

const INI = getDefaultDataIni();
const FIM = getDefaultDataFim();
const DATAS = `data_ini=${INI}&data_fim=${FIM}`;
const OUTRA_INI = "2020-01-01";

const agir = (fn: () => void) => act(async () => fn());
const query = () => new URLSearchParams(escritas.at(-1)!.split("?")[1]);
const campo = (id: string) => document.getElementById(id) as HTMLInputElement;
const texto = (t: string) => screen.queryByText(t);
// O "Limpar filtros" das etiquetas vem antes do do estado vazio.
const limparTodos = () =>
   screen.getAllByRole("button", { name: "Limpar filtros" })[0];
const etiqueta = (nome: string) =>
   screen.queryByRole("button", { name: `Remover filtro ${nome}` });

// Tela larga: as datas na linha e as etiquetas abaixo dela.
window.matchMedia = () =>
   ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
   }) as unknown as MediaQueryList;

beforeEach(() => {
   consulta.fetching = false;
   reiniciar(DATAS);
});

afterEach(cleanup);

describe("etapas — estado vazio com a navegação pendente", () => {
   it("sem filtro na URL, o vazio é 'disponível'", () => {
      render(<EtapasPage />);
      expect(texto("Nenhuma etapa disponível")).not.toBeNull();
   });

   it("Limpar não troca o texto do vazio antes do commit; depois dele, skeleton até a resposta", async () => {
      reiniciar(`${DATAS}&origem=SBBR`);
      const { rerender } = render(<EtapasPage />);
      expect(texto("Nenhuma etapa encontrada")).not.toBeNull();

      await agir(() => void fireEvent.click(limparTodos()));

      // Os controles já estão limpos, mas a lista em tela segue a do filtro
      // antigo: dizer "disponível" aqui seria mentira.
      expect(etiqueta("Origem: SBBR")).toBeNull();
      expect(texto("Nenhuma etapa encontrada")).not.toBeNull();
      expect(texto("Nenhuma etapa disponível")).toBeNull();

      // A URL comita e a consulta nova ainda não respondeu (o dado anterior,
      // vazio, segue como placeholder): nem um texto nem o outro.
      consulta.fetching = true;
      await comitarEAguardar();
      expect(screen.getByTestId("skeleton")).not.toBeNull();
      expect(texto("Nenhuma etapa encontrada")).toBeNull();
      expect(texto("Nenhuma etapa disponível")).toBeNull();

      // A resposta chegou, vazia. A consulta segue o texto com a pausa de
      // sempre (350 ms): só depois dela o filtro antigo deixa de contar.
      consulta.fetching = false;
      rerender(<EtapasPage />);
      expect(
         await screen.findByText("Nenhuma etapa disponível")
      ).not.toBeNull();
      expect(screen.queryByTestId("skeleton")).toBeNull();
   });

   it("o X do chip da única data fora do default também não muda o texto antes do commit", async () => {
      reiniciar(`data_ini=${OUTRA_INI}&data_fim=${FIM}`);
      render(<EtapasPage />);
      expect(texto("Nenhuma etapa encontrada")).not.toBeNull();

      await agir(
         () =>
            void fireEvent.click(
               screen.getByRole("button", {
                  name: "Remover filtro De: 01/01/20",
               })
            )
      );
      expect(campo("filtro-data-ini").value).toBe(INI);
      expect(texto("Nenhuma etapa encontrada")).not.toBeNull();
      expect(query().get("data_ini")).toBe(INI);
   });
});

describe("etapas — X dos chips a partir de uma URL sem filtro", () => {
   it("aeronave escolhida e removida pelo chip antes do commit: o seletor volta ao vazio na hora e depois do commit", async () => {
      render(<EtapasPage />);
      const aeronave = () =>
         screen.getByRole("combobox", { name: /^Aeronave/, hidden: true });
      const filtros = () => screen.getByRole("button", { name: /^Filtros/ });
      await agir(() => void fireEvent.click(filtros()));

      await agir(() => void fireEvent.click(aeronave()));
      await agir(
         () =>
            void fireEvent.click(screen.getByRole("option", { name: "2850" }))
      );
      expect(aeronave().textContent).toContain("2850");

      await agir(
         () =>
            void fireEvent.click(
               screen.getByRole("button", {
                  name: "Remover filtro Aeronave: 2850",
                  hidden: true,
               })
            )
      );
      // A transição da escolha segue pendente: o resíduo dela não segura o
      // seletor no valor antigo.
      expect(aeronave().textContent).toContain("Todas");
      expect(query().has("anv")).toBe(false);

      await comitarEAguardar();
      expect(aeronave().textContent).toContain("Todas");
   });

   it("data inicial escolhida e resetada pelo chip antes do commit volta ao default, numa escrita por ação", async () => {
      render(<EtapasPage />);

      await agir(() => {
         fireEvent.change(campo("filtro-data-ini"), {
            target: { value: OUTRA_INI },
         });
         fireEvent.blur(campo("filtro-data-ini"));
      });
      expect(campo("filtro-data-ini").value).toBe(OUTRA_INI);

      await agir(
         () =>
            void fireEvent.click(
               screen.getByRole("button", {
                  name: "Remover filtro De: 01/01/20",
               })
            )
      );
      expect(campo("filtro-data-ini").value).toBe(INI);
      expect(escritas).toHaveLength(2);
      expect(query().get("data_ini")).toBe(INI);

      await comitarEAguardar();
      expect(campo("filtro-data-ini").value).toBe(INI);
   });

   it("data final escolhida e resetada pelo chip antes do commit volta ao default", async () => {
      render(<EtapasPage />);

      await agir(() => {
         fireEvent.change(campo("filtro-data-fim"), {
            target: { value: FIM.slice(0, 4) + "-01-02" },
         });
         fireEvent.blur(campo("filtro-data-fim"));
      });
      const escolhida = campo("filtro-data-fim").value;
      expect(escolhida).not.toBe(FIM);

      await agir(
         () =>
            void fireEvent.click(
               screen.getByRole("button", { name: /^Remover filtro Até:/ })
            )
      );
      expect(campo("filtro-data-fim").value).toBe(FIM);
      expect(query().get("data_fim")).toBe(FIM);

      await comitarEAguardar();
      expect(campo("filtro-data-fim").value).toBe(FIM);
   });
});
