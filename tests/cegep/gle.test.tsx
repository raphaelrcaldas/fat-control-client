// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

import {
   comitarEAguardar,
   escritas,
   reiniciar,
} from "../helpers/navegacaoPendente";

const m = vi.hoisted(() => ({
   semPerm: new Set<string>(),
   toast: vi.fn(),
   localidades: vi.fn(),
   atualizarLoc: vi.fn(),
   excluirLoc: vi.fn(),
   pesquisar: vi.fn(),
   missoes: vi.fn(),
   missao: vi.fn(),
   atualizarMissao: vi.fn(),
}));
const pode = (resource: string, perm: string) =>
   !m.semPerm.has(`${resource}.${perm}`);

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao("/cegep/gle")
);
vi.mock("@/hooks/useAbaixoDe", () => ({ useAbaixoDe: () => false }));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: m.toast }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: pode }),
   PermBased: (p: {
      resource: string;
      requiredPerm: string;
      children: ReactNode;
   }) => (pode(p.resource, p.requiredPerm) ? p.children : null),
}));
vi.mock("services/routes/cegep/gle", async (original) => ({
   ...(await original<typeof import("services/routes/cegep/gle")>()),
   getLocalidades: m.localidades,
   updateLocalidade: m.atualizarLoc,
   deleteLocalidade: m.excluirLoc,
}));
vi.mock("services/routes/cegep/glePesquisa", () => ({
   pesquisarMissoes: m.pesquisar,
}));
vi.mock("services/routes/cegep/gleMissoes", () => ({
   getMissoes: m.missoes,
   getMissao: m.missao,
   updateMissao: m.atualizarMissao,
}));

import GlePage from "@/app/(home)/cegep/gle/page";
import { MissaoEditor } from "@/app/(home)/cegep/gle/missoes/MissaoEditor";

import { confirmarSaida } from "@/hooks/useUnsavedChangesGuard";
import { gleKeys } from "@/hooks/queries/useGle";
import { todayIso } from "utils/dateHandler";
import { ApiError } from "services/Api";

const loc = (id: number, nome: string, uf: string, icao: string) => ({
   id,
   cidade_id: id,
   grupo: 1,
   fuso: -4,
   cidade: { codigo: id, nome, uf },
   icaos: [icao],
});
const LOCS = [loc(1, "Tefé", "AM", "SBTF"), loc(2, "Óbidos", "PA", "SBTS")];
const trecho = (dias: number, chegada: string, afastamento: string) => ({
   loc_esp_id: 1,
   chegada,
   afastamento,
   cidade: "Tefé",
   uf: "AM",
   grupo: 1,
   dias_contados: dias,
   dias: [],
});
// A mesma localidade em dois trechos.
const MISSAO = {
   id: 3,
   descricao: "OS 3",
   obs: null,
   multiplicador: "0.213978",
   percentual: "21,40%",
   trechos: [
      trecho(3, "2026-03-01T08:00:00", "2026-03-03T08:00:00"),
      trecho(5, "2026-04-01T08:00:00", "2026-04-05T08:00:00"),
   ],
   militares: [
      {
         user_id: 7,
         p_g: "2s",
         nome_guerra: "fulano",
         soldo: "5000",
         valor: "1069.89",
      },
   ],
};

beforeEach(() => {
   reiniciar();
   m.semPerm.clear();
   m.toast.mockClear();
   m.localidades.mockReset().mockResolvedValue(LOCS);
   m.atualizarLoc.mockReset();
   m.excluirLoc.mockReset();
   m.pesquisar.mockReset().mockResolvedValue({ total_missoes: 0, missoes: [] });
   m.missoes.mockReset().mockResolvedValue([]);
   m.missao.mockReset().mockResolvedValue(MISSAO);
   m.atualizarMissao.mockReset();
});
afterEach(cleanup);

const abrir = async (tela: ReactNode, query = "") => {
   reiniciar(query);
   const client = new QueryClient({
      defaultOptions: { queries: { staleTime: 60_000, retry: false } },
   });
   render(<QueryClientProvider client={client}>{tela}</QueryClientProvider>);
   await waitFor(() => expect(screen.queryByText(/^Carregando/)).toBeNull());
   return client;
};
const botao = (name: string | RegExp) =>
   screen.getByRole<HTMLButtonElement>("button", { name });
const clicar = (name: string | RegExp) =>
   act(async () => {
      fireEvent.click(botao(name), { detail: 0 });
   });
const digitar = (rotulo: string, value: string) =>
   fireEvent.change(screen.getByLabelText(rotulo), { target: { value } });
const abaAtiva = () => screen.getByRole("tab", { selected: true }).textContent;

describe("página da GLE", () => {
   it("aba desconhecida cai na Pesquisa; trocar de aba grava a URL", async () => {
      await abrir(<GlePage />, "tab=xyz");
      expect(abaAtiva()).toBe("Pesquisa");

      await act(async () => {
         fireEvent.click(screen.getByRole("tab", { name: "Missões" }));
      });
      await comitarEAguardar();
      expect(escritas.at(-1)).toContain("tab=missoes");
      expect(abaAtiva()).toBe("Missões");
   });

   it("pesquisa do 1º de janeiro até hoje", async () => {
      await abrir(<GlePage />);
      await waitFor(() => expect(m.pesquisar).toHaveBeenCalled());
      const [params] = m.pesquisar.mock.lastCall!;
      expect(params.data_ini).toMatch(/^\d{4}-01-01$/);
      expect(params.data_fim).toBe(todayIso());
   });

   it("filtro da URL que o seletor não oferece é ignorado", async () => {
      await abrir(<GlePage />, "grupo=7&local=999");
      await waitFor(() => {
         const [params] = m.pesquisar.mock.lastCall!;
         expect(params.grupo).toBeUndefined();
         expect(params.loc_esp_id).toBeUndefined();
      });
      expect(
         screen.queryByRole("button", { name: /Remover filtro/ })
      ).toBeNull();
   });

   it("tirar a data inicial que inverteria o período volta as duas", async () => {
      await abrir(<GlePage />, "ini=2020-01-01&fim=2020-12-31&grupo=1");
      await clicar(/^Remover filtro De/);
      // A etiqueta "Até", que receberia o foco, some junto.
      await waitFor(() =>
         expect(document.activeElement).toBe(screen.getByLabelText("Grupo"))
      );
      await comitarEAguardar();
      expect(escritas.at(-1)).not.toMatch(/ini=|fim=/);
      expect(escritas.at(-1)).toContain("grupo=1");
   });

   it("etiqueta removida pelo teclado passa o foco adiante", async () => {
      await abrir(<GlePage />, "grupo=1&local=2");
      await clicar("Remover filtro Grupo A");
      expect(document.activeElement).toBe(botao(/^Remover filtro Óbidos/));
      await comitarEAguardar();
      await clicar(/^Remover filtro Óbidos/);
      expect(document.activeElement).toBe(screen.getByLabelText("Grupo"));
   });

   it("a busca de Localidades sobrevive à troca de aba", async () => {
      await abrir(<GlePage />, "tab=localidades");
      const campo = () =>
         screen.getByPlaceholderText<HTMLInputElement>("Município ou ICAO");
      fireEvent.change(campo(), { target: { value: "tefe" } });
      for (const name of ["Missões", "Localidades"]) {
         await act(async () => {
            fireEvent.click(screen.getByRole("tab", { name }));
         });
         await comitarEAguardar();
      }
      expect(campo().value).toBe("tefe");
   });

   it("sem permissão de etapas não chama a API e diz por quê", async () => {
      m.semPerm.add("estatistica.etapas.view");
      await abrir(<GlePage />);
      expect(screen.getByText("Consulta indisponível")).toBeTruthy();
      expect(m.pesquisar).not.toHaveBeenCalled();
   });

   it("falha ao carregar as localidades não vira lista vazia", async () => {
      m.localidades.mockRejectedValue(new Error("rede"));
      await abrir(<GlePage />, "tab=localidades");
      expect(screen.queryByText(/Nenhuma localidade/)).toBeNull();
      expect(botao(/Tentar novamente/)).toBeTruthy();
   });

   it("filtra localidades sem acento e por parte do ICAO", async () => {
      await abrir(<GlePage />, "tab=localidades");
      const busca = screen.getByPlaceholderText("Município ou ICAO");
      const linhas = () =>
         within(screen.getByRole("table"))
            .getAllByRole("row")
            .slice(1)
            .map((l) => l.textContent);

      expect(linhas()[0]).toContain("Óbidos");
      fireEvent.change(busca, { target: { value: "tefe" } });
      await waitFor(() => expect(linhas()).toHaveLength(1));
      expect(linhas()[0]).toContain("Tefé");
      fireEvent.change(busca, { target: { value: "bts" } });
      await waitFor(() => expect(linhas()[0]).toContain("Óbidos"));
   });
});

describe("janela da localidade", () => {
   const abrirJanela = async () => {
      await abrir(<GlePage />, "tab=localidades");
      await act(async () => {
         fireEvent.click(
            screen.getAllByRole("button", { name: /Tefé/ }).at(0)!
         );
      });
   };

   it("Salvar só com mudança, e ICAO não adicionado não se perde", async () => {
      await abrirJanela();
      expect(botao("Salvar").disabled).toBe(true);

      digitar("Aeródromos (ICAO)", "sbxx");
      await clicar("Salvar");
      expect(await screen.findByText(/Adicione o ICAO digitado/)).toBeTruthy();
      expect(m.atualizarLoc).not.toHaveBeenCalled();
   });

   it("tirar o último ICAO leva o foco ao campo", async () => {
      await abrirJanela();
      await clicar("Remover SBTF");
      expect(document.activeElement).toBe(
         screen.getByLabelText("Aeródromos (ICAO)")
      );
   });

   it("exclusão que falha deixa a janela aberta", async () => {
      m.excluirLoc.mockResolvedValue({
         ok: false,
         message: "Localidade usada em missão salva de GLE.",
      });
      await abrirJanela();
      await clicar("Excluir");
      await act(async () => {
         fireEvent.click(
            screen.getAllByRole("button", { name: "Excluir" }).at(-1)!,
            { detail: 0 }
         );
      });
      await waitFor(() =>
         expect(m.toast.mock.lastCall?.[0].message).toContain(
            "usada em missão salva"
         )
      );
      expect(screen.getByText("Editar localidade")).toBeTruthy();
   });
});

describe("missão aberta", () => {
   const editor = async () => {
      const client = await abrir(<MissaoEditor missaoId={3} />);
      await screen.findByDisplayValue("OS 3");
      return client;
   };
   const aviso = () => screen.queryByText("Alterações não salvas.");

   it("alterar avisa e trava o Documento; desfazer volta atrás", async () => {
      await editor();
      expect(aviso()).toBeNull();
      expect(botao("Salvar").getAttribute("aria-disabled")).toBe("true");
      expect(botao("Documento").disabled).toBe(false);

      digitar("Descrição", "OS 4");
      expect(aviso()).toBeTruthy();
      expect(botao("Documento").disabled).toBe(true);
      expect(botao("Salvar").getAttribute("aria-disabled")).not.toBe("true");

      digitar("Descrição", "OS 3");
      expect(aviso()).toBeNull();
   });

   it("cada trecho fica com a própria apuração, mesmo na mesma localidade", async () => {
      await editor();
      expect(botao(/^3 dias/)).toBeTruthy();
      expect(botao(/^5 dias/)).toBeTruthy();

      fireEvent.change(
         screen.getAllByLabelText("Afastamento (hora local)")[1],
         {
            target: { value: "2026-04-06T08:00" },
         }
      );
      expect(botao(/^3 dias/)).toBeTruthy();
      expect(screen.queryByRole("button", { name: /^5 dias/ })).toBeNull();
      expect(screen.getAllByText("Dias recalculados ao salvar")).toHaveLength(
         1
      );
   });

   it("leitura antiga que chega depois do PUT não desfaz o salvo", async () => {
      const client = await editor();
      let responder!: (missao: typeof MISSAO) => void;
      m.missao.mockReturnValue(new Promise((ok) => (responder = ok)));
      m.atualizarMissao.mockResolvedValue({
         ok: true,
         data: { ...MISSAO, descricao: "OS 4" },
      });
      act(() => void client.refetchQueries({ queryKey: gleKeys.missao(3) }));
      digitar("Descrição", "OS 4");
      await clicar("Salvar");
      await waitFor(() => expect(aviso()).toBeNull());
      await act(async () => {
         responder(MISSAO);
         // O cache avisa a tela num `setTimeout`.
         await new Promise((ok) => setTimeout(ok, 20));
      });
      expect(screen.getByDisplayValue("OS 4")).toBeTruthy();
   });

   it("sem a lista de localidades, o trecho salvo mantém o nome", async () => {
      m.localidades.mockRejectedValue(new Error("rede"));
      await editor();
      expect(screen.getAllByText("Tefé - AM")).toHaveLength(2);
   });

   it("excluída por outra pessoa, deixa de aparecer mesmo em cache", async () => {
      const client = await editor();
      const pergunta = vi.spyOn(window, "confirm").mockReturnValue(false);
      digitar("Descrição", "OS 4");
      m.missao.mockRejectedValue(new ApiError("não existe", null, 404));
      await act(() => client.refetchQueries({ queryKey: gleKeys.missao(3) }));
      expect(await screen.findByText("Missão não encontrada")).toBeTruthy();
      // Sem nada a salvar, sair não pergunta.
      expect(confirmarSaida()).toBe(true);
      expect(pergunta).not.toHaveBeenCalled();
      pergunta.mockRestore();
   });

   it("clique duplo em Salvar envia uma vez", async () => {
      m.atualizarMissao.mockReturnValue(new Promise(() => {}));
      await editor();
      digitar("Descrição", "OS 4");
      await act(async () => {
         fireEvent.click(botao("Salvar"));
         fireEvent.click(botao(/Salvar|Salvando/));
      });
      expect(m.atualizarMissao).toHaveBeenCalledTimes(1);
   });

   it("sem permissão de gravar, tudo fica só leitura", async () => {
      m.semPerm.add("cegep.gle.update");
      await editor();
      expect(screen.queryByRole("button", { name: "Salvar" })).toBeNull();
      expect(screen.queryByRole("button", { name: /Adicionar/ })).toBeNull();
      expect(screen.queryByRole("button", { name: /Remover/ })).toBeNull();
      for (const campo of screen.getAllByLabelText<HTMLInputElement>(
         /Descrição|Chegada|Afastamento/
      )) {
         expect(campo.disabled).toBe(true);
      }
   });
});
