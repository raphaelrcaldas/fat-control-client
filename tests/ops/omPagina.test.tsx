// @vitest-environment jsdom

// Página da Ordem de Missão renderizada: consulta, edição, erros, tripulação,
// permissões e o que vai para a API.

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

const mocks = vi.hoisted(() => ({
   push: vi.fn(),
   replace: vi.fn(),
   createOrdem: vi.fn(),
   updateOrdem: vi.fn(),
   getTrips: vi.fn(),
   docx: vi.fn(),
   lanche: vi.fn(),
   ordem: null as unknown,
   perms: [] as string[],
}));

vi.mock("next/navigation", () => ({
   useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
   useParams: () => ({ id: "10" }),
}));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({
      activeOrg: "11gt",
      orgs: [],
      roles: ["perfil_teste"],
      perms: mocks.perms.map((p) => {
         const corte = p.lastIndexOf(".");
         return { resource: p.slice(0, corte), name: p.slice(corte + 1) };
      }),
   }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("services/routes/trips", async (original) => ({
   ...(await original<object>()),
   getTrips: mocks.getTrips,
}));
const funcoes = vi.hoisted(() => {
   const lista = [
      { cod: "pil", nome_curto: "Piloto", cor: "blue" },
      { cod: "mc", nome_curto: "Mecânico", cor: "amber" },
   ];
   return {
      funcoes: lista,
      principais: lista,
      byCod: Object.fromEntries(lista.map((f) => [f.cod, f])),
      labelShort: (c: string) => (c === "pil" ? "Piloto" : "Mecânico"),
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
   useCreateOrdem: () => ({ mutateAsync: mocks.createOrdem }),
   useUpdateOrdem: () => ({ mutateAsync: mocks.updateOrdem }),
   useFuncoes: () => funcoes,
   useEtiquetas: () => ({
      data: [],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
   }),
}));
vi.mock("@/hooks/queries/useAeronaves", () => ({
   useAllAeronaves: () => ({
      data: [{ matricula: "2850" }, { matricula: "2851" }],
      isLoading: false,
      isError: false,
   }),
}));
vi.mock(
   "@/app/(home)/ops/om/components/OrdemDetail/hooks/useOrdemExports",
   () => ({
      useOrdemExports: () => ({
         isExporting: false,
         isGeneratingLanche: false,
         handleExportDocx: mocks.docx,
         handlePedidoLanche: mocks.lanche,
      }),
   })
);
// Peças da parte 3: fora do que se testa aqui
vi.mock("@/app/(home)/ops/om/components/OrdemDetail/EtapaModal", () => ({
   EtapaModal: () => null,
}));
vi.mock(
   "@/app/(home)/ops/om/components/OrdemDetail/OrdemEspecialModal",
   () => ({ OrdemEspecialModal: () => null })
);
vi.mock("@/app/(home)/ops/om/components/LabelManager", () => ({
   LabelManager: () => null,
}));
vi.mock("@/app/(home)/ops/om/components/OrdemDetail/OrdemHistorico", () => ({
   OrdemHistorico: () => null,
}));

import DetalhePage from "@/app/(home)/ops/om/[id]/page";
import NovaPage from "@/app/(home)/ops/om/nova/page";
import ClonarPage from "@/app/(home)/ops/om/[id]/clonar/page";

const TODAS = [
   "ops.ordem_missao.view",
   "ops.ordem_missao.create",
   "ops.ordem_missao.update",
   "ops.ordem_missao.status.update",
];

const tripulante = (id: number, trig: string, nome: string) => ({
   id,
   trig,
   user: { p_g: "cp", nome_guerra: nome, id_fab: null, antiguidade: 1 },
});

const etapa = {
   id: 1,
   ordem_id: 10,
   dt_dep: "2026-09-10T10:00:00",
   origem: "SBGL",
   dest: "SBBR",
   dt_arr: "2026-09-10T11:00:00",
   alternativa: "SBSP",
   tvoo_alt: 30,
   qtd_comb: 10,
   esf_aer: "SESQAE",
   tvoo_etp: 60,
};

const makeOrdem = (extra: Partial<OrdemMissaoOut> = {}) =>
   ({
      id: 10,
      numero: "198",
      matricula_anv: "2850",
      tipo: "BUSCA",
      projeto: "KC-390",
      status: "aprovada",
      campos_especiais: [],
      doc_ref: null,
      data_saida: "2026-09-10",
      esf_aer: 60,
      etapas: [etapa],
      tripulacao: [
         { funcao: "pil", tripulante: tripulante(1, "AAA", "alfa") },
         { funcao: "mc", tripulante: tripulante(2, "MMM", "mike") },
      ],
      etiquetas: [],
      ...extra,
   }) as OrdemMissaoOut;

const payload = {
   numero: "198",
   doc_ref: "",
   matricula_anv: "2850",
   projeto: "KC-390",
   tipo: "BUSCA",
   status: "aprovada",
   esf_aer: 60,
   etapas: [
      {
         dt_dep: etapa.dt_dep,
         origem: "SBGL",
         dt_arr: etapa.dt_arr,
         dest: "SBBR",
         alternativa: "SBSP",
         tvoo_alt: 30,
         qtd_comb: 10,
         esf_aer: "SESQAE",
      },
   ],
   tripulacao: { pil: [1], mc: [2] },
   campos_especiais: [],
   etiquetas_ids: [],
};

function montar(Pagina: () => React.ReactNode = DetalhePage) {
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   const tela = () => (
      <QueryClientProvider client={client}>
         <Pagina />
      </QueryClientProvider>
   );
   const r = render(tela());
   return { ...r, atualizar: () => r.rerender(tela()) };
}

const botao = (name: string | RegExp) => screen.queryByRole("button", { name });
const campo = (name: RegExp) => screen.queryByLabelText(name);
const invalido = (el: Element | null) => el?.getAttribute("aria-invalid");
const digitar = (el: Element, value: string) =>
   fireEvent.input(el, { target: { value }, inputType: "insertText" });
const cheio = (el: Element) => el.className.includes("bg-primary ");

beforeEach(() => {
   mocks.perms = TODAS;
   mocks.ordem = makeOrdem();
   mocks.createOrdem.mockResolvedValue({ id: 99 });
   // A API devolve a OM inteira, já com o que foi gravado
   mocks.updateOrdem.mockImplementation(async ({ data }) => ({
      ...(mocks.ordem as OrdemMissaoOut),
      status: data.status,
      doc_ref: data.doc_ref ?? null,
   }));
   Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
   cleanup();
   vi.clearAllMocks();
});

describe("consulta", () => {
   it("mostra texto em lista de definição, sem campo nem asterisco", () => {
      const { container } = montar();
      expect(container.querySelector("#ordem-form input")).toBeNull();
      expect(container.querySelector("#ordem-form select")).toBeNull();
      const termos = [...container.querySelectorAll("dt")].map((d) => [
         d.textContent,
         d.nextElementSibling!.textContent,
      ]);
      expect(termos).toEqual([
         ["Nº OM", "198"],
         ["Documento Referência", "—"],
         ["Descrição da Missão", "BUSCA"],
         ["Aeronave", "2850"],
         ["Esf. Aéreo", "01:00"],
      ]);
      expect(screen.getByText("Piloto").textContent).toBe("Piloto");
   });

   it("exporta documento e lanche na linha do título", () => {
      montar();
      const linha = screen.getByRole("heading", {
         name: "Informações",
      }).parentElement!;
      fireEvent.click(within(linha).getByRole("button", { name: "Documento" }));
      fireEvent.click(
         within(linha).getByRole("button", { name: "Pedido de Lanche" })
      );
      expect(mocks.docx).toHaveBeenCalledOnce();
      expect(mocks.lanche).toHaveBeenCalledOnce();
   });

   it("rascunho não exporta; sem create não há lanche", () => {
      mocks.perms = ["ops.ordem_missao.view"];
      mocks.ordem = makeOrdem({ status: "rascunho" });
      montar();
      expect(botao("Documento")).toBeNull();
      cleanup();
      mocks.ordem = makeOrdem();
      montar();
      expect(botao("Documento")).not.toBeNull();
      expect(botao("Pedido de Lanche")).toBeNull();
   });

   it("cancelada não edita nem cancela", () => {
      mocks.ordem = makeOrdem({ status: "cancelada" });
      montar();
      expect(botao("Editar")).toBeNull();
      expect(botao("Cancelar OM")).toBeNull();
      expect(botao("Documento")).not.toBeNull();
   });

   it("sem update não há ação; sem status.update não há aprovar nem cancelar", () => {
      mocks.perms = ["ops.ordem_missao.view"];
      montar();
      expect(botao("Editar")).toBeNull();
      expect(botao("Cancelar OM")).toBeNull();
      cleanup();
      mocks.perms = ["ops.ordem_missao.view", "ops.ordem_missao.update"];
      montar();
      expect(botao("Editar")).not.toBeNull();
      expect(botao("Cancelar OM")).toBeNull();
   });

   it("cancelar a OM envia só o status", async () => {
      montar();
      const cancelar = botao("Cancelar OM")!;
      expect(cancelar.className).toContain("text-red-700");
      expect(cheio(cancelar)).toBe(false);
      fireEvent.click(cancelar);
      fireEvent.click(await screen.findByText("Sim, cancelar OM"));
      await waitFor(() =>
         expect(mocks.updateOrdem).toHaveBeenCalledWith({
            id: 10,
            data: { status: "cancelada" },
         })
      );
   });
});

describe("edição", () => {
   const editar = () => fireEvent.click(botao("Editar")!);

   it("liga os rótulos aos campos e destaca o Salvar na ordem aprovada", () => {
      montar();
      botao("Editar")!.focus();
      editar();
      for (const rotulo of [
         /Número da Ordem/,
         /Documento Referência/,
         /Descrição da Missão/,
         /Aeronave/,
         /Esf\. Aéreo/,
      ])
         expect(campo(rotulo)).not.toBeNull();
      expect(cheio(botao("Salvar")!)).toBe(true);
      expect(botao("Aprovar OM")).toBeNull();
      expect(botao("Documento")).toBeNull();
   });

   it("salva com o mesmo payload", async () => {
      montar();
      editar();
      digitar(campo(/Documento Referência/)!, "fiex-1");
      fireEvent.click(botao("Salvar")!);
      await waitFor(() =>
         expect(mocks.updateOrdem).toHaveBeenCalledWith({
            id: 10,
            data: { ...payload, doc_ref: "FIEX-1" },
         })
      );
   });

   it("descartar pelo modal volta à consulta sem largar o foco no body", async () => {
      montar();
      editar();
      digitar(campo(/Documento Referência/)!, "x");
      const descartar = botao("Descartar alterações")!;
      descartar.focus();
      fireEvent.click(descartar);
      fireEvent.click(await screen.findByText("Sim, descartar"));
      await waitFor(() => expect(campo(/Documento Referência/)).toBeNull());
      // No conteúdo, e não no "Documento": um Enter baixaria o arquivo
      await waitFor(() =>
         expect(
            (document.activeElement as HTMLElement).contains(botao("Documento"))
         ).toBe(true)
      );
      expect(document.activeElement).not.toBe(document.body);
      expect(document.activeElement).not.toBe(botao("Documento"));
   });

   it("sair com alteração pergunta; depois de salvar, não", async () => {
      const sair = () =>
         !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
      montar();
      editar();
      expect(sair()).toBe(false);
      digitar(campo(/Documento Referência/)!, "x");
      expect(sair()).toBe(true);
      fireEvent.click(botao("Salvar")!);
      await waitFor(() => expect(mocks.updateOrdem).toHaveBeenCalled());
      await waitFor(() => expect(sair()).toBe(false));
   });

   it("Cancelar sem alteração não larga o foco no body", async () => {
      montar();
      editar();
      const cancelar = botao("Cancelar")!;
      cancelar.focus();
      fireEvent.click(cancelar);
      await waitFor(() =>
         expect(document.activeElement).not.toBe(document.body)
      );
   });

   it("avisa quando outro usuário altera a OM e recarrega", () => {
      const { atualizar } = montar();
      editar();
      digitar(campo(/Documento Referência/)!, "meu");
      mocks.ordem = makeOrdem({ tipo: "OUTRA" });
      atualizar();
      expect(screen.getByRole("alert").textContent).toContain(
         "alterada por outro usuário"
      );
      fireEvent.click(botao("Recarregar")!);
      expect(screen.queryByRole("alert")).toBeNull();
      expect(screen.getByText("OUTRA")).toBeTruthy();
   });

   it("erro da API aparece acentuado e com foco", async () => {
      mocks.updateOrdem.mockRejectedValue(new Error("Falhou"));
      montar();
      editar();
      digitar(campo(/Documento Referência/)!, "x");
      fireEvent.click(botao("Salvar")!);
      await screen.findByText("Erro ao processar a operação");
      await waitFor(() =>
         expect(document.activeElement!.getAttribute("role")).toBe("alert")
      );
   });
});

describe("obrigatórios só depois de tentar", () => {
   const aeronave = () => campo(/Aeronave/);
   const descricao = () => campo(/Descrição da Missão/);
   const cartao = (funcao: string) =>
      screen.getByText(funcao).closest("[data-funcao]")!;

   it("ficam neutros, marcam ao tentar aprovar e somem ao corrigir", () => {
      montar(NovaPage);
      expect(invalido(descricao())).toBeNull();
      expect(cartao("Piloto").className).not.toContain("border-red-300");
      expect(cheio(botao("Aprovar OM")!)).toBe(true);
      expect(cheio(botao("Salvar")!)).toBe(false);

      fireEvent.click(botao("Aprovar OM")!);
      expect(invalido(descricao())).toBe("true");
      expect(invalido(aeronave())).toBe("true");
      expect(cartao("Piloto").className).toContain("border-red-300");
      expect(screen.getByRole("alert").textContent).toContain(
         "Corrija os seguintes campos obrigatórios:"
      );

      digitar(descricao()!, "voo");
      expect(invalido(descricao())).toBeNull();
      expect(invalido(aeronave())).toBe("true");
   });

   it("rascunho incompleto salva sem nada vermelho", async () => {
      montar(NovaPage);
      digitar(campo(/Documento Referência/)!, "x");
      fireEvent.change(aeronave()!, { target: { value: "2850" } });
      fireEvent.click(botao("Salvar")!);
      await waitFor(() => expect(mocks.createOrdem).toHaveBeenCalled());
      expect(invalido(descricao())).toBeNull();
      expect(invalido(aeronave())).toBeNull();
      expect(mocks.createOrdem.mock.calls[0][0]).toEqual({
         numero: undefined,
         doc_ref: "X",
         matricula_anv: "2850",
         projeto: "KC-390",
         tipo: "",
         status: "rascunho",
         esf_aer: 0,
         etapas: [],
         tripulacao: { pil: [], mc: [] },
         campos_especiais: [],
         etiquetas_ids: [],
      });
   });

   it("rascunho sem aeronave é recusado e só ela fica vermelha", () => {
      montar(NovaPage);
      digitar(campo(/Documento Referência/)!, "x");
      fireEvent.click(botao("Salvar")!);
      expect(screen.getByRole("alert").textContent).toContain(
         "Aeronave é obrigatória"
      );
      expect(invalido(aeronave())).toBe("true");
      expect(invalido(descricao())).toBeNull();
      expect(cartao("Piloto").className).not.toContain("border-red-300");
      expect(mocks.createOrdem).not.toHaveBeenCalled();
   });

   it("OM aprovada não é salva sem o número", () => {
      montar();
      fireEvent.click(botao("Editar")!);
      const numero = () => campo(/Número da Ordem/)!;
      digitar(numero(), "");
      fireEvent.click(botao("Salvar")!);
      expect(screen.getByRole("alert").textContent).toContain(
         "Número da OM é obrigatório"
      );
      expect(invalido(numero())).toBe("true");
      expect(invalido(descricao())).toBeNull();
      expect(mocks.updateOrdem).not.toHaveBeenCalled();
   });

   it("OM aprovada gravada como AUTO também exige o número", () => {
      mocks.ordem = { ...(mocks.ordem as object), numero: "auto" };
      montar();
      fireEvent.click(botao("Editar")!);
      digitar(campo(/Documento Referência/)!, "x");
      fireEvent.click(botao("Salvar")!);
      expect(invalido(campo(/Número da Ordem/)!)).toBe("true");
      expect(mocks.updateOrdem).not.toHaveBeenCalled();
   });

   it("salvar OM aprovada usa a validação completa", () => {
      montar();
      fireEvent.click(botao("Editar")!);
      digitar(descricao()!, "");
      fireEvent.click(botao("Salvar")!);
      expect(screen.getByRole("alert").textContent).toContain(
         "Descrição da missão é obrigatória"
      );
      expect(invalido(descricao())).toBe("true");
      expect(mocks.updateOrdem).not.toHaveBeenCalled();
   });

   it("Enter no esforço aéreo salva o que foi digitado", async () => {
      montar();
      fireEvent.click(botao("Editar")!);
      const esforco = campo(/Esf\. Aéreo/) as HTMLInputElement;
      fireEvent.focus(esforco);
      digitar(esforco, "230");
      fireEvent.keyDown(esforco, { key: "Enter" });
      fireEvent.submit(esforco.form!);
      await waitFor(() =>
         expect(mocks.updateOrdem).toHaveBeenCalledWith({
            id: 10,
            data: { ...payload, esf_aer: 150 },
         })
      );
   });

   it.each([
      ["3", "03:00"],
      ["12", "12:00"],
      ["335", "03:35"],
      ["0335", "03:35"],
      ["1230", "12:30"],
      ["3:35", "03:35"],
      ["1275", "12:59"],
      ["", "00:00"],
   ])("esforço aéreo %j vira %s ao sair do campo", (digitado, esperado) => {
      montar(NovaPage);
      const esforco = campo(/Esf\. Aéreo/) as HTMLInputElement;
      fireEvent.focus(esforco);
      digitar(esforco, digitado);
      // Sem reformatar durante a digitação
      expect(esforco.value).toBe(digitado);
      fireEvent.blur(esforco);
      expect(esforco.value).toBe(esperado);
   });

   it("rascunho recusado pela etapa não cobra os outros campos", () => {
      mocks.ordem = makeOrdem({
         tipo: "",
         status: "rascunho",
         etapas: [{ ...etapa, dest: "" }],
      });
      montar();
      digitar(campo(/Documento Referência/)!, "x");
      fireEvent.click(botao("Salvar")!);
      expect(screen.getByRole("alert").textContent).toContain("Etapa 1");
      expect(invalido(descricao())).toBeNull();
   });

   it("ordem nova do servidor tira a lista de erros e o vermelho", () => {
      mocks.ordem = makeOrdem({ tipo: "", status: "rascunho" });
      const { atualizar } = montar();
      fireEvent.click(botao("Aprovar OM")!);
      expect(screen.getByRole("alert")).toBeTruthy();
      mocks.ordem = makeOrdem({ tipo: "", status: "rascunho", doc_ref: "Y" });
      atualizar();
      expect(screen.queryByRole("alert")).toBeNull();
      expect(invalido(descricao())).toBeNull();
   });

   it("descartar limpa o vermelho", async () => {
      mocks.ordem = makeOrdem({ tipo: "", status: "rascunho" });
      montar();
      fireEvent.click(botao("Aprovar OM")!);
      expect(invalido(descricao())).toBe("true");
      digitar(campo(/Documento Referência/)!, "x");
      fireEvent.click(botao("Descartar alterações")!);
      fireEvent.click(await screen.findByText("Sim, descartar"));
      await waitFor(() => expect(botao("Editar")).not.toBeNull());
      fireEvent.click(botao("Editar")!);
      expect(invalido(descricao())).toBeNull();
   });

   it("esforço abaixo do mínimo é imediato", () => {
      mocks.ordem = makeOrdem({ status: "rascunho", esf_aer: 10 });
      montar();
      expect(invalido(campo(/Esf\. Aéreo/))).toBe("true");
      expect(screen.getByText(/Mínimo: 01:00/)).toBeTruthy();
   });

   it("aprovar rascunho envia o payload aprovado", async () => {
      mocks.ordem = makeOrdem({ status: "rascunho" });
      montar();
      fireEvent.click(botao("Aprovar OM")!);
      fireEvent.click(await screen.findByText("Sim, aprovar OM"));
      await waitFor(() =>
         expect(mocks.updateOrdem).toHaveBeenCalledWith({
            id: 10,
            data: payload,
         })
      );
   });
});

describe("tripulação", () => {
   const adicionar = () =>
      botao("Adicionar tripulante como Piloto") as HTMLButtonElement;

   beforeEach(() => {
      mocks.ordem = makeOrdem({ status: "rascunho" });
      mocks.getTrips.mockResolvedValue({
         items: [tripulante(2, "MMM", "mike"), tripulante(3, "BBB", "bravo")],
      });
   });

   it("busca pela função, trava quem já está e o Enter não envia", async () => {
      montar();
      fireEvent.click(adicionar());
      const busca = screen.getByRole("combobox", { name: /identidade/ });
      expect(document.activeElement).toBe(busca);
      await screen.findByText("Trigrama, nome ou identidade (mín. 2 letras)");
      digitar(busca, "b");
      expect(mocks.getTrips).not.toHaveBeenCalled();
      digitar(busca, "br");
      const [livre, jaEsta] = await screen.findAllByRole("option");
      expect(mocks.getTrips.mock.calls[0][0]).toEqual({
         func: ["pil"],
         search: "br",
      });
      expect(livre.textContent).toContain("BBB");
      expect(jaEsta.textContent).toContain("Adicionado");
      expect(jaEsta.getAttribute("aria-disabled")).toBe("true");

      expect(fireEvent.keyDown(busca, { key: "Enter" })).toBe(false);
      await waitFor(() => expect(botao("Remover bravo")).not.toBeNull());
      await waitFor(() => expect(document.activeElement).toBe(adicionar()));
      expect(campo(/identidade/)).toBeNull();
      expect(mocks.updateOrdem).not.toHaveBeenCalled();
   });

   it("Esc fecha só a busca e devolve o foco", async () => {
      montar();
      fireEvent.click(adicionar());
      fireEvent.keyDown(screen.getByRole("combobox", { name: /identidade/ }), {
         key: "Escape",
      });
      await waitFor(() => expect(document.activeElement).toBe(adicionar()));
      expect(botao("Salvar")).not.toBeNull();
   });

   it("remover um chip leva o foco ao Adicionar da função", () => {
      montar();
      const remover = botao("Remover alfa")!;
      remover.focus();
      fireEvent.click(remover);
      expect(botao("Remover alfa")).toBeNull();
      expect(document.activeElement).toBe(adicionar());
   });
});

describe("salvar continua na tela", () => {
   it("OM aprovada volta à consulta com o dado gravado, sem sair nem avisar", async () => {
      montar();
      fireEvent.click(botao("Editar")!);
      digitar(campo(/Documento Referência/)!, "OFÍCIO 7");
      fireEvent.click(botao("Salvar")!);
      await waitFor(() => expect(botao("Editar")).toBeTruthy());
      expect(screen.getByText("OFÍCIO 7")).toBeTruthy();
      expect(screen.queryByText(/alterada por outro usuário/)).toBeNull();
      expect(mocks.push).not.toHaveBeenCalled();
      expect(mocks.replace).not.toHaveBeenCalled();
      await waitFor(() =>
         expect(document.activeElement).not.toBe(document.body)
      );
   });

   it("rascunho segue em edição, sem alteração pendente", async () => {
      mocks.ordem = makeOrdem({ status: "rascunho" });
      montar();
      digitar(campo(/Documento Referência/)!, "OFÍCIO 7");
      fireEvent.click(botao("Salvar")!);
      await waitFor(() => expect(botao("Descartar alterações")).toBeNull());
      expect((campo(/Documento Referência/) as HTMLInputElement).value).toBe(
         "OFÍCIO 7"
      );
      expect((botao("Salvar") as HTMLButtonElement).disabled).toBe(true);
   });

   it("a criada abre na própria tela", async () => {
      montar(ClonarPage);
      fireEvent.click(botao("Salvar")!);
      await waitFor(() =>
         expect(mocks.replace).toHaveBeenCalledWith("/ops/om/99")
      );
      expect(mocks.push).not.toHaveBeenCalled();
      // Enquanto a outra tela não abre, um segundo clique não cria outra
      const salvando = botao(/Salvando/)!;
      expect(salvando.getAttribute("aria-disabled")).toBe("true");
      fireEvent.click(salvando);
      expect(mocks.createOrdem).toHaveBeenCalledTimes(1);
   });

   it("o formulário trava durante o envio e volta se ele falhar", async () => {
      mocks.ordem = makeOrdem({ status: "rascunho" });
      let falhar!: (e: Error) => void;
      mocks.updateOrdem.mockReturnValue(
         new Promise((_, rejeitar) => (falhar = rejeitar))
      );
      montar();
      digitar(campo(/Documento Referência/)!, "OFÍCIO 7");
      const form = document.getElementById("ordem-form")!;
      fireEvent.click(botao("Salvar")!);
      await waitFor(() => expect(form.hasAttribute("inert")).toBe(true));
      falhar(new Error("fora do ar"));
      await waitFor(() => expect(form.hasAttribute("inert")).toBe(false));
      expect((campo(/Documento Referência/) as HTMLInputElement).value).toBe(
         "OFÍCIO 7"
      );
   });
});

describe("clone", () => {
   it("sem Aprovar, o Salvar é o destaque e cria o rascunho", async () => {
      montar(ClonarPage);
      expect(botao("Aprovar OM")).toBeNull();
      expect(cheio(botao("Salvar")!)).toBe(true);
      // A API gera outro número na aprovação
      expect(
         (screen.getByLabelText(/Número da Ordem/) as HTMLInputElement).value
      ).toBe("");
      fireEvent.click(botao("Salvar")!);
      await waitFor(() =>
         expect(mocks.createOrdem).toHaveBeenCalledWith({
            ...payload,
            numero: "auto",
            status: "rascunho",
         })
      );
   });

   it("sem create a rota é negada", () => {
      mocks.perms = ["ops.ordem_missao.view"];
      montar(ClonarPage);
      expect(botao("Salvar")).toBeNull();
   });
});
