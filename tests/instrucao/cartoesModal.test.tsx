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
import { dataIncompleta } from "@/app/(home)/instrucao/cartoes/schemas/cartaoSchema";
import { CartaoModal } from "@/app/(home)/instrucao/cartoes/components/CartaoModal";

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
   render(<CartaoModal onClose={onClose} item={item} />);
   return { onClose };
}

const campo = (rotulo: string, idioma?: string) =>
   (idioma
      ? within(screen.getByRole("group", { name: idioma }))
      : screen
   ).getByLabelText(rotulo) as HTMLInputElement;
const mudar = (el: HTMLElement, value: string) =>
   act(async () => void fireEvent.change(el, { target: { value } }));
const salvar = () =>
   screen.getByRole("button", { name: /Salvar/ }) as HTMLButtonElement;
const clicar = (el: HTMLElement) => act(async () => void fireEvent.click(el));
const enviar = () =>
   act(async () => void fireEvent.submit(campo("PTAI").form!));
const erroPedido = () =>
   mocks.push.mock.calls.map(([t]) => t).find((t) => t.type === "error")
      ?.message;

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

describe("janela do cartão de instrução", () => {
   it("Salvar só com alteração; Enter sem alteração não grava", async () => {
      abrir();
      expect(salvar().disabled).toBe(true);
      await enviar();
      expect(mocks.upsert).not.toHaveBeenCalled();
      await mudar(campo("TAI S1"), "2027-05-01");
      expect(salvar().disabled).toBe(false);
      await mudar(campo("TAI S1"), "");
      expect(salvar().disabled).toBe(true);
   });

   it("envia os oito campos, com null nos vazios, e fecha", async () => {
      const { onClose } = abrir();
      await mudar(campo("CVI"), "2027-08-15");
      await mudar(campo("Nível", "Espanhol"), "B2");
      await clicar(salvar());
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

   it.each([
      ["escolher o nível", "Nível", "B1"],
      ["apagar a validade", "Validade", ""],
   ])(
      "validade sem nível não grava, e %s tira o erro",
      async (_, rotulo, valor) => {
         abrir();
         await mudar(campo("Validade", "Inglês"), "2027-06-01");
         await clicar(salvar());
         expect(mocks.upsert).not.toHaveBeenCalled();
         const nivel = campo("Nível", "Inglês");
         expect(nivel.getAttribute("aria-invalid")).toBe("true");
         expect(document.activeElement).toBe(nivel);
         screen.getByText("Informe o nível.");
         expect(
            campo("Nível", "Espanhol").getAttribute("aria-invalid")
         ).toBeNull();
         await mudar(campo(rotulo, "Inglês"), valor);
         await waitFor(() =>
            expect(screen.queryByText("Informe o nível.")).toBeNull()
         );
      }
   );

   it("ano 0026 não grava, e a dica não calcula prazo sobre ele", async () => {
      abrir();
      await mudar(campo("TAI S"), "0026-06-01");
      screen.getByText("Data incompleta");
      await clicar(salvar());
      expect(mocks.upsert).not.toHaveBeenCalled();
      screen.getByText("Informe o ano com 4 dígitos.");
      expect(document.activeElement).toBe(campo("TAI S"));
      await mudar(campo("TAI S"), "2026-06-01");
      await waitFor(() =>
         expect(campo("TAI S").getAttribute("aria-invalid")).toBeNull()
      );
   });

   it("ano com cinco dígitos também não grava", () => {
      expect(dataIncompleta("20270-06-01")).toBe(true);
      expect(dataIncompleta("2027-06-01")).toBe(false);
   });

   it("a dica acompanha a data, com aviso a partir de 60 dias", async () => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date(2027, 0, 22, 12));
      abrir();
      const dica = () =>
         document.getElementById(
            campo("PTAI").getAttribute("aria-describedby")!
         )?.textContent;
      expect(dica()).toBe("Vencida há 12 dias");
      for (const [data, texto] of [
         ["2027-01-21", "Vencida há 1 dia"],
         ["2027-01-22", "Vence hoje"],
         ["2027-03-23", "Vence em 60 dias"],
         ["2027-03-24", "Regular"],
         ["", "Sem data"],
      ]) {
         await mudar(campo("PTAI"), data);
         expect(dica()).toBe(texto);
      }
   });

   it("cartão todo vazio não grava: aponta o Excluir a quem pode", async () => {
      abrir();
      await mudar(campo("PTAI"), "");
      await clicar(salvar());
      expect(erroPedido()).toMatch(/use Excluir/);
      cleanup();
      mocks.push.mockClear();
      mocks.hasPerm.mockImplementation((_r, perm) => perm !== "delete");
      abrir();
      await mudar(campo("PTAI"), "");
      await clicar(salvar());
      expect(erroPedido()).toBe("Preencha ao menos um campo para salvar.");
      expect(mocks.upsert).not.toHaveBeenCalled();
   });

   it("422 cita o campo pelo nome da tela e mantém a janela", async () => {
      mocks.upsert.mockRejectedValue(
         new ApiError("Erro", { "body.hab_ingles": "valor inválido" }, 422)
      );
      const { onClose } = abrir();
      await mudar(campo("CVI"), "2027-08-15");
      await clicar(salvar());
      expect(erroPedido()).toContain("Nível de Inglês");
      expect(onClose).not.toHaveBeenCalled();
      // A trava solta: dá para tentar de novo.
      await clicar(salvar());
      expect(mocks.upsert).toHaveBeenCalledTimes(2);
   });

   it("dois envios seguidos gravam uma vez", async () => {
      mocks.upsert.mockReturnValue(new Promise(() => {}));
      abrir();
      await mudar(campo("CVI"), "2027-08-15");
      await act(async () => {
         fireEvent.submit(campo("CVI").form!);
         fireEvent.submit(campo("CVI").form!);
      });
      expect(mocks.upsert).toHaveBeenCalledTimes(1);
   });

   it("cada permissão libera só a sua ação", () => {
      const acoes = (perm: string, item: TripCartoesOut) => {
         cleanup();
         mocks.hasPerm.mockImplementation((_r, p) => p === perm);
         abrir(item);
         return ["Salvar", "Excluir"].filter((name) =>
            screen.queryByRole("button", { name })
         );
      };
      expect(acoes("update", piloto({}))).toEqual(["Salvar"]);
      expect(acoes("update", piloto(null))).toEqual([]);
      screen.getByText(/Nenhum cartão cadastrado/);
      expect(acoes("create", piloto(null))).toEqual(["Salvar"]);
      expect(acoes("create", piloto({}))).toEqual([]);
      expect(acoes("delete", piloto({}))).toEqual(["Excluir"]);
      expect(acoes("delete", piloto(null))).toEqual([]);
   });

   it("só leitura: nada editável, e Enter não grava", async () => {
      mocks.hasPerm.mockImplementation(() => false);
      abrir();
      const campos = [...document.querySelectorAll("input, select")];
      expect(campos).toHaveLength(8);
      expect(
         campos.every(
            (c) =>
               (c as HTMLInputElement).readOnly ||
               (c as HTMLSelectElement).disabled
         )
      ).toBe(true);
      await enviar();
      expect(mocks.upsert).not.toHaveBeenCalled();
   });

   it("gravando, Cancelar e Esc não fecham", () => {
      mocks.pending = true;
      const { onClose } = abrir();
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      fireEvent.keyDown(document.body, { key: "Escape" });
      expect(onClose).not.toHaveBeenCalled();
   });

   it("sem alteração, Esc fecha; com alteração, pergunta antes", async () => {
      const { onClose } = abrir();
      const esc = () =>
         act(async () => {
            fireEvent.keyDown(document.activeElement ?? document.body, {
               key: "Escape",
            });
         });
      await mudar(campo("PTAI"), "2027-03-01");
      await esc();
      expect(onClose).not.toHaveBeenCalled();
      await clicar(screen.getByRole("button", { name: "Continuar editando" }));
      expect(campo("PTAI").value).toBe("2027-03-01");
      await clicar(screen.getByRole("button", { name: "Cancelar" }));
      expect(onClose).not.toHaveBeenCalled();
      await clicar(screen.getByRole("button", { name: "Descartar" }));
      expect(onClose).toHaveBeenCalledTimes(1);
      cleanup();
      const outra = abrir();
      await esc();
      expect(outra.onClose).toHaveBeenCalledTimes(1);
   });
});
