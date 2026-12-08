// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import type { TripCartoesOut } from "services/routes/instrucao/cartoes";

const mocks = vi.hoisted(() => ({
   upsert: vi.fn(),
   remove: vi.fn(),
   push: vi.fn(),
   hasPerm: vi.fn((_resource?: string, _perm?: string) => true),
   pending: false,
}));

vi.mock("@/hooks/queries", () => ({
   useUpsertCartao: () => ({
      mutateAsync: mocks.upsert,
      isPending: mocks.pending,
   }),
   useDeleteCartao: () => ({ mutateAsync: mocks.remove, isPending: false }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: mocks.push }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: mocks.hasPerm }),
   PermBased: ({
      children,
      resource,
      requiredPerm,
   }: {
      children: React.ReactNode;
      resource: string;
      requiredPerm: string;
   }) => (mocks.hasPerm(resource, requiredPerm) ? children : null),
}));

import { ApiError } from "services/Api";
import EditCartoesModal from "@/app/(home)/instrucao/cartoes/components/EditCartoesModal";

function piloto(cartao: Partial<TripCartoesOut["cartao"]> | null) {
   return {
      trip_id: 7,
      user_id: 3,
      p_g: "1t",
      nome_guerra: "fulano",
      nome_completo: "fulano de tal",
      saram: "1234567",
      cartao:
         cartao === null
            ? null
            : {
                 id: 1,
                 user_id: 3,
                 ptai_validade: "2027-01-10",
                 tai_s_validade: null,
                 tai_s1_validade: null,
                 cvi_validade: null,
                 hab_espanhol: null,
                 val_espanhol: null,
                 hab_ingles: null,
                 val_ingles: null,
                 ...cartao,
              },
   } as TripCartoesOut;
}

function abrir(item = piloto({})) {
   const onClose = vi.fn();
   render(<EditCartoesModal show onClose={onClose} item={item} />);
   return { onClose };
}

const salvar = () => screen.getByRole("button", { name: /Salvar/ });
const escolherNivel = (lang: string, valor: string) =>
   fireEvent.change(screen.getByLabelText(`Nível de ${lang}`), {
      target: { value: valor },
   });

beforeEach(() => {
   mocks.pending = false;
   mocks.hasPerm.mockImplementation(() => true);
   mocks.upsert.mockResolvedValue(undefined);
});

afterEach(() => {
   cleanup();
   vi.clearAllMocks();
   vi.useRealTimers();
});

describe("modal de cartão de instrução", () => {
   it("Salvar começa desabilitado e habilita ao mudar uma data", () => {
      abrir();
      expect(salvar()).toHaveProperty("disabled", true);
      const tai = screen.getByLabelText("TAI S1");
      fireEvent.change(tai, { target: { value: "2027-05-01" } });
      expect(salvar()).toHaveProperty("disabled", false);
      // Desfazer a edição volta ao estado inicial: nada a salvar.
      fireEvent.change(tai, { target: { value: "" } });
      expect(salvar()).toHaveProperty("disabled", true);
   });

   it("validade de inglês sem nível: não chama mutateAsync e o select fica aria-invalid com foco", async () => {
      abrir();
      fireEvent.change(screen.getByLabelText("Validade de Inglês"), {
         target: { value: "2027-06-01" },
      });
      await act(async () => {
         fireEvent.click(salvar());
      });
      expect(mocks.upsert).not.toHaveBeenCalled();
      const nivel = screen.getByLabelText("Nível de Inglês");
      expect(nivel.tagName).toBe("SELECT");
      expect(nivel.getAttribute("aria-invalid")).toBe("true");
      const erroId = nivel.getAttribute("aria-describedby");
      expect(erroId).toBeTruthy();
      expect(document.getElementById(erroId!)?.textContent).toMatch(
         /Informe o nível/
      );
      expect(document.activeElement).toBe(nivel);
      expect(mocks.push).toHaveBeenCalledWith(
         expect.objectContaining({ type: "error" })
      );
   });

   it("sem permissão de update: inputs disabled e só o botão Fechar", () => {
      mocks.hasPerm.mockImplementation(() => false);
      abrir();
      expect(screen.getByRole("heading", { name: "Cartão de instrução" }));
      // Só as 6 datas: no modo leitura o nível vira texto estático.
      const campos = document.body.querySelectorAll("input, select");
      expect(campos.length).toBe(6);
      campos.forEach((c) =>
         expect((c as HTMLInputElement).disabled).toBe(true)
      );
      expect(screen.getByRole("button", { name: "Fechar" }));
      expect(screen.queryByRole("button", { name: /Salvar/ })).toBeNull();
      expect(screen.queryByRole("button", { name: "Cancelar" })).toBeNull();
      expect(screen.queryByRole("button", { name: /Remover/ })).toBeNull();
      expect(screen.queryByRole("button", { name: /Limpar/ })).toBeNull();
   });

   it("sem cartão e sem permissão de create: estado vazio no lugar do formulário", () => {
      mocks.hasPerm.mockImplementation(() => false);
      abrir(piloto(null));
      expect(screen.getByText("Nenhum cartão de instrução cadastrado"));
      expect(document.body.querySelectorAll("input, select").length).toBe(0);
   });

   it('data passada mostra "Vencida há"', () => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date(2027, 0, 22, 12));
      abrir();
      const ptai = screen.getByLabelText("PTAI");
      const dica = screen.getByText("Vencida há 12d");
      expect(ptai.getAttribute("aria-describedby")?.split(" ")).toContain(
         dica.closest("[id]")?.id
      );
      // Ao vivo: mudar a data troca a dica sem salvar.
      fireEvent.change(ptai, { target: { value: "2027-02-01" } });
      expect(screen.getByText("Vence em 10d"));
      expect(screen.getAllByText("Sem data").length).toBeGreaterThan(0);
   });

   it("salvar envia null nos campos vazios e chama onClose", async () => {
      const { onClose } = abrir();
      fireEvent.change(screen.getByLabelText("CVI"), {
         target: { value: "2027-08-15" },
      });
      escolherNivel("Espanhol", "B2");
      await act(async () => {
         fireEvent.click(salvar());
      });
      expect(mocks.upsert).toHaveBeenCalledWith({
         trip_id: 7,
         data: {
            ptai_validade: "2027-01-10",
            tai_s_validade: null,
            tai_s1_validade: null,
            cvi_validade: "2027-08-15",
            hab_espanhol: "B2",
            val_espanhol: null,
            hab_ingles: null,
            val_ingles: null,
         },
      });
      await waitFor(() => expect(onClose).toHaveBeenCalled());
   });

   it("data com ano 0026 bloqueia o salvar e marca o campo", async () => {
      abrir();
      const tai = screen.getByLabelText("TAI S");
      fireEvent.change(tai, { target: { value: "0026-06-01" } });
      // A dica não calcula prazo sobre o ano pela metade.
      expect(screen.getByText("Data incompleta"));
      expect(screen.queryByText(/Vencida há \d{4,}/)).toBeNull();
      await act(async () => {
         fireEvent.click(salvar());
      });
      expect(mocks.upsert).not.toHaveBeenCalled();
      expect(tai.getAttribute("aria-invalid")).toBe("true");
      const descritos = tai
         .getAttribute("aria-describedby")!
         .split(" ")
         .map((id) => document.getElementById(id)?.textContent ?? "");
      expect(descritos.some((t) => /ano com 4 dígitos/.test(t))).toBe(true);
      expect(document.activeElement).toBe(tai);
      expect(mocks.push).toHaveBeenCalledWith(
         expect.objectContaining({
            type: "error",
            message: expect.stringContaining("TAI S"),
         })
      );
      // Completar o ano limpa o erro do campo.
      fireEvent.change(tai, { target: { value: "2026-06-01" } });
      expect(tai.getAttribute("aria-invalid")).toBe("false");
   });

   it("cartão todo vazio com delete: aponta para o Remover", async () => {
      abrir();
      fireEvent.change(screen.getByLabelText("PTAI"), {
         target: { value: "" },
      });
      await act(async () => {
         fireEvent.click(salvar());
      });
      expect(mocks.upsert).not.toHaveBeenCalled();
      expect(mocks.push).toHaveBeenCalledWith(
         expect.objectContaining({
            type: "error",
            message: expect.stringContaining("use “Remover”"),
         })
      );
   });

   it("cartão todo vazio sem delete: pede ao menos um campo", async () => {
      mocks.hasPerm.mockImplementation((_r, perm) => perm !== "delete");
      abrir();
      fireEvent.change(screen.getByLabelText("PTAI"), {
         target: { value: "" },
      });
      await act(async () => {
         fireEvent.click(salvar());
      });
      expect(mocks.upsert).not.toHaveBeenCalled();
      expect(mocks.push).toHaveBeenCalledWith(
         expect.objectContaining({
            type: "error",
            message: "Preencha ao menos um campo para salvar.",
         })
      );
   });

   it("422: o toast cita o rótulo legível do campo", async () => {
      mocks.upsert.mockRejectedValue(
         new ApiError(
            "Erro de validação",
            { "body.hab_ingles": "valor inválido" },
            422
         )
      );
      const { onClose } = abrir();
      fireEvent.change(screen.getByLabelText("CVI"), {
         target: { value: "2027-08-15" },
      });
      await act(async () => {
         fireEvent.click(salvar());
      });
      expect(mocks.upsert).toHaveBeenCalledTimes(1);
      const erro = mocks.push.mock.calls
         .map(([t]) => t)
         .find((t) => t.type === "error");
      expect(erro.message).toContain("Nível de Inglês");
      expect(erro.message).not.toContain("hab_ingles");
      expect(onClose).not.toHaveBeenCalled();
   });

   it("delete sem update: Remover visível e Salvar ausente", () => {
      mocks.hasPerm.mockImplementation((_r, perm) => perm !== "update");
      abrir();
      expect(screen.getByRole("button", { name: "Remover cartão" }));
      expect(screen.queryByRole("button", { name: /Salvar/ })).toBeNull();
      expect(screen.getByRole("button", { name: "Fechar" }));
   });

   it("sem nada em voo, ESC fecha", () => {
      const { onClose } = abrir();
      fireEvent.keyDown(document, { key: "Escape" });
      expect(onClose).toHaveBeenCalledTimes(1);
   });

   it("com o salvar em voo, Cancelar e ESC não fecham", () => {
      mocks.pending = true;
      const { onClose } = abrir();
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      fireEvent.keyDown(document, { key: "Escape" });
      expect(onClose).not.toHaveBeenCalled();
      expect(screen.getByRole("button", { name: /Salvando/ }));
   });

   it("submit repetido chama mutateAsync uma vez só", async () => {
      // Nunca resolve: o segundo Enter chega com o primeiro ainda em voo, e
      // o `isPending` do mock continua false — só a trava síncrona segura.
      mocks.upsert.mockReturnValue(new Promise(() => {}));
      abrir();
      const cvi = screen.getByLabelText("CVI");
      fireEvent.change(cvi, { target: { value: "2027-08-15" } });
      const form = cvi.closest("form")!;
      await act(async () => {
         fireEvent.submit(form);
         fireEvent.submit(form);
      });
      expect(mocks.upsert).toHaveBeenCalledTimes(1);
   });

   it("limpar data: só aparece com valor, zera o campo e devolve o foco ao input", () => {
      abrir();
      const ptai = screen.getByLabelText("PTAI") as HTMLInputElement;
      // TAI S vem vazio: nada a limpar.
      expect(screen.queryByRole("button", { name: "Limpar TAI S" })).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Limpar PTAI" }));
      expect(ptai.value).toBe("");
      expect(screen.queryByRole("button", { name: "Limpar PTAI" })).toBeNull();
      // O botão some ao limpar: o foco não pode cair no <body>.
      expect(document.activeElement).toBe(ptai);
      expect(salvar()).toHaveProperty("disabled", false);
   });

   it("alterações visíveis: marcador no rótulo e contagem no Salvar", () => {
      abrir();
      const tai = screen.getByLabelText("TAI S1");
      fireEvent.change(tai, { target: { value: "2027-05-01" } });
      expect(screen.getByLabelText("TAI S1 alterado")).toBe(tai);
      expect(screen.queryByLabelText("CVI alterado")).toBeNull();
      // Uma alteração só: o rótulo fica limpo.
      expect(salvar().textContent).toBe("Salvar");
      fireEvent.change(screen.getByLabelText("CVI"), {
         target: { value: "2027-08-15" },
      });
      escolherNivel("Inglês", "B1");
      expect(screen.getByLabelText("Nível de Inglês alterado"));
      fireEvent.change(screen.getByLabelText("Validade de Inglês"), {
         target: { value: "2027-09-01" },
      });
      expect(salvar().textContent).toContain("(4)");
      expect(screen.getByRole("button", { name: /Salvar 4 alterações/ })).toBe(
         salvar()
      );
   });

   it("com alteração, Cancelar pede para descartar e Descartar fecha", () => {
      const { onClose } = abrir();
      fireEvent.change(screen.getByLabelText("PTAI"), {
         target: { value: "2027-03-01" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(onClose).not.toHaveBeenCalled();
      expect(screen.getByRole("heading", { name: /Descartar alterações\?/ }));
      fireEvent.click(screen.getByRole("button", { name: "Descartar" }));
      expect(onClose).toHaveBeenCalledTimes(1);
   });

   it("com alteração, ESC pede para descartar e Continuar editando mantém", () => {
      const { onClose } = abrir();
      const ptai = screen.getByLabelText("PTAI") as HTMLInputElement;
      fireEvent.change(ptai, { target: { value: "2027-03-01" } });
      fireEvent.keyDown(document, { key: "Escape" });
      expect(onClose).not.toHaveBeenCalled();
      fireEvent.click(
         screen.getByRole("button", { name: "Continuar editando" })
      );
      expect(
         screen.queryByRole("heading", { name: /Descartar alterações\?/ })
      ).toBeNull();
      expect(onClose).not.toHaveBeenCalled();
      expect(ptai.value).toBe("2027-03-01");
   });
});

describe("dataIncompleta", () => {
   it("recusa ano pela metade, ano com mais de 4 dígitos e aceita data completa", async () => {
      const { dataIncompleta } =
         await import("@/app/(home)/instrucao/cartoes/utils/dataIncompleta");
      expect(dataIncompleta("0026-06-01")).toBe(true);
      expect(dataIncompleta("20270-06-01")).toBe(true);
      expect(dataIncompleta("2027-06-01")).toBe(false);
      expect(dataIncompleta("")).toBe(false);
      expect(dataIncompleta(null)).toBe(false);
   });
});
