// @vitest-environment jsdom

// Janelas e listas da Ordem de Missão: etapa, ordem especial e etiquetas.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import type { OrdemMissaoOut } from "services/routes/om/ordens";

const mutacao = vi.hoisted(() => (mutateAsync: unknown) => () => ({
   mutateAsync,
   isPending: false,
}));
const mocks = vi.hoisted(() => ({
   updateOrdem: vi.fn(),
   criarEtiqueta: vi.fn(),
   editarEtiqueta: vi.fn(),
   excluirEtiqueta: vi.fn(),
   aviso: vi.fn(),
   ordem: null as unknown,
   etiquetas: [] as {
      id: number;
      nome: string;
      cor: string;
      descricao: string | null;
   }[],
   perms: [] as string[],
}));

vi.mock("next/navigation", () => ({
   useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
   useParams: () => ({ id: "10" }),
}));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({
      activeOrg: "11gt",
      orgs: [],
      roles: ["perfil_teste"],
      perms: mocks.perms.map((name) => ({
         resource: "ops.ordem_missao",
         name,
      })),
   }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: mocks.aviso }),
}));
const funcoes = vi.hoisted(() => {
   const lista = [{ cod: "pil", nome_curto: "Piloto", cor: "blue" }];
   return {
      funcoes: lista,
      principais: lista,
      byCod: { pil: lista[0] },
      labelShort: () => "Piloto",
      isLoading: false,
      isError: false,
      refetch: () => {},
   };
});
vi.mock("@/hooks/queries", () => ({
   useOrdem: () => ({
      data: mocks.ordem,
      isLoading: false,
      isError: false,
      isFetching: false,
      error: null,
      refetch: vi.fn(),
   }),
   useCreateOrdem: mutacao(vi.fn()),
   useUpdateOrdem: mutacao(mocks.updateOrdem),
   useFuncoes: () => funcoes,
   useRouteSuggestion: () => ({ data: undefined, isFetching: false }),
   useEtiquetas: () => ({
      data: mocks.etiquetas,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
   }),
   useCreateEtiqueta: mutacao(mocks.criarEtiqueta),
   useUpdateEtiqueta: mutacao(mocks.editarEtiqueta),
   useDeleteEtiquetaOrdem: mutacao(mocks.excluirEtiqueta),
}));
vi.mock("@/hooks/queries/useAeronaves", () => ({
   useAllAeronaves: () => ({
      data: [{ matricula: "2850" }],
      isLoading: false,
      isError: false,
   }),
}));
vi.mock(
   "@/app/(home)/ops/om/components/OrdemDetail/hooks/useOrdemExports",
   () => ({ useOrdemExports: () => ({}) })
);
vi.mock("@/app/(home)/ops/om/components/OrdemDetail/OrdemHistorico", () => ({
   OrdemHistorico: () => null,
}));

import DetalhePage from "@/app/(home)/ops/om/[id]/page";

const etapa = (id: number, origem: string, dest: string, hora: number) => ({
   id,
   ordem_id: 10,
   dt_dep: `2026-09-10T${hora}:00:00`,
   dt_arr: `2026-09-10T${hora + 1}:00:00`,
   origem,
   dest,
   alternativa: "SBSP",
   tvoo_alt: 30,
   qtd_comb: 10,
   esf_aer: "SESQAE",
   tvoo_etp: 60,
});

beforeEach(() => {
   mocks.perms = ["view", "create", "update", "delete"];
   mocks.etiquetas = [
      { id: 1, nome: "LOCAL", cor: "#111111", descricao: null },
      { id: 2, nome: "REVO", cor: "#222222", descricao: null },
   ];
   mocks.ordem = {
      id: 10,
      numero: "198",
      matricula_anv: "2850",
      tipo: "BUSCA",
      projeto: "KC-390",
      status: "rascunho",
      campos_especiais: [
         { label: "UM", valor: "primeiro" },
         { label: "DOIS", valor: "segundo" },
      ],
      doc_ref: null,
      data_saida: "2026-09-10",
      esf_aer: 120,
      etapas: [
         etapa(1, "SBGL", "SBBR", 10),
         etapa(2, "SBBR", "SBSP", 14),
         etapa(3, "SBSP", "SBGL", 18),
      ],
      tripulacao: [],
      etiquetas: [],
   } as unknown as OrdemMissaoOut;
   mocks.updateOrdem.mockResolvedValue(mocks.ordem);
   mocks.criarEtiqueta.mockResolvedValue({});
   mocks.editarEtiqueta.mockResolvedValue({});
   mocks.excluirEtiqueta.mockResolvedValue({});
   Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
   cleanup();
   vi.clearAllMocks();
});

function montar() {
   const client = new QueryClient();
   render(
      <QueryClientProvider client={client}>
         <DetalhePage />
      </QueryClientProvider>
   );
}

const botao = (name: string | RegExp) => screen.queryByRole("button", { name });
const campo = (name: RegExp) => screen.getByLabelText(name) as HTMLInputElement;
const digitar = (el: Element, value: string) =>
   fireEvent.input(el, { target: { value }, inputType: "insertText" });
const janela = (nome: RegExp) => screen.queryByRole("dialog", { name: nome });
const abrir = (nome: string) => {
   const alvo = botao(nome)!;
   alvo.focus();
   fireEvent.click(alvo);
};
const esc = () => fireEvent.keyDown(document.activeElement!, { key: "Escape" });
const focoEm = (nome: string) =>
   waitFor(() => expect(document.activeElement).toBe(botao(nome)));

describe("tabela de etapas", () => {
   it("a linha abre a etapa e o foco volta a ela", async () => {
      montar();
      expect(botao("Abrir etapa 2")!.title).toBe("Abrir etapa 2 · SESQAE");
      abrir("Abrir etapa 2");
      expect(janela(/Editar Etapa #2/)).not.toBeNull();
      await waitFor(() => expect(document.activeElement).toBe(campo(/Origem/)));
      esc();
      expect(janela(/Editar Etapa/)).toBeNull();
      await focoEm("Abrir etapa 2");
   });

   it("excluir leva o foco à lixeira vizinha", async () => {
      montar();
      abrir("Excluir etapa 3");
      fireEvent.click(await screen.findByText("Sim, excluir"));
      expect(botao("Abrir etapa 3")).toBeNull();
      await focoEm("Excluir etapa 2");
   });

   it("sem lixeira sobrando, o foco vai à linha", async () => {
      (mocks.ordem as OrdemMissaoOut).etapas.pop();
      montar();
      abrir("Excluir etapa 2");
      fireEvent.click(await screen.findByText("Sim, excluir"));
      await focoEm("Abrir etapa 1");
   });
});

describe("janela da etapa", () => {
   it("sem mudança, Salvar fica desabilitado e Cancelar fecha direto", () => {
      montar();
      abrir("Editar etapa 1");
      const dialogo = within(janela(/Editar Etapa/)!);
      expect(
         dialogo.getByRole<HTMLButtonElement>("button", { name: "Salvar" })
            .disabled
      ).toBe(true);
      fireEvent.click(dialogo.getByRole("button", { name: "Cancelar" }));
      expect(janela(/Editar Etapa/)).toBeNull();
   });

   it.each(["Esc", "X", "Cancelar"])(
      "com mudança, %s pergunta antes de descartar",
      async (como) => {
         montar();
         abrir("Editar etapa 1");
         const dialogo = janela(/Editar Etapa/)!;
         digitar(campo(/Toneladas|Ton\./), "22");
         if (como === "Esc") esc();
         else
            fireEvent.click(
               within(dialogo).getByRole("button", {
                  name: como === "X" ? "Fechar" : "Cancelar",
               })
            );
         expect(janela(/Descartar alterações\?/)).not.toBeNull();
         fireEvent.click(screen.getByText("Continuar editando"));
         expect(campo(/Ton/).value).toBe("22");
         fireEvent.click(
            within(dialogo).getByRole("button", { name: "Cancelar" })
         );
         fireEvent.click(await screen.findByText("Descartar"));
         expect(janela(/Editar Etapa/)).toBeNull();
         await focoEm("Editar etapa 1");
      }
   );

   it("escolher a data da decolagem leva o pouso na hora, sem sair do campo", () => {
      montar();
      fireEvent.click(botao("Editar etapa 1")!);
      const datas = screen.getAllByLabelText(/^Data/) as HTMLInputElement[];
      datas[0].focus();
      fireEvent.change(datas[0], { target: { value: "2026-09-12" } });
      expect(datas[1].value).toBe("2026-09-12");
      // Data de passagem não acumula
      fireEvent.change(datas[0], { target: { value: "2026-09-11" } });
      expect(datas[1].value).toBe("2026-09-11");
   });

   it("enviar a janela salva a etapa sem enviar a OM", () => {
      montar();
      abrir("Editar etapa 3");
      digitar(campo(/Ton/), "22");
      fireEvent.submit(campo(/Ton/).closest("form")!);
      expect(janela(/Editar Etapa/)).toBeNull();
      expect(screen.getByRole("cell", { name: "22" })).toBeTruthy();
      expect(mocks.updateOrdem).not.toHaveBeenCalled();
   });
});

describe("ordens especiais", () => {
   it("edita, devolve o foco ao cartão salvo e não envia a OM", async () => {
      montar();
      abrir("Editar ordem especial 1");
      const salvar = () =>
         within(janela(/Editar Ordem Especial/)!).getByRole<HTMLButtonElement>(
            "button",
            { name: "Salvar" }
         );
      await waitFor(() =>
         expect(document.activeElement).toBe(campo(/Nome do Campo/))
      );
      expect(salvar().disabled).toBe(true);
      digitar(campo(/Valor/), "novo");
      fireEvent.submit(campo(/Nome do Campo/).closest("form")!);
      expect(screen.getByText("novo")).toBeTruthy();
      await focoEm("Editar ordem especial 1");
      expect(mocks.updateOrdem).not.toHaveBeenCalled();
   });

   it("campo novo com texto pergunta antes de descartar", async () => {
      montar();
      fireEvent.click(screen.getAllByRole("button", { name: "Adicionar" })[1]);
      digitar(campo(/Valor/), "x");
      esc();
      fireEvent.click(await screen.findByText("Descartar"));
      expect(janela(/Nova Ordem Especial/)).toBeNull();
   });

   it("excluir leva o foco à lixeira vizinha e, sem nenhuma, ao Adicionar", async () => {
      montar();
      abrir("Excluir ordem especial 2");
      fireEvent.click(await screen.findByText("Sim, excluir"));
      await focoEm("Excluir ordem especial 1");
      abrir("Excluir ordem especial 1");
      fireEvent.click(await screen.findByText("Sim, excluir"));
      await waitFor(() =>
         expect(document.activeElement).toBe(
            screen.getAllByRole("button", { name: "Adicionar" })[1]
         )
      );
   });
});

describe("etiquetas", () => {
   const gerenciar = () => abrir("Gerenciar");
   const nome = () => campo(/^Nome$/);

   const nova = () => abrir("Nova etiqueta");
   const focoNaJanela = () =>
      waitFor(() =>
         expect(document.activeElement).toBe(janela(/Gerenciar etiquetas/))
      );

   it("abre na lista, com o foco na janela e sem formulário", async () => {
      montar();
      gerenciar();
      await focoNaJanela();
      expect(screen.queryByLabelText(/^Nome$/)).toBeNull();
   });

   it("cria, sem enviar a OM, e devolve o foco", async () => {
      montar();
      gerenciar();
      await focoNaJanela();
      nova();
      await waitFor(() => expect(document.activeElement).toBe(nome()));
      digitar(nome(), "sar");
      fireEvent.submit(nome().closest("form")!);
      await waitFor(() =>
         expect(mocks.criarEtiqueta).toHaveBeenCalledWith({
            nome: "SAR",
            cor: "#dc2626",
            descricao: null,
         })
      );
      expect(mocks.updateOrdem).not.toHaveBeenCalled();
      await waitFor(() =>
         expect(document.activeElement).toBe(
            screen.getByRole("button", { name: "Nova etiqueta" })
         )
      );
      expect(screen.queryByLabelText(/^Nome$/)).toBeNull();
   });

   it("busca sem acento nem caixa; sem resultado, cria com o texto", async () => {
      montar();
      gerenciar();
      digitar(campo(/Buscar etiqueta/), "révo");
      expect(screen.queryByLabelText("Editar etiqueta LOCAL")).toBeNull();
      screen.getByLabelText("Editar etiqueta REVO");

      digitar(campo(/Buscar etiqueta/), "sar");
      fireEvent.click(screen.getByRole("button", { name: "Criar SAR" }));
      expect(nome().value).toBe("SAR");
      fireEvent.submit(nome().closest("form")!);
      await waitFor(() =>
         expect(mocks.criarEtiqueta).toHaveBeenCalledWith(
            expect.objectContaining({ nome: "SAR" })
         )
      );
      await waitFor(() => expect(campo(/Buscar etiqueta/).value).toBe(""));
   });

   it("a busca não esconde a etiqueta em edição", () => {
      montar();
      gerenciar();
      abrir("Editar etiqueta REVO");
      digitar(nome(), "revo 2");
      digitar(campo(/Buscar etiqueta/), "local");
      expect(nome().value).toBe("REVO 2");
   });

   it("busca sem resultado oferece criar mesmo com uma edição aberta", () => {
      montar();
      gerenciar();
      abrir("Editar etiqueta REVO");
      digitar(campo(/Buscar etiqueta/), "sar");
      screen.getByText("Nenhuma etiqueta com “sar”.");
      fireEvent.click(botao("Criar SAR")!);
      expect(nome().value).toBe("SAR");
      expect(botao("Criar SAR")).toBeNull();
      screen.getByText("Nenhuma etiqueta com “sar”.");
   });

   it("excluir a vizinha da que está em edição volta ao nome", async () => {
      montar();
      gerenciar();
      abrir("Editar etiqueta REVO");
      digitar(nome(), "revo 2");
      abrir("Excluir etiqueta LOCAL");
      fireEvent.click(await screen.findByText("Sim, excluir"));
      await waitFor(() => expect(document.activeElement).toBe(nome()));
      expect(nome().value).toBe("REVO 2");
   });

   it("cancelar a edição devolve o foco ao lápis", async () => {
      montar();
      gerenciar();
      abrir("Editar etiqueta REVO");
      fireEvent.click(screen.getByRole("radio", { name: "Verde" }));
      fireEvent.click(
         within(nome().closest("form")!).getByRole("button", {
            name: "Cancelar",
         })
      );
      await focoEm("Editar etiqueta REVO");
      expect(mocks.editarEtiqueta).not.toHaveBeenCalled();
   });

   const salvar = () =>
      nome()
         .closest("form")!
         .querySelector<HTMLButtonElement>("[type=submit]")!;

   it("nome duplicado não salva", () => {
      montar();
      gerenciar();
      nova();
      digitar(nome(), "local");
      expect(screen.getByText(/Já existe uma etiqueta/)).toBeTruthy();
      expect(salvar().disabled).toBe(true);
   });

   it("edita só com mudança e pergunta ao fechar alterada", async () => {
      montar();
      gerenciar();
      abrir("Editar etiqueta REVO");
      expect(salvar().disabled).toBe(true);
      digitar(nome(), "revo 2");
      // O X e o "Fechar" do rodapé têm o mesmo nome
      const fechar = within(janela(/Gerenciar etiquetas/)!).getAllByRole(
         "button",
         { name: "Fechar" }
      );
      fireEvent.click(fechar.at(-1)!);
      expect(janela(/Descartar alterações\?/)).not.toBeNull();
      fireEvent.click(screen.getByText("Continuar editando"));
      fireEvent.click(salvar());
      await waitFor(() =>
         expect(mocks.editarEtiqueta).toHaveBeenCalledWith({
            id: 2,
            data: { nome: "REVO 2", cor: "#222222", descricao: null },
         })
      );
   });

   it("editar outra pergunta antes de descartar o digitado", async () => {
      montar();
      gerenciar();
      nova();
      digitar(nome(), "sar");
      abrir("Editar etiqueta REVO");
      fireEvent.click(screen.getByText("Continuar editando"));
      expect(nome().value).toBe("SAR");
      await waitFor(() => expect(document.activeElement).toBe(nome()));
      abrir("Editar etiqueta REVO");
      fireEvent.click(await screen.findByText("Descartar"));
      expect(nome().value).toBe("REVO");
      await waitFor(() => expect(document.activeElement).toBe(nome()));
   });

   it("exclusão recusada mostra o motivo e mantém a janela", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      mocks.excluirEtiqueta.mockRejectedValue(new Error("Etiqueta em uso"));
      montar();
      gerenciar();
      abrir("Excluir etiqueta LOCAL");
      fireEvent.click(await screen.findByText("Sim, excluir"));
      await waitFor(() =>
         expect(mocks.aviso).toHaveBeenCalledWith(
            expect.objectContaining({ message: "Etiqueta em uso" })
         )
      );
      expect(janela(/Gerenciar etiquetas/)).not.toBeNull();
      await focoEm("Excluir etiqueta LOCAL");
   });

   it("excluir leva o foco à vizinha", async () => {
      montar();
      gerenciar();
      abrir("Excluir etiqueta LOCAL");
      fireEvent.click(await screen.findByText("Sim, excluir"));
      await focoEm("Editar etiqueta REVO");
   });

   it.each([
      [[], false, false],
      [["create"], true, false],
      [["delete"], false, true],
   ])("com update e %j, cria: %s, exclui: %s", (extra, cria, exclui) => {
      // "Gerenciar" só aparece em edição, que pede update
      mocks.perms = ["update", ...extra];
      montar();
      gerenciar();
      expect(!!botao("Nova etiqueta")).toBe(cria);
      expect(!!botao("Editar etiqueta LOCAL")).toBe(true);
      expect(!!botao("Excluir etiqueta LOCAL")).toBe(exclui);
   });
});
