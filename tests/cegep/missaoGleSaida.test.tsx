// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   createEvent,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";

const m = vi.hoisted(() => ({
   voltar: vi.fn(),
   replace: vi.fn(),
   salvar: vi.fn(),
   excluir: vi.fn(),
   missao: undefined as unknown,
   enviando: false,
}));
vi.mock("next/navigation", () => ({
   useRouter: () => ({ replace: m.replace }),
}));
vi.mock("@/hooks/useVoltar", () => ({
   useVoltar: () => ({ voltar: m.voltar, vaiParaHref: true }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/hooks/queries/useGle", () => ({
   useMissaoGle: () => ({ data: m.missao, isLoading: false, isError: false }),
   useLocalidades: () => ({ data: [] }),
   useCreateMissaoGle: () => ({
      mutateAsync: m.salvar,
      isPending: m.enviando,
   }),
   useUpdateMissaoGle: () => ({ mutateAsync: m.salvar }),
   useDeleteMissaoGle: () => ({ mutateAsync: m.excluir }),
}));
vi.mock("@/app/(home)/cegep/gle/missoes/components/MilitaresPicker", () => ({
   MilitaresPicker: (p: {
      selecionados: { id: number }[];
      onChange: (v: object[]) => void;
   }) => (
      <>
         <button
            onClick={() => p.onChange([{ id: 7, p_g: "", nome_guerra: "" }])}
         >
            Militar
         </button>
         <button onClick={() => p.onChange(p.selecionados.toReversed())}>
            Inverter
         </button>
      </>
   ),
}));
vi.mock("@/app/(home)/cegep/gle/missoes/components/TrechoRow", () => ({
   TrechoRow: (p: { onChange: (v: object) => void }) => (
      <button
         onClick={() =>
            p.onChange({
               loc_esp_id: "3",
               chegada: "2026-03-01T08:00",
               afastamento: "2026-03-02T08:00",
            })
         }
      >
         Trecho
      </button>
   ),
}));
vi.mock("@/app/(home)/cegep/gle/missoes/components/ResultadoGle", () => ({
   ResultadoGle: () => null,
}));
vi.mock("@/app/(home)/cegep/gle/missoes/components/MissaoGleActionBar", () => ({
   MissaoGleActionBar: (p: { onSave: () => void; onDelete: () => void }) => (
      <>
         <button onClick={p.onSave}>Salvar</button>
         <button onClick={p.onDelete}>Excluir</button>
      </>
   ),
}));

import { MissaoEditor } from "@/app/(home)/cegep/gle/missoes/MissaoEditor";

const gravada = {
   id: 1,
   descricao: "OS 1",
   trechos: [
      {
         loc_esp_id: 3,
         chegada: "2026-03-01T08:00:00",
         afastamento: "2026-03-02T08:00:00",
      },
   ],
   militares: [
      { user_id: 7, p_g: "1s", nome_guerra: "a" },
      { user_id: 8, p_g: "2s", nome_guerra: "b" },
   ],
};

const confirmar = vi.fn();
beforeEach(() => {
   m.enviando = false;
   confirmar.mockReset().mockReturnValue(false);
   vi.stubGlobal("confirm", confirmar);
});
afterEach(() => {
   cleanup();
   vi.clearAllMocks();
   vi.unstubAllGlobals();
});
function fecharAbaBloqueado() {
   const evento = createEvent("beforeunload", window, { cancelable: true });
   fireEvent(window, evento);
   return evento.defaultPrevented;
}

const clicar = (name: string | RegExp) =>
   fireEvent.click(screen.getByRole("button", { name }));
const voltar = () => clicar(/^Voltar/);
const alterar = (valor = "OS 2") =>
   fireEvent.change(screen.getByLabelText("Descrição"), {
      target: { value: valor },
   });

describe("saída do editor de GLE", () => {
   it.each([
      ["missão nova", null, undefined],
      ["missão carregada", 1, gravada],
   ])("%s sem alteração sai sem perguntar", (_, id, dados) => {
      m.missao = dados;
      render(<MissaoEditor missaoId={id as number | null} />);
      expect(fecharAbaBloqueado()).toBe(false);
      voltar();
      expect(confirmar).not.toHaveBeenCalled();
      expect(m.voltar).toHaveBeenCalledTimes(1);
   });

   it("durante o envio os campos ficam travados", () => {
      m.missao = undefined;
      m.enviando = true;
      render(<MissaoEditor missaoId={null} />);
      expect(screen.getByLabelText("Descrição").matches(":disabled")).toBe(
         true
      );
   });

   it("ordem dos militares não é alteração", () => {
      m.missao = gravada;
      render(<MissaoEditor missaoId={1} />);
      clicar("Inverter");
      expect(fecharAbaBloqueado()).toBe(false);
   });

   it("com alteração, o voltar pergunta; desfeita, não", () => {
      m.missao = gravada;
      render(<MissaoEditor missaoId={1} />);
      alterar();
      expect(fecharAbaBloqueado()).toBe(true);
      voltar();
      expect(confirmar).toHaveBeenCalledTimes(1);
      expect(m.voltar).not.toHaveBeenCalled();
      alterar("OS 1");
      expect(fecharAbaBloqueado()).toBe(false);
   });

   it.each([
      ["criar", null],
      ["salvar", 1],
   ])("depois de %s, não pergunta", async (_, id) => {
      m.missao = id ? gravada : undefined;
      m.salvar.mockResolvedValue({ ...gravada, id: 1 });
      render(<MissaoEditor missaoId={id} />);
      alterar();
      if (!id) {
         clicar("Trecho");
         clicar("Militar");
      }
      expect(fecharAbaBloqueado()).toBe(true);
      await act(async () => clicar("Salvar"));
      expect(m.salvar).toHaveBeenCalledTimes(1);
      expect(fecharAbaBloqueado()).toBe(false);
   });

   it("envio que falha continua perguntando", async () => {
      m.missao = gravada;
      m.salvar.mockRejectedValue(new Error("rede"));
      render(<MissaoEditor missaoId={1} />);
      alterar();
      await act(async () => clicar("Salvar"));
      expect(fecharAbaBloqueado()).toBe(true);
   });

   it("depois de excluir, não pergunta", async () => {
      m.missao = gravada;
      m.excluir.mockResolvedValue({});
      render(<MissaoEditor missaoId={1} />);
      alterar();
      clicar("Excluir");
      await act(async () => clicar("Remover"));
      expect(m.excluir).toHaveBeenCalledTimes(1);
      expect(fecharAbaBloqueado()).toBe(false);
   });
});

describe("recarga do editor de GLE", () => {
   const nova = { ...gravada, descricao: "Do servidor" };
   const campo = () => screen.getByLabelText<HTMLInputElement>("Descrição");
   function montar() {
      m.missao = gravada;
      const { rerender } = render(<MissaoEditor missaoId={1} />);
      return (dados: typeof gravada) => {
         m.missao = dados;
         rerender(<MissaoEditor missaoId={dados.id} />);
      };
   }

   it("com alteração, o digitado fica", () => {
      const recarregar = montar();
      alterar();
      recarregar(nova);
      expect(campo().value).toBe("OS 2");
      expect(fecharAbaBloqueado()).toBe(true);
   });

   it("sem alteração, os dados novos entram", () => {
      const recarregar = montar();
      recarregar(nova);
      expect(campo().value).toBe("Do servidor");
      expect(fecharAbaBloqueado()).toBe(false);
   });

   it("outra missão sempre entra", () => {
      const recarregar = montar();
      alterar();
      recarregar({ ...nova, id: 2 });
      expect(campo().value).toBe("Do servidor");
      expect(fecharAbaBloqueado()).toBe(false);
   });

   it("depois de salvar, mostra o que o servidor devolveu", async () => {
      m.salvar.mockResolvedValue(nova);
      const recarregar = montar();
      alterar();
      await act(async () => clicar("Salvar"));
      recarregar(nova);
      expect(campo().value).toBe("Do servidor");
      expect(fecharAbaBloqueado()).toBe(false);
   });
});
