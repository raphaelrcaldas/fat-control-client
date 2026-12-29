// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const auth = vi.hoisted(() => ({
   user: { id: 1 },
   roles: ["user"],
   perms: [] as { resource: string; name: string }[],
}));
vi.mock("@/app/context/auth", () => ({ useAuth: () => auth }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/hooks/useVoltar", () => ({
   useVoltar: () => ({ voltar: vi.fn(), vaiParaHref: true }),
}));
vi.mock("@/app/(home)/cegep/comiss/components/detail/useComissExport", () => ({
   useComissExport: () => ({ exporting: null }),
}));
vi.mock("@/app/(home)/cegep/comiss/components/detail/useComissDelete", () => ({
   useComissDelete: () => ({}),
}));

import { ComissPage } from "@/app/(home)/cegep/comiss/components/ComissPage";
import type { ComissWithMiss } from "services/routes/cegep/comiss";
import { UserMissionDetailModal } from "@/app/(home)/cegep/components/UserMissionDetailModal";
import type { PagamentoRecord } from "services/routes/cegep/financeiro";
import type { Missao } from "services/routes/cegep/missoes";

const posto = { short: "2s", mid: "2º Sgt" };

const pernoite = (id: number, subtotal: number, ac_desloc: number) => ({
   id,
   data_ini: "2026-01-01",
   data_fim: "2026-01-02",
   cidade: { nome: `Cidade ${id}`, uf: "GO" },
   custo: { dias: 2, subtotal, ac_desloc, vals: [{ qtd: 1.5, valor: 335 }] },
});

const missao = {
   id: 36,
   tipo_doc: "om",
   n_doc: 36,
   desc: "exercício",
   afast: "2026-01-01T15:05:00",
   regres: "2026-01-04T20:00:00",
   dias: 4,
   diarias: 3,
   // 600,1 + 500,2 + 80 da sede
   valor_total: 1180.3,
   situacao_custo: "ok",
   pernoites: [pernoite(1, 600.1, 70), pernoite(2, 500.2, 0)],
} as unknown as Missao;

function abrirPagina(extra: Partial<ComissWithMiss> = {}) {
   const detail = {
      id: 1,
      user: { id: 7, posto, nome_guerra: "a", nome_completo: "a" },
      status: "aberto",
      data_ab: "2026-01-01",
      data_fc: "2026-02-01",
      dias_cumprir: 10,
      dias_comp: 4,
      vals_comp: 0,
      completude: 40,
      missoes: [missao],
      logs: [],
      ...extra,
   } as unknown as ComissWithMiss;
   return render(
      <ComissPage detail={detail} onEdit={vi.fn()} onClose={vi.fn()} />
   );
}

/** Abre pelo botão da linha da tabela (a primeira das duas versões). */
const abrirCusto = () =>
   fireEvent.click(
      screen.getAllByRole("button", { name: "Ver custo da OM 36" })[0]
   );

/** Valor de um item da faixa de totais da janela. */
const total = (rotulo: string) =>
   screen.getByText(rotulo, { selector: "dt" }).nextElementSibling.textContent;

const celula = (texto: RegExp) =>
   screen.getByRole("cell", { name: texto }).className;

beforeEach(() => {
   auth.perms = [{ resource: "cegep.missoes", name: "view" }];
});
afterEach(cleanup);

describe("Missões Relacionadas", () => {
   it("a linha inteira é o botão do custo, sem outro controle nem total", () => {
      abrirPagina();
      const linha = screen.getByRole("row", { name: /exercício/ });
      expect(linha.className).toContain("relative");
      expect(linha.querySelectorAll("a, button")).toHaveLength(1);
      const botao = linha.querySelector("button");
      expect(botao.className).toContain("after:inset-0");
      expect(botao.title).toBe("EXERCÍCIO");
      expect(screen.queryByText("Total")).toBeNull();
      expect(screen.getByText("1 missão")).toBeTruthy();

      fireEvent.click(botao);
      expect(screen.getByRole("dialog")).toBeTruthy();
   });

   it("destaca os dias no período", () => {
      abrirPagina();
      expect(celula(/^4$/)).toContain("font-semibold");
      expect(celula(/1\.180,30/)).not.toContain("font-semibold");
   });

   it("destaca o valor no comparativo", () => {
      abrirPagina({ dias_cumprir: null });
      expect(celula(/^4$/)).not.toContain("font-semibold");
      expect(celula(/1\.180,30/)).toContain("font-semibold");
   });
});

describe("janela de custo", () => {
   it("aponta para a missão só com permissão de ver missões", () => {
      abrirPagina();
      abrirCusto();
      expect(
         screen.getByRole("link", { name: "Abrir missão" }).getAttribute("href")
      ).toBe("/cegep/missoes/36");

      cleanup();
      auth.perms = [];
      abrirPagina();
      abrirCusto();
      expect(screen.queryByRole("link", { name: "Abrir missão" })).toBeNull();
   });

   it("separa o deslocamento da localidade (API) do da sede (o que sobra)", () => {
      abrirPagina();
      abrirCusto();
      expect(screen.getByRole("cell", { name: /^R\$\s70,00$/ })).toBeTruthy();
      expect(total("Desloc. da sede")).toMatch(/^R\$\s80,00$/);
      expect(total("Dias")).toBe("4");
      expect(total("Diárias")).toBe("3,0");
   });

   it.each([
      ["diária", {}, "d", /^R\$\s80,00$/],
      ["gratificação", { valor_total: 1100.3 }, "g", /^R\$\s0,00$/],
      ["dias que não fecham", { dias: 5 }, "c", /^–$/],
      ["total menor que a soma", { valor_total: 1000 }, "c", /^–$/],
   ])("desloc. da sede: %s", (_, extra, sit, esperado) => {
      render(
         <UserMissionDetailModal
            show
            onClose={vi.fn()}
            record={
               {
                  user_mis: { p_g: "2º Sgt", sit, user: { nome_guerra: "a" } },
                  missao: { ...missao, ...extra },
               } as unknown as PagamentoRecord
            }
         />
      );
      expect(total("Desloc. da sede")).toMatch(esperado);
   });

   it("com cache inválido não inventa valor", () => {
      abrirPagina({
         missoes: [{ ...missao, situacao_custo: "estrutura_invalida" }],
      });
      abrirCusto();
      for (const rotulo of ["Dias", "Diárias", "Desloc. da sede"])
         expect(total(rotulo)).toBe("–");
      expect(total("Valor total")).toBe("–");
   });
});

describe("Datas e Valores", () => {
   it.each([
      ["aberto", 1],
      ["fechado", 0],
   ])("comissionamento %s: %i 'Data prevista'", (status, previstas) => {
      abrirPagina({ status });
      expect(screen.queryAllByText("Data prevista")).toHaveLength(previstas);
      expect(screen.getAllByText("Data")).toHaveLength(2 - previstas);
   });
});
