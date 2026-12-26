// @vitest-environment jsdom

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClientDoApp } from "../helpers/queryClientDoApp";

const api = vi.hoisted(() => ({
   getPassaportes: vi.fn(),
   upsertPassaporte: vi.fn(),
   uploadImagem: vi.fn(),
   perms: new Set<string>(),
}));
// `replace` não comita na hora, como no App Router.
vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/inteligencia/passaportes"
   )
);
vi.mock("services/routes/inteligencia/passaportes", async (original) => ({
   ...(await original<object>()),
   getPassaportes: api.getPassaportes,
   upsertPassaporte: api.upsertPassaporte,
   uploadPassaporteImagem: api.uploadImagem,
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({ activeOrg: "11gt" }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({
      hasPerm: (r: string, p: string) => api.perms.has(`${r}:${p}`),
   }),
}));
vi.mock("@/hooks/queries/useFuncoes", () => ({
   useFuncoes: () => ({ principais: [], label: (f: string) => f }),
}));

import PassaportesPage from "@/app/(home)/inteligencia/passaportes/page";

import {
   comitarEAguardar,
   escritas,
   reiniciar,
} from "../helpers/navegacaoPendente";

window.matchMedia = vi.fn(() => ({
   matches: true,
   addEventListener: vi.fn(),
   removeEventListener: vi.fn(),
})) as never;

const dia = (n: number) => {
   const d = new Date();
   d.setDate(d.getDate() + n);
   return d.toLocaleDateString("sv");
};

const militar = (id: number, nome: string, passaporte: object | null) => ({
   trip_id: id,
   user_id: id,
   p_g: "cp",
   posto_ant: id,
   nome_guerra: nome,
   nome_completo: `${nome} de tal`,
   passaporte: passaporte && {
      status_passaporte: "disponivel",
      passaporte: `SB${id}`,
      ...passaporte,
   },
});

const LISTA = [
   militar(1, "ana", { validade_passaporte: dia(-5), validade_visa: dia(400) }),
   militar(2, "bia", { validade_passaporte: dia(400), validade_visa: dia(-5) }),
   militar(3, "caio", {
      validade_passaporte: dia(500),
      validade_visa: dia(-9),
      status_passaporte: "missao",
   }),
   militar(4, "davi", null),
];

beforeEach(() => {
   reiniciar();
   api.perms = new Set(["inteligencia.passaportes:update"]);
   api.getPassaportes.mockResolvedValue(LISTA);
   api.upsertPassaporte.mockReset().mockResolvedValue({ ok: true });
});
afterEach(cleanup);

const abrir = () => abrirCom("4 militares");
async function abrirCom(total: string) {
   render(
      <QueryClientProvider client={queryClientDoApp()}>
         <PassaportesPage />
      </QueryClientProvider>
   );
   await screen.findByText(total);
}
const nomes = () =>
   within(screen.getByRole("table"))
      .getAllByRole("button", { name: /^Detalhes de/ })
      .map((b) => b.getAttribute("aria-label")!.slice(12));
const contador = (nome: string) => screen.getByRole("button", { name: nome });

const clicar = (nome: string) =>
   act(async () => void fireEvent.click(contador(nome)));

it("cada contador lista exatamente os militares do seu documento", async () => {
   await abrir();
   await clicar("Passaporte: Vencido, 1");
   expect(nomes()).toEqual(["ana"]);
   screen.getByText("1 de 4 militares");

   await clicar("Visto: Vencido, 2");
   expect(nomes()).toEqual(["bia", "caio"]);
   expect(contador("Passaporte: Vencido, 1").getAttribute("aria-pressed")).toBe(
      "false"
   );

   await clicar("Remover filtro Visto vencido");
   expect(nomes()).toHaveLength(4);
   expect(escritas.at(-1)).toBe("/inteligencia/passaportes");
});

it("filtros da URL valem ao abrir, e o Limpar tira todos de uma vez", async () => {
   reiniciar("doc=visa&status=expired&caderno=missao&pg=cp");
   await abrirCom("1 de 4 militares");
   expect(nomes()).toEqual(["caio"]);
   expect(api.getPassaportes.mock.lastCall?.[0]).toEqual({ p_g: "cp" });
   await clicar("Limpar filtros");
   expect(nomes()).toHaveLength(4);
   expect(escritas).toEqual(["/inteligencia/passaportes"]);
   await comitarEAguardar();
   expect(api.getPassaportes.mock.lastCall?.[0]).toEqual({});
});

it("situação que a tela não conta é ignorada na URL", async () => {
   reiniciar("doc=visa&status=empty&caderno=xyz");
   await abrir();
   expect(nomes()).toHaveLength(4);
});

it("ordena por validade com os vazios sempre no fim e volta à ordem da API", async () => {
   await abrir();
   const validade = contador("Validade do visto");
   fireEvent.click(validade);
   expect(nomes()).toEqual(["caio", "bia", "ana", "davi"]);
   fireEvent.click(validade);
   expect(nomes()).toEqual(["ana", "bia", "caio", "davi"]);
   fireEvent.click(contador("Militar"));
   fireEvent.click(contador("Militar"));
   expect(nomes()).toEqual(["davi", "caio", "bia", "ana"]);
   fireEvent.click(contador("Militar"));
   expect(nomes()).toEqual(["ana", "bia", "caio", "davi"]);
});

async function janela(nome: string) {
   await abrir();
   fireEvent.click(
      within(screen.getByRole("table")).getByRole("button", {
         name: `Detalhes de ${nome}`,
      })
   );
   return within(await screen.findByRole("dialog"));
}
const secao = (j: Awaited<ReturnType<typeof janela>>, nome: string) =>
   within(j.getByRole("region", { name: nome }));

it("datas trocadas: o erro fica no campo e some ao corrigir a validade", async () => {
   const j = await janela("ana");
   const doc = secao(j, "Passaporte");
   const expedicao = doc.getByLabelText("Expedição");
   fireEvent.change(expedicao, { target: { value: dia(10) } });
   fireEvent.click(j.getByRole("button", { name: "Salvar" }));
   await waitFor(() =>
      expect(expedicao.getAttribute("aria-invalid")).toBe("true")
   );
   expect(api.upsertPassaporte).not.toHaveBeenCalled();

   fireEvent.change(doc.getByLabelText("Validade"), {
      target: { value: dia(20) },
   });
   await waitFor(() =>
      expect(expedicao.getAttribute("aria-invalid")).toBeNull()
   );
   doc.getByText("Crítico");

   fireEvent.click(j.getByRole("radio", { name: "Renovação" }));
   fireEvent.click(j.getByRole("button", { name: "Salvar" }));
   await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
   expect(api.upsertPassaporte).toHaveBeenCalledWith(1, {
      passaporte: "SB1",
      data_expedicao_passaporte: dia(10),
      validade_passaporte: dia(20),
      visa: null,
      data_expedicao_visa: null,
      validade_visa: dia(400),
      status_passaporte: "renovacao",
   });
});

it("sem permissão de cadastrar, a janela é só leitura", async () => {
   const j = await janela("davi");
   expect(j.queryByRole("button", { name: "Salvar" })).toBeNull();
   expect(j.queryByRole("button", { name: "Excluir" })).toBeNull();
   expect(
      (secao(j, "Visto").getByLabelText("Número") as HTMLInputElement).readOnly
   ).toBe(true);
   expect(j.getAllByText("Sem imagem")).toHaveLength(2);
});

it.each([
   ["create", ["Enviar imagem do visto"]],
   ["update", ["Trocar imagem do passaporte"]],
   ["delete", ["Remover imagem do passaporte"]],
])("imagem: %s libera só a sua ação", async (acao, esperado) => {
   api.perms = new Set([`inteligencia.passaportes.imagem:${acao}`]);
   api.getPassaportes.mockResolvedValue([
      militar(1, "ana", { passaporte_url: "/x.png", visa_url: null }),
      ...LISTA.slice(1),
   ]);
   const j = await janela("ana");
   expect(
      j
         .queryAllByRole("button", { name: /^(Enviar|Trocar|Remover) imagem/ })
         .map((b) => b.getAttribute("aria-label"))
   ).toEqual(esperado);
});

it("fim do envio da imagem não tira o foco de quem está digitando", async () => {
   api.perms.add("inteligencia.passaportes.imagem:create");
   let responder!: (v: unknown) => void;
   api.uploadImagem.mockReturnValue(new Promise((r) => (responder = r)));
   const j = await janela("ana");
   const doc = secao(j, "Passaporte");
   const enviar = doc.getByRole("button", { name: /^Enviar imagem/ });
   enviar.focus();
   fireEvent.change(doc.getByLabelText(/^Arquivo/), {
      target: { files: [new File(["x"], "a.png", { type: "image/png" })] },
   });
   await doc.findByText("Enviando…");
   const numero = doc.getByLabelText("Número");
   numero.focus();
   responder({ passaporte_url: "/n.png", visa_url: null });
   await doc.findByRole("img", { name: "Imagem do passaporte" });
   expect(document.activeElement).toBe(numero);
});
