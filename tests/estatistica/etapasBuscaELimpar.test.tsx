// @vitest-environment jsdom

// Filtros da tela de Etapas com a navegação pendente (`replace` só comita
// depois, como a transição do App Router): os campos de texto não ressuscitam
// o que foi apagado e "Limpar", o X dos chips e o contador seguem o que o
// operador vê, não a URL comitada.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";

const { useEtapas } = vi.hoisted(() => ({
   useEtapas: vi.fn((_params: { origem?: string; anv?: string[] }) => ({
      data: [],
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: () => {},
   })),
}));

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/estatistica/etapas"
   )
);
vi.mock("@/hooks/queries", () => ({
   useEtapas,
   useFuncoes: () => ({
      funcoes: [
         { cod: "pil", nome: "Piloto" },
         { cod: "mec", nome: "Mecânico" },
      ],
   }),
}));
vi.mock("@/hooks/queries/useAeronaves", () => ({
   useAllAeronaves: () => ({ data: [{ matricula: "2850" }] }),
}));
vi.mock("@/hooks/queries/useEsfAer", () => ({
   useEsfAerList: () => ({ data: [{ id: 1, descricao: "Instrução" }] }),
}));
vi.mock("@/hooks/queries/useTiposMissao", () => ({
   useTiposMissao: () => ({ data: [{ cod: "TM", desc: "Treino" }] }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: () => null,
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock(
   "@/app/(home)/estatistica/etapas/components/EtapasTable/EtapasTable",
   () => ({ EtapasTable: () => null })
);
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
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";

const INI = getDefaultDataIni();
const FIM = getDefaultDataFim();
const DATAS = `data_ini=${INI}&data_fim=${FIM}`;
const OUTRA_INI = "2020-01-01";

const agir = (fn: () => void) => act(async () => fn());
const avancar = (ms: number) => agir(() => void vi.advanceTimersByTime(ms));
const query = () => new URLSearchParams(escritas.at(-1)!.split("?")[1]);
const campo = (id: string) => document.getElementById(id) as HTMLInputElement;
const botaoFiltros = () => screen.getByRole("button", { name: /^Filtros/ });
const contador = () => botaoFiltros().textContent;
const limparTodos = () =>
   screen.queryByRole("button", { name: "Limpar todos" });

beforeEach(() => {
   reiniciar(DATAS);
});

afterEach(() => {
   cleanup();
   vi.useRealTimers();
});

describe("etapas — campos de texto com a navegação pendente", () => {
   beforeEach(() => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
   });

   const digitar = (id: string, value: string) =>
      agir(() => void fireEvent.change(campo(id), { target: { value } }));

   // Origem e destino viajam em maiúsculas; o tripulante, como digitado.
   it.each([
      ["filtro-origem", "origem", "ab", "AB"],
      ["filtro-destino", "destino", "cd", "CD"],
      ["filtro-trip-search", "trip_search", "ab", "ab"],
   ])(
      "%s: apagar o campo antes do commit da gravação anterior não devolve o texto",
      async (id, param, digitado, gravado) => {
         render(<EtapasPage />);

         await digitar(id, digitado);
         await avancar(350);
         expect(query().get(param)).toBe(gravado);

         await digitar(id, "");
         await avancar(350);

         await comitarEAguardar();
         expect(campo(id).value).toBe("");
         expect(query().has(param)).toBe(false);
      }
   );

   it("não perde caractere digitado entre a gravação e o commit", async () => {
      render(<EtapasPage />);

      await digitar("filtro-origem", "SB");
      await avancar(350);
      await digitar("filtro-origem", "SBP");

      await comitarEAguardar();
      expect(campo("filtro-origem").value).toBe("SBP");
   });

   it("voltar/avançar troca o texto do campo", async () => {
      render(<EtapasPage />);
      await digitar("filtro-destino", "SB");
      await avancar(350);
      await comitarEAguardar();

      await agir(() => irPara(`${DATAS}&destino=SBBE`));
      expect(campo("filtro-destino").value).toBe("SBBE");
   });

   it("apagar o tripulante tira a função da URL junto", async () => {
      reiniciar(`${DATAS}&trip_search=abc&funcao=pil`);
      render(<EtapasPage />);

      await digitar("filtro-trip-search", "");
      await avancar(350);
      expect(query().has("trip_search")).toBe(false);
      expect(query().has("funcao")).toBe(false);
   });
});

describe("etapas — Limpar e contador pelo exibido", () => {
   it("Limpar zera campos, escolhas, datas e contador na hora, numa só escrita", async () => {
      reiniciar(
         `data_ini=${OUTRA_INI}&data_fim=${FIM}&origem=SBBR&destino=SBGL` +
            `&anv=2850&tipo_missao_cod=TM&esf_aer_id=1&trip_search=abc&funcao=pil`
      );
      render(<EtapasPage />);
      // data inicial, origem, destino, aeronave, tipo, esforço, tripulante e função
      expect(contador()).toContain("8");
      expect(limparTodos()).not.toBeNull();

      await agir(() => void fireEvent.click(limparTodos()!));

      // A URL ainda não comitou: o que o operador vê já é o estado limpo.
      expect(campo("filtro-data-ini").value).toBe(INI);
      expect(campo("filtro-data-fim").value).toBe(FIM);
      expect(campo("filtro-origem").value).toBe("");
      expect(campo("filtro-destino").value).toBe("");
      expect(campo("filtro-trip-search").value).toBe("");
      expect(
         (screen.getByLabelText("Função do tripulante") as HTMLSelectElement)
            .value
      ).toBe("");
      expect(contador()).not.toMatch(/\d/);
      expect(limparTodos()).toBeNull();

      expect(escritas).toHaveLength(1);
      expect(Object.fromEntries(query())).toEqual({
         data_ini: INI,
         data_fim: FIM,
      });

      await comitarEAguardar();
      expect(campo("filtro-data-ini").value).toBe(INI);
      expect(contador()).not.toMatch(/\d/);
   });

   it("a data escolhida acende o contador na hora", async () => {
      render(<EtapasPage />);
      expect(contador()).not.toMatch(/\d/);

      await agir(() => {
         fireEvent.change(campo("filtro-data-ini"), {
            target: { value: OUTRA_INI },
         });
         fireEvent.blur(campo("filtro-data-ini"));
      });

      expect(contador()).toContain("1");
      expect(query().get("data_ini")).toBe(OUTRA_INI);

      await comitarEAguardar();
      expect(campo("filtro-data-ini").value).toBe(OUTRA_INI);
      expect(contador()).toContain("1");
   });

   it("o X do chip de data volta o campo ao default na hora", async () => {
      reiniciar(`data_ini=${OUTRA_INI}&data_fim=${FIM}`);
      render(<EtapasPage />);
      expect(campo("filtro-data-ini").value).toBe(OUTRA_INI);

      await agir(
         () =>
            void fireEvent.click(
               screen.getByRole("button", {
                  name: "Remover filtro data inicial",
               })
            )
      );

      expect(campo("filtro-data-ini").value).toBe(INI);
      expect(contador()).not.toMatch(/\d/);
      expect(query().get("data_ini")).toBe(INI);
   });

   it("o X do chip de origem esvazia o campo e a URL na hora", async () => {
      reiniciar(`${DATAS}&origem=SBBR`);
      render(<EtapasPage />);

      await agir(
         () =>
            void fireEvent.click(
               screen.getByRole("button", { name: "Remover filtro origem" })
            )
      );

      expect(campo("filtro-origem").value).toBe("");
      expect(contador()).not.toMatch(/\d/);
      expect(query().has("origem")).toBe(false);
   });

   it("o contador do texto acompanha o que se digita", async () => {
      render(<EtapasPage />);

      await agir(
         () =>
            void fireEvent.change(campo("filtro-origem"), {
               target: { value: "SB" },
            })
      );
      expect(contador()).toContain("1");
   });

   it("escolher esforço aéreo e aeronave e Limpar antes do commit: os seletores voltam ao vazio na hora", async () => {
      render(<EtapasPage />);

      await agir(() => void fireEvent.click(campo("filtro-esf-aer")));
      await agir(
         () =>
            void fireEvent.click(
               screen.getByRole("option", { name: "Instrução" })
            )
      );
      await agir(
         () =>
            void fireEvent.click(
               screen.getByRole("button", { name: "Aeronave" })
            )
      );
      await agir(
         () =>
            void fireEvent.click(screen.getByRole("option", { name: "2850" }))
      );
      expect(campo("filtro-esf-aer").textContent).toContain("Instrução");
      expect(contador()).toContain("2");

      await agir(() => void fireEvent.click(limparTodos()!));

      // As transições das escolhas seguem pendentes: o resíduo delas não pode
      // segurar os seletores no valor antigo.
      expect(campo("filtro-esf-aer").textContent).not.toContain("Instrução");
      expect(
         screen.getByRole("button", { name: "Aeronave" }).textContent
      ).toContain("Todas");
      expect(contador()).not.toMatch(/\d/);
   });
});

describe("etapas — a consulta segue a URL", () => {
   beforeEach(() => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
   });

   it("Limpar com origem e aeronave ativas: nenhuma consulta com combinação intermediária", async () => {
      reiniciar(`${DATAS}&origem=SBBR&anv=2850`);
      render(<EtapasPage />);
      useEtapas.mockClear();

      await agir(() => void fireEvent.click(limparTodos()!));
      await comitarEAguardar();
      // Passa o atraso que a consulta tinha antes de seguir a URL.
      await avancar(1000);

      const consultas = useEtapas.mock.calls.map(([params]) => ({
         origem: params.origem,
         anv: params.anv,
      }));
      // Só o estado de antes (origem e aeronave) ou o de depois (nenhuma).
      for (const c of consultas) {
         expect(
            (c.origem === "SBBR" && c.anv?.[0] === "2850") ||
               (c.origem === undefined && c.anv === undefined)
         ).toBe(true);
      }
      expect(consultas.at(-1)).toEqual({ origem: undefined, anv: undefined });
   });
});
