// @vitest-environment jsdom

import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SaudacaoAnoNovo } from "@/app/(home)/ano-novo/saudacaoAnoNovo";
import { dentroDoPrazo } from "@/app/(home)/ano-novo/regras";

const m = vi.hoisted(() => ({
   auth: {
      userId: 7 as number | null,
      user: "rômulo",
      userPg: "mj" as string | null,
      activeOrg: "11gt" as string | null,
   },
   onFim: null as null | (() => void),
   onTexto: null as null | (() => void),
   quebrar: false,
}));

vi.mock("@/app/context/auth", () => ({ useAuth: () => m.auth }));
// Chamado no render da janela: serve para fazê-la lançar erro.
vi.mock("@/lib/orgBrasao", () => ({
   brasaoUrl: (sigla: string | null) => {
      if (m.quebrar) throw new Error("erro de render");
      return sigla === "11gt" ? "/brasoes/11gt.png" : null;
   },
}));
vi.mock("@/app/(home)/ano-novo/cena", () => ({
   default: (p: { onTexto: () => void; onFim: () => void }) => {
      m.onTexto = p.onTexto;
      m.onFim = p.onFim;
      return null;
   },
}));

const BOTAO = { name: "Entrar no sistema" };

beforeEach(() => {
   vi.useFakeTimers({ toFake: ["Date"] });
   vi.setSystemTime(new Date("2026-12-31T12:00:00-03:00"));
   Object.assign(m.auth, {
      userId: 7,
      user: "rômulo",
      userPg: "mj",
      activeOrg: "11gt",
   });
   m.onFim = null;
   m.onTexto = null;
   m.quebrar = false;
   window.localStorage.clear();
});

afterEach(() => {
   cleanup();
   vi.useRealTimers();
   vi.restoreAllMocks();
   vi.unstubAllEnvs();
});

async function terminarAnimacao() {
   await waitFor(() => expect(m.onFim).not.toBeNull());
   act(() => m.onFim!());
   return screen.findByRole("button", BOTAO);
}

const janela = () => screen.queryByRole("dialog");

describe("prazo", () => {
   it.each(["America/Sao_Paulo", "Asia/Tokyo", "Pacific/Honolulu"])(
      "acaba no fim de 07/01 em Brasília, com o aparelho em %s",
      (fuso) => {
         vi.stubEnv("TZ", fuso);
         const em = (iso: string) => dentroDoPrazo(Date.parse(iso));

         expect(em("2027-01-07T23:59:59.999-03:00")).toBe(true);
         expect(em("2027-01-08T00:00:00-03:00")).toBe(false);
         expect(em("2027-01-08T03:00:01Z")).toBe(false);
      }
   );

   it("depois do prazo não aparece", () => {
      vi.setSystemTime(new Date("2027-01-08T00:00:00-03:00"));
      render(<SaudacaoAnoNovo />);

      expect(janela()).toBeNull();
   });
});

describe("saudação", () => {
   it("a trava recomeça quando a cena avança", async () => {
      vi.useRealTimers();
      vi.useFakeTimers({ shouldAdvanceTime: true });
      vi.setSystemTime(new Date("2026-12-31T12:00:00-03:00"));
      render(<SaudacaoAnoNovo />);
      await screen.findByRole("dialog");
      await vi.waitFor(() => expect(m.onTexto).not.toBeNull());

      await act(() => vi.advanceTimersByTimeAsync(7_000));
      act(() => m.onTexto!());
      await act(() => vi.advanceTimersByTimeAsync(7_000));
      expect(screen.queryByRole("button", BOTAO)).toBeNull();
      await act(() => vi.advanceTimersByTimeAsync(1_500));
      expect(screen.queryByRole("button", BOTAO)).not.toBeNull();
   });

   it("a trava libera o botão se a cena não avisar", async () => {
      vi.useRealTimers();
      vi.useFakeTimers({ shouldAdvanceTime: true });
      vi.setSystemTime(new Date("2026-12-31T12:00:00-03:00"));
      render(<SaudacaoAnoNovo />);
      await screen.findByRole("dialog");

      await act(() => vi.advanceTimersByTimeAsync(7_000));
      expect(screen.queryByRole("button", BOTAO)).toBeNull();
      await act(() => vi.advanceTimersByTimeAsync(1_500));
      expect(screen.queryByRole("button", BOTAO)).not.toBeNull();
   });

   it("é um diálogo nomeado, com a mensagem, e o botão só no fim", async () => {
      render(<SaudacaoAnoNovo />);

      const dialogo = await screen.findByRole("dialog", {
         name: /^Feliz Ano Novo, mj\s*rômulo!$/,
      });
      expect(dialogo.querySelector("h2")?.textContent).toBe(
         "Feliz Ano Novo, mj rômulo!"
      );
      expect(dialogo.textContent).toContain("Obrigado por fazer parte");
      expect(dialogo.textContent).toContain("Equipe FATCONTROL");
      // Escondido por `visibility`: fora da árvore de acessibilidade.
      expect(screen.queryByRole("button", BOTAO)).toBeNull();
      await waitFor(() => expect(document.activeElement).toBe(dialogo));

      const botao = await terminarAnimacao();
      await waitFor(() => expect(document.activeElement).toBe(botao));
   });

   it("um erro na janela não derruba a aplicação", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      render(
         <>
            <main>aplicação</main>
            <SaudacaoAnoNovo />
         </>
      );
      await screen.findByRole("dialog");
      await vi.waitFor(() => expect(m.onTexto).not.toBeNull());

      m.quebrar = true;
      act(() => m.onTexto!());

      await waitFor(() => expect(janela()).toBeNull());
      expect(screen.getByRole("main").textContent).toBe("aplicação");
      expect(document.querySelector("[inert]")).toBeNull();
      expect(document.querySelector("body > [aria-hidden='true']")).toBeNull();
      expect(document.body.style.overflow).toBe("");
      expect(document.documentElement.style.overflow).toBe("");
   });

   it("Esc não fecha", async () => {
      render(<SaudacaoAnoNovo />);
      const dialogo = await screen.findByRole("dialog");

      fireEvent.keyDown(dialogo, { key: "Escape" });

      expect(janela()).not.toBeNull();
   });

   it("o clique grava, fecha e não mostra de novo", async () => {
      const { unmount } = render(<SaudacaoAnoNovo />);
      expect(window.localStorage.getItem("ano-novo-2027:7")).toBeNull();

      fireEvent.click(await terminarAnimacao());

      expect(window.localStorage.getItem("ano-novo-2027:7")).not.toBeNull();
      await waitFor(() => expect(janela()).toBeNull());

      unmount();
      render(<SaudacaoAnoNovo />);
      expect(janela()).toBeNull();
   });

   it("outra pessoa no mesmo aparelho ainda vê", async () => {
      window.localStorage.setItem("ano-novo-2027:7", "1");
      m.auth.userId = 8;
      render(<SaudacaoAnoNovo />);

      expect(await screen.findByRole("dialog")).toBeTruthy();
   });

   it("com o localStorage bloqueado, aparece e deixa entrar", async () => {
      const bloqueado = () => {
         throw new Error("SecurityError");
      };
      vi.spyOn(window, "localStorage", "get").mockImplementation(bloqueado);
      render(<SaudacaoAnoNovo />);

      fireEvent.click(await terminarAnimacao());

      await waitFor(() => expect(janela()).toBeNull());
   });

   it("sem posto, só o nome", async () => {
      m.auth.userPg = null;
      render(<SaudacaoAnoNovo />);

      expect(
         await screen.findByRole("dialog", { name: "Feliz Ano Novo, rômulo!" })
      ).toBeTruthy();
   });

   it("mostra o brasão da organização ativa", async () => {
      render(<SaudacaoAnoNovo />);

      const brasao = await screen.findByRole("img", { name: "Brasão 11GT" });
      expect(brasao.getAttribute("src")).toContain("11gt.png");
   });

   it("sem brasão, só o texto", async () => {
      m.auth.activeOrg = "xx";
      render(<SaudacaoAnoNovo />);

      await screen.findByRole("dialog");
      expect(screen.queryByRole("img", { name: /Brasão/ })).toBeNull();
      expect(screen.getByText("Equipe FATCONTROL")).toBeTruthy();
   });

   it("sem usuário, nada", () => {
      m.auth.userId = null;
      render(<SaudacaoAnoNovo />);

      expect(janela()).toBeNull();
   });
});
