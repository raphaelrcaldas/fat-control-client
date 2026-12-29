// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import {
   focusManager,
   QueryClient,
   QueryClientProvider,
} from "@tanstack/react-query";
import { ApiError } from "services/Api";

const m = vi.hoisted(() => ({ salvar: vi.fn(), consultar: vi.fn() }));

vi.mock("services/routes/cegep/comiss", async (original) => ({
   ...(await original<object>()),
   getComissAberto: m.consultar,
}));
vi.mock("@/hooks/queries", async () => ({
   useComissAberto: (
      await vi.importActual<typeof import("@/hooks/queries/useComiss")>(
         "@/hooks/queries/useComiss"
      )
   ).useComissAberto,
   useCreateComiss: () => ({ mutate: m.salvar, isPending: false }),
   useUpdateComiss: () => ({ mutate: m.salvar, isPending: false }),
   useUserSearch: (termo: string) => ({
      data: termo
         ? {
              items: [{ id: termo === "mar" ? 9 : 10, nome_guerra: termo }].map(
                 (u) => ({
                    ...u,
                    p_g: "cp",
                    nome_completo: `${termo} souza`,
                    unidade: "11gt",
                 })
              ),
           }
         : undefined,
      refetch: vi.fn(),
   }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/hooks/useVoltar", () => ({
   useVoltar: () => ({ voltar: vi.fn(), vaiParaHref: true }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));

import { ComissForm } from "@/app/(home)/cegep/comiss/components/ComissForm";
import type { ComissWithMiss } from "services/routes/cegep/comiss";

afterEach(() => {
   cleanup();
   vi.resetAllMocks();
   focusManager.setFocused(undefined);
});

const AQUI = { id: 149, data_ab: "2026-09-13" };
const FORA = { id: null, data_ab: null };

function montar(comiss?: ComissWithMiss) {
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   return render(
      <QueryClientProvider client={client}>
         <ComissForm comiss={comiss} onCancel={vi.fn()} />
      </QueryClientProvider>
   );
}

const campo = () => document.getElementById("militar") as HTMLInputElement;
const aviso = () => screen.getByRole("status");
const botao = () =>
   screen.getByRole<HTMLButtonElement>("button", { name: "Adicionar" });
const enviar = () =>
   fireEvent.submit(document.getElementById("comiss-form") as HTMLElement);

async function escolher(termo: string) {
   fireEvent.focus(campo());
   fireEvent.click(campo());
   fireEvent.input(campo(), {
      target: { value: termo },
      inputType: "insertText",
   });
   const opcao = await screen.findByRole("option", {
      name: new RegExp(`${termo} souza`, "i"),
   });
   await waitFor(() =>
      expect(opcao.getAttribute("aria-disabled")).not.toBe("true")
   );
   fireEvent.click(opcao);
}

/** Envio com o resto do formulário preenchido: só o aviso pode barrar. */
function preencher() {
   const valores = {
      dias_cumprir: "30",
      data_ab: "2026-03-01",
      qtd_aj_ab: "1",
      valor_aj_ab: "100",
      data_fc: "2026-04-01",
      qtd_aj_fc: "1",
      valor_aj_fc: "100",
      doc_prop: "P",
      doc_aut: "A",
   };
   for (const [id, value] of Object.entries(valores))
      fireEvent.change(document.getElementById(id) as HTMLElement, {
         target: { value },
      });
}

const esperaEnvio = () => new Promise((ok) => setTimeout(ok, 20));

const falha = () => new ApiError("x", null, 500);
const FALHOU = "Não foi possível verificar se há comissionamento aberto.";

function voltarAAba() {
   act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
   });
}

/** Próxima consulta presa, para responder na hora certa. */
function prender() {
   const preso = {} as {
      ok: (v: unknown) => void;
      erro: (e: Error) => void;
   };
   m.consultar.mockImplementationOnce(
      () => new Promise((ok, erro) => Object.assign(preso, { ok, erro }))
   );
   return preso;
}

const botaoTentar = () =>
   screen.findByRole("button", { name: /^Tentar novamente$/ });

describe("comissionamento aberto no cadastro", () => {
   it("aberto aqui: data, link em nova aba, botão e envio bloqueados", async () => {
      m.consultar.mockResolvedValue(AQUI);
      montar();
      preencher();
      await escolher("mar");
      await waitFor(() =>
         expect(aviso().textContent).toContain(
            "Já tem comissionamento aberto desde 13/09/26."
         )
      );
      const link = screen.getByRole("link", { name: /^Abrir comissionamento/ });
      expect(link.getAttribute("href")).toBe("/cegep/comiss/149");
      expect(link.getAttribute("target")).toBe("_blank");
      expect(campo().getAttribute("aria-invalid")).toBe("true");
      expect(campo().getAttribute("aria-describedby")).toBe("militar-aviso");
      expect(botao().disabled).toBe(true);
      for (const situacao of ["Aberto", "Fechado"]) {
         fireEvent.click(screen.getByRole("radio", { name: situacao }));
         expect(botao().disabled).toBe(true);
         enviar();
         await esperaEnvio();
      }
      expect(m.salvar).not.toHaveBeenCalled();
      expect(m.consultar.mock.calls[0][0]).toBe(9);
   });

   it("aberto em outra unidade: sem data nem link", async () => {
      m.consultar.mockResolvedValue(FORA);
      montar();
      await escolher("mar");
      await waitFor(() =>
         expect(aviso().textContent).toBe(
            "Já tem comissionamento aberto em outra unidade."
         )
      );
      expect(screen.queryByRole("link", { name: /Abrir/ })).toBeNull();
      expect(botao().disabled).toBe(true);
   });

   it("livre: nada, e o envio segue", async () => {
      m.consultar.mockResolvedValue(null);
      montar();
      preencher();
      await escolher("mar");
      await waitFor(() => expect(aviso().textContent).toBe(""));
      expect(campo().getAttribute("aria-invalid")).toBeNull();
      expect(campo().getAttribute("aria-describedby")).toBeNull();
      enviar();
      await waitFor(() => expect(m.salvar).toHaveBeenCalled());
   });

   it("consultando: avisa e não bloqueia", async () => {
      m.consultar.mockReturnValue(new Promise(() => {}));
      montar();
      preencher();
      await escolher("mar");
      expect(aviso().textContent).toBe("Verificando comissionamentos…");
      expect(botao().disabled).toBe(false);
      enviar();
      await waitFor(() => expect(m.salvar).toHaveBeenCalled());
   });

   it("trocar de militar libera e descarta a resposta atrasada do anterior", async () => {
      let responder: (v: unknown) => void;
      m.consultar.mockImplementation((id: number) =>
         id === 9
            ? new Promise((ok) => (responder = ok))
            : Promise.resolve(null)
      );
      montar();
      await escolher("mar");
      await escolher("ana");
      await waitFor(() => expect(aviso().textContent).toBe(""));
      responder(AQUI);
      await esperaEnvio();
      expect(aviso().textContent).toBe("");
      expect(botao().disabled).toBe(false);
   });

   it("de um bloqueado para um livre libera na hora; na volta, consulta de novo", async () => {
      m.consultar.mockImplementation((id: number) =>
         Promise.resolve(id === 9 ? AQUI : null)
      );
      montar();
      await escolher("mar");
      await waitFor(() => expect(botao().disabled).toBe(true));
      await escolher("ana");
      expect(botao().disabled).toBe(false);
      expect(aviso().textContent).not.toContain("Já tem");
      await esperaEnvio();
      await escolher("mar");
      await waitFor(() => expect(botao().disabled).toBe(true));
      expect(m.consultar).toHaveBeenCalledTimes(3);
   });

   it("falha não bloqueia, e a nova tentativa mantém o botão até responder", async () => {
      m.consultar.mockRejectedValueOnce(new ApiError("x", null, 500));
      montar();
      preencher();
      await escolher("mar");
      const tentar = await screen.findByRole("button", {
         name: "Tentar novamente",
      });
      expect(aviso().textContent).toContain(
         "Não foi possível verificar se há comissionamento aberto."
      );
      expect(botao().disabled).toBe(false);
      enviar();
      await waitFor(() => expect(m.salvar).toHaveBeenCalled());

      let responder: (v: unknown) => void;
      m.consultar.mockReturnValue(new Promise((ok) => (responder = ok)));
      tentar.focus();
      fireEvent.click(tentar);
      await waitFor(() =>
         expect(tentar.textContent).toBe("Tentando novamente…")
      );
      expect(document.activeElement).toBe(tentar);
      responder(null);
      await waitFor(() => expect(aviso().textContent).toBe(""));
      expect(document.activeElement).toBe(campo());
   });

   it.each([
      ["segue aberto: trava de novo", AQUI, true],
      ["resolvido: libera", null, false],
   ])(
      "aberto e releitura que falha libera; nova tentativa, %s",
      async (_, resposta, trava) => {
         m.consultar.mockResolvedValueOnce(AQUI);
         montar();
         await escolher("mar");
         await waitFor(() => expect(botao().disabled).toBe(true));

         const releitura = prender();
         voltarAAba();
         // Sem falha ainda: aviso e bloqueio ficam.
         await esperaEnvio();
         expect(aviso().textContent).toContain("Já tem");
         expect(botao().disabled).toBe(true);

         await act(async () => releitura.erro(falha()));
         const tentar = await botaoTentar();
         expect(aviso().textContent).toContain(FALHOU);
         expect(campo().getAttribute("aria-invalid")).toBeNull();
         expect(botao().disabled).toBe(false);

         const nova = prender();
         fireEvent.click(tentar);
         await waitFor(() =>
            expect(tentar.textContent).toBe("Tentando novamente…")
         );
         expect(botao().disabled).toBe(false);
         await act(async () => nova.ok(resposta));
         await waitFor(() => expect(aviso().textContent).not.toContain(FALHOU));
         expect(botao().disabled).toBe(trava);
         expect(aviso().textContent?.includes("Já tem")).toBe(trava);
      }
   );

   it("livre e releitura que falha avisa", async () => {
      m.consultar.mockResolvedValueOnce(null);
      montar();
      await escolher("mar");
      await waitFor(() => expect(aviso().textContent).toBe(""));
      m.consultar.mockRejectedValueOnce(falha());
      voltarAAba();
      await botaoTentar();
      expect(aviso().textContent).toContain(FALHOU);
      expect(botao().disabled).toBe(false);
   });

   it("quem seguiu para outro campo na espera fica onde está", async () => {
      m.consultar.mockRejectedValueOnce(falha());
      montar();
      await escolher("mar");
      const tentar = await botaoTentar();
      const nova = prender();
      tentar.focus();
      fireEvent.click(tentar);
      const doc = document.getElementById("doc_prop") as HTMLInputElement;
      doc.focus();
      fireEvent.change(doc, { target: { value: "OF-1" } });
      await act(async () => nova.ok(null));
      await waitFor(() => expect(aviso().textContent).toBe(""));
      expect(document.activeElement).toBe(doc);
      expect(doc.value).toBe("OF-1");
   });

   it("nova tentativa que falha outra vez mantém o foco no botão", async () => {
      m.consultar.mockRejectedValueOnce(falha());
      montar();
      await escolher("mar");
      const tentar = await botaoTentar();
      m.consultar.mockRejectedValueOnce(falha());
      tentar.focus();
      fireEvent.click(tentar);
      await waitFor(() => expect(m.consultar).toHaveBeenCalledTimes(2));
      await act(esperaEnvio);
      expect(tentar.textContent).toBe("Tentar novamente");
      expect(document.activeElement).toBe(tentar);
   });

   it("POST recusado relê o aberto", async () => {
      m.consultar.mockResolvedValueOnce(null).mockResolvedValue(AQUI);
      montar();
      preencher();
      await escolher("mar");
      await waitFor(() => expect(aviso().textContent).toBe(""));
      enviar();
      await waitFor(() => expect(m.salvar).toHaveBeenCalled());
      act(() => m.salvar.mock.calls[0][1].onError(new ApiError("recusado")));
      await waitFor(() => expect(botao().disabled).toBe(true));
   });

   it("edição não consulta", async () => {
      montar({
         id: 1,
         user_id: 7,
         user: { id: 7, p_g: "2s", nome_guerra: "kelly" },
         status: "aberto",
         doc_prop: "P",
         doc_aut: "A",
         missoes: [],
      } as unknown as ComissWithMiss);
      await esperaEnvio();
      expect(m.consultar).not.toHaveBeenCalled();
   });
});
